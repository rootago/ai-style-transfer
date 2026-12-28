"""Refresh the report excerpts without rewriting measured experiment data."""
from pathlib import Path
import hashlib,json,zipfile,sys
site=Path(__file__).resolve().parents[1]
archive=Path(sys.argv[1]) if len(sys.argv)>1 else site.parent/'output/pdf/终版/report_source_v8.zip'
with zipfile.ZipFile(archive) as z:
    records=json.loads(z.read('snippet_sources.json'))
base=json.loads((site/'data/manifest.json').read_bytes())['code']
marked={'code2':[68,74,76],'codevae':[182,187,188],'code3v':[171],'code3':[217,218],
 'codefm':[259],'codeddim':[243,244],'ext92':[70],'ext92s':[132],'ext92d':[110],
 'ext93':[58],'ext93mid':[21,22],'ext94a':[24,31,35,37],'ext94b':[39],'ext95':[61,67,72]}
out={}
with zipfile.ZipFile(site/'assets/HW2-code.zip') as codes:
    for tag,record in records.items():
        ref,=record['sources']
        key=ref['file']
        raw=codes.read(key)
        assert hashlib.sha256(raw).hexdigest()==ref['sha256'],key
        lines=raw.decode('utf-8-sig').splitlines()
        numbers=ref['lines']
        first,last=record['scope']
        assert lines[first-1].strip()==record['signature']
        src=f"{key} :: {record['anchor']}（第 {first}–{min(last,max(numbers))} 行）"
        if first>min(numbers) or last<max(numbers):
            src+=f"　上下文 {min(numbers)}–{max(numbers)} 行"
        clip=[]
        prev=numbers[0]-1
        indent=len(lines[prev])-len(lines[prev].lstrip())
        for n,comment,original in zip(numbers,record['comments'],ref['original'],strict=True):
            assert lines[n-1]==original and comment
            if any(t.strip() and not t.strip().startswith('#') for t in lines[prev:n-1]):clip.append([0])
            prev=n
            code=original[indent:]
            # Refer to matching original manifest lines directly. New signatures come from the report.
            same=next((i for i,(t,_) in enumerate(base.get(tag,{}).get('lines',[])) if code==t),None)
            clip.append([n,code if same is None else same,comment,n in marked.get(tag,[])])
        out[tag]=dict(source=src,lines=clip)
print('Verified',len(out),'snippets')
(site/'data/walkthrough.js').write_text('const walkthrough = '+json.dumps(out,ensure_ascii=False,indent=1)+';\n','utf8')

