"""Read-only replay of FM midpoint. CPU only. All new outputs stay in site/."""
from pathlib import Path
import sys, json, csv, hashlib
sys.dont_write_bytecode = True
site = Path(__file__).resolve().parents[1]
hw = site.parent / 'HW2'
sys.path.insert(0,str(hw))
from train_trackA import load_checkpoint, PairedStyleDataset, load_demo, unit, torch, DataLoader
from metrics import _ssim
from PIL import Image
d = hw/'results/paper_ext'
torch.set_num_threads(6)
def midpoint(model,c,s,e,n):
    z=.2*c+.8*e
    h=.8/(n//2)
    for i in range(n//2):
        t=.8-i*h
        a=c.new_full((len(c),),t)
        u=model.velocity(z,c,s,a,a)
        b=c.new_full((len(c),),t-h*.5)
        w=model.velocity(z-h*.5*u,c,s,b,b)
        z=z-h*w
    return z.clamp(-1,1)
with torch.inference_mode():
    old=[float(r['ssim']) for r in csv.DictReader(open(d/'midpoint.csv')) if r['method']=='Midpoint']
    rows=[]
    data=PairedStyleDataset(d,'test')
    for seed in [7,17,27]:
        path=hw/f'results/checkpoints/seed{seed}/flow_matching.pt'
        model,p=load_checkpoint(path,torch.device('cpu'))
        model.to(memory_format=torch.channels_last)
        gen=torch.Generator().manual_seed(seed+300)
        if seed==7:
            for c,x,s in load_demo(hw/'inputs/gallery/astronaut.png'):
                c=c[None]
                e=torch.randn(c.shape,generator=torch.Generator().manual_seed(seed+400))
                for n in [2,20]:
                    out=midpoint(model,c,torch.as_tensor([s]),e,n)
                    im=Image.fromarray((unit(out)[0]*255).round().byte().permute(1,2,0).numpy())
                    im.save(site/f'assets/img/mid_{"AB"[s]}_{n}.webp',lossless=True)
        for c,x,s in DataLoader(data,batch_size=p['cfg']['eval_batch_size']):
            e=torch.randn(c.shape,generator=gen)
            scores=[_ssim(unit(midpoint(model,c,s,e,n)),unit(x)).tolist() for n in (2,20)]
            for label,u,v in zip(s.tolist(),*scores):
                rows.append((seed,'AB'[label],u,v))
        print(seed,len(rows),flush=True)
    err=max(abs(a[2]-b) for a,b in zip(rows,old))
    print('max error',err)
    assert len(rows)==len(old)==1440 and err<1e-5
    with (site/'scripts/midpoint_cpu.csv').open('w',newline='') as f:
        writer=csv.writer(f);writer.writerow(['seed','style','two','twenty']);writer.writerows(rows)

