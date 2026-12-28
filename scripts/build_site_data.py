"""Build the offline exhibit from HW2. Source experiments are only opened for reading."""
import csv,hashlib,json,re,shutil,statistics as st,textwrap,zipfile,sys
from pathlib import Path
from PIL import Image
from collections import defaultdict
from functools import lru_cache
from math import isclose
site=Path(__file__).resolve().parents[1]
hw=site.parent/'HW2'
r=hw/'results'
g=r/'gallery_ext'
e=r/'paper_ext'
report=site.parent/'output/pdf'
out=site/'assets/img'
out.mkdir(parents=True,exist_ok=True)
(site/'data').mkdir(exist_ok=True)
def check(ok,msg):
    if not ok:raise ValueError(msg)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def js(p):return json.loads(p.read_text('utf-8-sig'))
def number(x):
    if x is None or x=='':return None
    try:return json.loads(x)
    except ValueError:return x
def csvrows(p):
    with p.open(encoding='utf-8-sig',newline='') as f:
        return [{k:number(v) for k,v in row.items() if v not in ('',None)} for row in csv.DictReader(f)]
def rel(p):return './'+p.relative_to(site).as_posix()
@lru_cache(None)
def convert(p):
    with Image.open(p) as im:
        im.load()
        lossless=im.width<=128 or p.name.startswith('edges_')
        dest=out/('_'.join(p.relative_to(hw).with_suffix('').parts).replace('results_','').replace('gallery_ext_','')+'.webp')
        im.convert('RGB').save(dest,quality=88,lossless=lossless,method=5)
        return rel(dest)
def image(p,x=None):
    if x:check(sha(p)==x,p)
    return convert(p)
def verify(m):
    if isinstance(m,dict):
        for x in m.values():verify(x)
    elif isinstance(m,list):
        for x in m:verify(x)
    elif isinstance(m,str) and m.endswith('.webp'):
        dst=site/m
        check(dst.is_file() and dst.stat().st_size>0,dst)
        if dst not in verified:
            with Image.open(dst) as im:im.load()
            verified.add(dst)
def avg(rows,keys):
    return {k:st.fmean(x[k] for x in rows) for k in keys}
def replace(row,root):
    for k,name in [('output_path','img'),('reference_path','target'),('content_path','orig'),('input_path','orig'),('file','img')]:
        if k in row:
            row[name]=image(root/row.pop(k).split('/results/')[-1],row.get('sha256') if name=='img' else None)
    return row
def getcode():
    recipes=js(site/'scripts/manifest_snippets.json')
    codes={}
    for key,rec in recipes.items():
        lines=[];src=[]
        for source in rec['sources']:
            path=hw/source['file']
            check(sha(path)==source['sha256'],path)
            text=path.read_text('utf8').splitlines()
            nos=source['lines']
            lines.extend(textwrap.dedent('\n'.join(text[i-1] for i in nos)).splitlines())
            src.append(f'{path.name}  L{min(nos)}–{max(nos)}')
        check(lines==rec['lines'],key)
        comments=rec['comments'].copy()
        for i in {'code2':[7,14],'code3':[4,10],'code4':[2],'code6':[5,8]}.get(key,[]):
            comments[i:i+2]=['，'.join(comments[i:i+2])]
        check(len(lines)==len(comments),key)
        codes[key]=dict(source='  /  '.join(src),lines=list(zip(lines,comments)))
    # Show the original baseline and corrected measurements together.
    src=(e/'experiment_b.py').read_text('utf8').splitlines()
    lines=textwrap.dedent('\n'.join(src[31:40])).splitlines()
    notes=['照片转为 RGB 张量','两种参考画风','读取画作张量','四档插值系数','潜空间内对齐风格','先记录原始结果','转浮点，避免差值溢出','把亮度差加到原图的三个通道','量化后重新计算指标']
    check('latent_adain' in lines[4] and 'luma' in lines[-1],'AdaIN excerpt')
    codes['ext94b']=dict(source='experiment_b.py  L32–40',lines=list(zip(lines,notes)))
    for k in ['ext92','ext93']:
        codes[k]['breaks']={'ext92':[3,5,8],'ext93':[8]}[k]
    return codes
verified=set()
audit=js(r/'audit_31074_final.json')
ga=js(g/'audit_gallery_ext.json')
ex=js(e/'summary.json')
check(audit['status']==ga['status']=='passed' and ex['verified'],'upstream audits')
for f,h in ex['source_sha256'].items():check(sha(e/f)==h,f)
spec=js(r/'model_specs.json')['models']
d={'audit':dict(seeds=audit['seeds'],base=audit['status'],gallery=ga['status'],paper=ex['verified']),'code':getcode()}
d['spec']={k:{n:v for n,v in s.items() if n in ['generator_parameters','generator_macs_per_nfe','all_trainable_parameters','nfe','configuration','nfe_definition']} for k,s in spec.items()}
d['photos']={k:image(hw/'inputs/gallery'/v['file'],v['sha256']) for k,v in js(hw/'inputs/gallery/manifest.json')['photos'].items()}
d['paintings']={k:image(hw/f'inputs/style_{k.lower()}.png',js(hw/'inputs/provenance.json')['style_'+k.lower()]['sha256']) for k in 'AB'}
A=d['a']=[replace(x,r) for x in csvrows(r/'trackA_summary.csv')]
d['stats']=csvrows(r/'trackA_multiseed_summary.csv')
d['paired']=csvrows(r/'trackA_meanflow_paired.csv')
d['aPhotos']=[replace(x,g) for x in csvrows(g/'trackA_multiphoto.csv')]
for row in d['stats']:
    values=[x[row['metric']] for x in A if all(x[k]==row[k] for k in ['model','style','nfe'])]
    check(len(values)==row['count'] and isclose(st.fmean(values),row['mean'],abs_tol=1e-8),row)
summary=[]
for model in spec:
    for n in sorted({x['nfe'] for x in A if x['model']==model}):
        group=[x for x in A if x['model']==model and x['nfe']==n]
        keys=['ssim','psnr','edge_ssim','content_ssim','gram_style_distance','latency_ms','peak_vram_mb','loss_mean','grad_norm_mean']
        seeds=sorted({x['seed'] for x in group})
        seedavg=[avg([x for x in group if x['seed']==sd],keys) for sd in seeds]
        sd={k:st.stdev(v[k] for v in seedavg) for k in keys} if len(seeds)>1 else {}
        check(len(group)==2*len(seeds),model)
        summary.append(dict(model=model,nfe=n,seeds=seeds,**avg(seedavg,keys),std=sd))
d['averages']=summary
B=js(r/'trackB_pretrained.json')
d['device']={k:B['protocol'][k] for k in ['GPU','pytorch','cuda','seed','strength','guidance','warmup','repeats']}
d['b']=[]
for rec in B['records']:
    keep={k:rec[k] for k in ('model','model_key','style','nfe','latency_ms','peak_vram_mb','output_path','sha256','executed_timesteps','wall_latency_ms','timing_trials','timing_warmups')}
    d['b'].append(replace({**keep,**rec['metrics']},r))
d['bGrid']=[replace(x,r) for x in csvrows(r/'trackB_control_sweep.csv')]
d['bPhotos']=[replace(x,g) for x in csvrows(g/'trackB_multistyle.csv')]
d['bOrig']=image(r/'trackB/input.png')
for x in d['b']:
    if x['model_key'] in ('gan','vae'):
        style={'A':'impressionist_oil','B':'ukiyoe_woodblock'}[x['style']]
        d['bPhotos'].append({**x,'photo_id':'astronaut','style':style,'orig':d['bOrig'],'source':'trackB_pretrained'})
for name,n in [('a',164),('aPhotos',96),('b',20),('bGrid',36),('bPhotos',56)]:check(len(d[name])==n,name)
d['paper']={k:ex[k] for k in ['dual','test_summary','midpoint_mean','midpoint_cpu','color_mean','test_per_seed','paired','test_images_per_style']}
d['large']=[replace(x,e) for x in csvrows(e/'large.csv')]
d['edges']={k:{v:image(e/f'edges_{k}_{v}.png') for v in ['local','full']} for k in ['ginger_cat','lakeside_pavilion']}
d['samples']=[]
for f in ex['source_sha256']:
    if f.endswith('.csv') and f not in ('large.csv','midpoint.csv'):
        for row in csvrows(e/f):
            if row.get('file'):d['samples'].append(replace(row,e))
mid=csvrows(site/'scripts/midpoint_cpu.csv')
old=[x for x in csvrows(e/'midpoint.csv') if x['method']=='Midpoint']
check(len(mid)==len(old)==1440,'replay size')
error=max(abs(x['two']-y['ssim']) for x,y in zip(mid,old))
check(error<1e-5,'CPU replay mismatch')
d['midpoint']={'two_max_error':error,'twenty':st.fmean(x['twenty'] for x in mid),'count':len(mid),'device':'CPU','images':{f'{s}{n}':rel(out/f'mid_{s}_{n}.webp') for n in [2,20] for s in 'AB'}}
d['midpoint']['perSeed']=[dict(seed=seed,style=s,**avg([x for x in mid if x['seed']==seed and x['style']==s],['two','twenty'])) for seed in [7,17,27] for s in 'AB']
verify(d)
d['assetCount']=len(verified)
(site/'data/manifest.json').write_text(json.dumps(d,ensure_ascii=False,allow_nan=False,separators=(',',':')),encoding='utf8')
pdf=report/'终版/report_v8.pdf'
shutil.copyfile(pdf if pdf.is_file() else report/'report_v8.pdf',site/'assets/report.pdf')
with zipfile.ZipFile(site/'assets/HW2-code.zip','w',zipfile.ZIP_DEFLATED) as z:
    for path in [*hw.glob('*.py'),*hw.glob('*.sh'),*hw.glob('models/*.py'),hw/'requirements.txt',*[e/x for x in ['experiment_a.py','experiment_b.py','experiment_mid.py','midpoint.py']]]:
        z.write(path,path.relative_to(hw).as_posix())
print(len(verified),'images checked. CPU replay max error',error)


# Keep the original experimental manifest separate from the annotated report extracts.
import subprocess
subprocess.run([sys.executable,'-B',str(site/'scripts/sync_walkthrough.py')],check=True)
