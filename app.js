'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const photos={lakeside_pavilion:'湖畔古亭',astronaut:'航天员',city_twilight:'城市夜景',ginger_cat:'窗边橘猫'},
styles={impressionist_oil:'印象派油画',ukiyoe_woodblock:'浮世绘版画',chinese_ink:'中国水墨',ghibli_watercolor:'吉卜力水彩',cyberpunk_neon:'赛博朋克霓虹'},
names={cgan:'cGAN',cvae:'cVAE',diffusion:'DDIM',flow_matching:'流匹配',meanflow:'MeanFlow-v',meanflow_x:'MeanFlow-x',normalizing_flow:'RealNVP'},
bn={ddim:'DDIM',lcm:'LCM-LoRA',gan:'CycleGAN',vae:'SD-VAE AdaIN'},ab={A:'印象派油画',B:'浮世绘版画'},keys=Object.keys,
pids=keys(photos),sids=keys(styles),solvers={Euler:'欧拉法',Heun:'Heun 法',Midpoint:'显式中点法'};
const S={hp:pids[0],hs:sids[1],ap:'ginger_cat',as:'A',l:'cgan',r:'meanflow_x',ln:1,rn:1,spotMode:'meanflow_x',spotS:'B',diag:1,pt:1,
il:20,ir:50,bs:'A',bm:'ddim',str:1,cfg:1,gp:'ginger_cat',gs:sids[3],view:'solo',bp:'lakeside_pavilion',sp:'city_twilight',mode:'curve',pp:'lakeside_pavilion',ps:'A',gm:'ddim',ext:0,temp:5,ts:'B',solver:'Heun',nfe:2,os:'B',alpha:3,vs:'A',cat:'ginger_cat',ctl:'local',net:'ddim'};
let D,points,github='';
const fmt=(v,n=3)=>Number.isFinite(v)?v.toFixed(n):'—',mean=(arr,f)=>arr.reduce((s,r)=>s+f(r),0)/arr.length,
esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),
photoB=(p,s,m)=>D.bPhotos.find(x=>x.photo_id===p&&x.style===s&&x.model_key===m),
b=(k,n,s='A')=>D.b.find(x=>x.model_key===k&&x.nfe===n&&x.style===s),
a=(m,n,s)=>D.a.find(x=>x.seed===7&&x.model===m&&x.nfe===n&&x.style===s),
one=k=>D.averages.find(x=>x.model===k&&x.nfe===1),
dual=(m,h,n)=>D.paper.dual.find(x=>x.model===m&&x.method===h&&x.value==n),
sample=(m,h,n,s)=>D.samples.find(x=>x.model===m&&x.method===h&&x.value==n&&x.style===s&&x.seed===7);

function tabs(key,opts,cls=''){
 return `<div class="tabs ${cls}">${Object.entries(opts).map(([v,k])=>`<button type="button" data-key="${key}" data-val="${v}" aria-pressed="${S[key]==v}">${k}</button>`).join('')}</div>`
}
function range(label,key,labels){return `<label class="range">${label}<output>${labels[S[key]]}</output><input type="range" aria-label="${label}" aria-valuetext="${labels[S[key]]}" data-range="${key}" min="0" max="${labels.length-1}" step="1" value="${S[key]}"><span>${labels.map(v=>`<small>${v}</small>`).join('')}</span></label>`}
function image(src,title,cls=''){return `<button class="image ${cls}" data-zoom="${src}" aria-label="放大${title}"><img src="${src}" alt="${title}"><span>${title}</span></button>`}
const curtains={hero:37,id:45,ode:33};
function curtain(k,left,right,lt,rt,crisp=false){
 let pos=curtains[k]??50;
 return `<div class="curtain ${crisp?'pixels':''}" style="--pos:${pos}%"><img alt="${rt}" src="${right}"><img alt="${lt}" src="${left}" class="over"><span class="tag">${lt}</span><span class="tag end">${rt}</span><div class="divider"><i></i></div><input type="range" min="0" max="100" value="${pos}" data-curtain="${k}" aria-label="${lt} 和 ${rt} 分隔线"></div>`
}
function pair(imgs,crisp=false){return `<div class="pair ${crisp?'pixels':''}">${imgs.map(([url,name])=>image(url,name)).join('')}</div>`}
function stats(list){return `<div class="metrics">${list.map(([n,v])=>`<div><small>${n}</small><b>${v}</b></div>`).join('')}</div>`}
const precision=h=>/PSNR/i.test(h)?2:/耗时|显存|毫秒/.test(h)?1:3
function table(labels,rows){
 if(rows.some(row=>row.length!==labels.length||row.some(v=>v===undefined||Number.isNaN(v))))throw Error('缺少列 '+labels.join(' / '))
 const best=labels.map((h,i)=>{
  const group=rows.map(r=>r[i]).filter(Number.isFinite)
  if(new Set(group).size<2)return null
  if(/SSIM|PSNR|CLIP|^\d+ 次$/.test(h))return Math.max(...group)
  if(/LPIPS|Gram|误差|耗时|毫秒|显存|标准差/.test(h))return Math.min(...group)
  return null
 })
 function cell(v,i){
  const numeric=typeof v==='number',show=numeric?fmt(v,precision(labels[i])):v
  return '<td'+(numeric?' title="'+v+'"':'')+'>'+(numeric&&v===best[i]?'<strong>'+show+'</strong>':show)+'</td>'
 }
 return '<div class="tablewrap" tabindex="0"><table><thead><tr>'+labels.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cell).join('')+'</tr>').join('')+'</tbody></table></div>'
}
function drawer(name,inside){return '<div class="appendix"><h4>'+name+'</h4>'+inside+'</div>'}
function foot(body){return '<details><summary>查看实验细节'+(body.includes('<pre>')?'与核心代码':'与数据')+'</summary><div class="inside">'+body+'</div></details>'}
function code(...ids){
 const groups={code2:['code2','codevae'],code3:['code3v','code3','codeddim','codefm'],ext92:['ext92','ext92s','ext92d'],ext93:['ext93','ext93mid']}
 return drawer('查看核心代码',ids.flatMap(id=>groups[id]||[id]).map(id=>{
  const c=walkthrough[id]
  const content=c.lines.map(([n,l,note,changed])=>n?
    '<b class="srcrow'+(changed?' changed':'')+'"><i>'+n+'</i>'+esc(typeof l==='number'?D.code[id].lines[l][0]:l)+'  <span># '+esc(note)+'</span></b>':'<b class="gap">       …</b>')
  return '<div class="sourcehead"><small>'+esc(c.source)+'</small></div><pre><code>'+content.join('')+'</code></pre>'
 }).join(''))
}



const num=i=>String(i).padStart(2,'0')
const tick=(key,value,caption,aria='')=>`<button data-key="${key}" data-val="${value}" aria-pressed="${S[key]==value}" ${aria?`aria-label="${aria}"`:''}>${caption}</button>`
function hero(){
 const {hp,hs}=S,x=photoB(hp,hs,'ddim'), i=pids.indexOf(hp)
 return `${curtain('hero',x.orig,x.img,'原图',styles[hs])}
 <figcaption class="caption"><span><small>PL. ${num(i+1)} / 04</small>${photos[hp]}</span><span class="turn">${tick('hp',pids[(i+3)%4],'←','上一张照片')}${tick('hp',pids[(i+1)%4],'→','下一张照片')}</span></figcaption>
 <div class="rail">${sids.map(s=>tick('hs',s,`<img src="${photoB(hp,s,'ddim').img}" alt=""><span>${styles[s]}</span>`,styles[s])).join('')}</div>`
}
function findings(){
 const ms=(m,n)=>mean(['A','B'],s=>b(m,n,s).latency_ms)
 return [['track-a',fmt(one('cgan').ssim),'cGAN 单步 SSIM'],['steps',fmt(one('meanflow_x').ssim),'MeanFlow-x 单步 SSIM'],['track-b',fmt((1-ms('lcm',4)/ms('ddim',20))*100,2)+'%','LCM 节省耗时']].map(([id,n,t])=>`<a href="#${id}"><b>${n}</b><span>${t}</span></a>`).join('')
}
function compare(){
 const {as,ap}=S, rows=D.aPhotos.filter(x=>x.photo_id===ap&&x.style===as)
 const options=k=>Object.fromEntries(rows.filter(x=>x.model===S[k]).map(x=>[x.nfe,x.nfe]))
 const chosen=k=>rows.find(x=>x.model===S[k]&&x.nfe===S[k+'n']),l=chosen('l'),r=chosen('r')
 const models=['cgan','meanflow_x','diffusion','flow_matching','meanflow','cvae','normalizing_flow']
 return `<div class="columns comp"><figure>
 ${curtain('a',l.img,r.img,names[l.model]+' / '+l.nfe,names[r.model]+' / '+r.nfe,true)}
 <figcaption class="caption"><span>${photos[ap]}　${ab[as]}</span><small>128 × 128　/　SEED 07</small></figcaption>
 </figure><aside>
 ${tabs('ap',photos)}${tabs('as',ab)}
 <div class="index"><div><span>模型</span><span>左图</span><span>右图</span></div>
 ${models.map((m,i)=>`<div><span><small>${num(i+1)}</small>${names[m]}</span>${['l','r'].map(k=>tick(k,m,'<i></i>',(k==='l'?'左图':'右图')+names[m])).join('')}</div>`).join('')}</div>
 <div class="budget">${['l','r'].map(k=>`<div>${k==='l'?'左':'右'} / NFE ${tabs(k+'n',options(k))}</div>`).join('')}</div>
 <div class="scorelist">${[['SSIM','target_ssim'],['PSNR / dB','target_psnr'],['边缘 SSIM','edge_ssim'],['耗时 / ms','latency_ms']].map(([t,k])=>`<div><span>${t}</span><b>${fmt(l[k],precision(t))}</b><b>${fmt(r[k],precision(t))}</b></div>`).join('')}</div>
 <div class="refs">${image(l.orig,'原图')}${image(l.target,'配对目标')}${image(D.paintings[as],'画风参考')}</div>
 <p class="note">${as==='A'?'莫奈《日本桥》':'北斋《神奈川冲浪里》'}提供画风。SSIM 和 PSNR 与配对目标比较，边缘 SSIM 与原图比较。</p></aside></div>
 ${foot(drawer('查看完整指标表 / 七种配置的单步结果',`<p>每种画风有 ${D.a[0].sample_count} 张测试图。先对两种画风取均值，再计算三个种子的均值与样本标准差。单图耗时用 CUDA Event 测量。</p>`+table(['模型','目标 SSIM','标准差','PSNR / dB','边缘 SSIM','Gram 距离','耗时 / ms','显存 / MiB','生成器参数'],keys(names).map(k=>{let x=one(k);return [names[k],x.ssim,x.std.ssim,x.psnr,x.edge_ssim,x.gram_style_distance,x.latency_ms,x.peak_vram_mb,String(D.spec[k].generator_parameters)]})))+drawer('为什么 cGAN 在这组比较中领先？',`<p>每个模型更新 ${D.spec.cgan.configuration.steps} 次。cGAN 的生成器有 ${D.spec.cgan.generator_parameters.toLocaleString()} 个参数，判别器逐块比较纹理，30 倍 L1 误差又把笔触位置限制在配对目标附近。一步生成时，这两个目标与配对图的评分方式很接近。RealNVP 使用可逆结构，参数量为 ${D.spec.normalizing_flow.generator_parameters.toLocaleString()}。</p><p>预训练组换成了真实画作和文字提示。CycleGAN 每种画风用一套权重，DDIM 和 LCM-LoRA 能按文字改画风。以航天员油画为例，CycleGAN 的内容 SSIM 高于 DDIM 20 步，CLIP 风格分却更低。保留原图与画出指定笔触，领先的方法各不相同。</p>`)+code('code2','codeorder','code1','code4'))}`
}


function line(vals,labels,active,key,title,wide=false){
 let W=wide&&innerWidth>680?890:414;let lo=Math.min(...vals),hi=Math.max(...vals),p=vals.map((v,i)=>[33+(W-66)*i/(vals.length-1),90-60*(v-lo)/(hi-lo||1)])
 return `<svg class="chart ${wide?'wide':''}" viewBox="0 0 ${W} 124" role="group" aria-label="${title}"><path d="M24 99H${W-24}" class="axis"/><polyline points="${p.join(' ')}" fill="none" stroke="currentColor" stroke-width="2"/>${p.map(([x,y],i)=>`<g data-key="${key}" data-val="${i}" role="button" aria-label="${title} ${labels[i]}" tabindex="0" class="dot ${i==active?'active':''}" transform="translate(${x} ${y})"><circle r="13" fill="transparent"/><circle fill="${i==active?'currentColor':'var(--paper)'}" stroke="currentColor" stroke-width="2" r="${i==active?6:4}"/><text y="-13">${fmt(vals[i])}</text><text y="${117-y}">${labels[i]}</text></g>`).join('')}</svg>`
}

function spot(){
 const s=S.spotS,x=S.spotMode, isA=S.sp==='astronaut'
 const rows=D.a.filter(t=>t.model===x&&t.style===s&&t.seed===7).sort((a,b)=>a.nfe-b.nfe)
 const strip=isA?rows:D.aPhotos.filter(t=>t.photo_id===S.sp&&t.style===s&&t.model===x).sort((a,b)=>a.nfe-b.nfe)
 const ds=D.a.filter(t=>t.model.startsWith('meanflow_diag')&&t.style===s&&t.nfe===1).sort((a,b)=>a.diagonal_fraction-b.diagonal_fraction),cur=ds[S.diag],other=a(cur.model,10,s)
 const gain=mean(D.a.filter(r=>r.model==='meanflow_x'&&r.nfe===1&&r.style===s),r=>r.ssim-D.a.find(z=>z.model==='meanflow'&&z.seed===r.seed&&z.nfe===1&&z.style===s).ssim)
 const tab=tabs('mode',{curve:'采样步数',ratio:'对角样本比例',ode:'积分方法'})
 if(S.mode==='ode')return tab+ode()
 const film=[[strip[0].orig,'原图'],...strip.map(t=>[t.img,`${t.nfe} 步`]),[strip[0].target,'配对目标']]
 const ys=rows.map(row=>mean(D.a.filter(t=>t.model===x&&t.style===s&&t.nfe===row.nfe),t=>t.ssim))
 const delta=S.mode==='ratio'
 return `<div class="controls">${tab}${tabs('spotS',ab)}</div>
 ${delta?`<div class="ratio"><div class="pair pixels">${image(cur.img,'一步')}${image(other.img,'十步')}</div><div><p>对角样本占 ${cur.diagonal_fraction*100}%，一步目标 SSIM 为 ${fmt(cur.ssim)}，十步为 ${fmt(other.ssim)}。</p><p class="note">点选下图的比例。此组固定航天员照片和种子 7，使用速度预测。主实验取 ${rows[0].diagonal_fraction*100}%。</p></div></div>`:
 `<div class="film pixels" style="--n:${film.length}">${film.map(r=>image(...r)).join('')}</div>
 <div class="controls">${tabs('sp',photos)}${tabs('spotMode',{meanflow_x:'预测图像 x',meanflow:'预测速度 v'})}</div>`}
 <div class="graphlabel"><strong>目标 SSIM</strong><small>${delta?'对角样本比例 r = t　/　一步生成':'网络调用次数 NFE　/　三个种子的测试集均值'}</small></div>
 ${delta?line(ds.map(t=>t.ssim),ds.map(t=>t.diagonal_fraction*100+'%'),S.diag,'diag','比例',true):line(ys,rows.map(t=>t.nfe+' 步'),S.step,'step','采样步数',true)}
 <p class="comment">${delta?'取 r = t 时，训练目标就是瞬时速度。对角样本的比例会改变模型练习跨区间预测的次数。':`在${ab[s]}测试集上，一步预测图像的目标 SSIM 比预测速度高 <b>${fmt(gain)}</b>。上方是种子 7 保存的${photos[S.sp]}样例。${rows[S.step].nfe} 步测试均值为 ${fmt(ys[S.step])}，统计 ${rows[0].sample_count} 张图。`}</p>
 ${foot(drawer('采样步数与目标 SSIM',table(['画风','预测','步数','目标 SSIM'],rows.map((r,i)=>[ab[s],names[x],String(r.nfe),ys[i]])))+drawer('对角样本比例',table(['比例','次数','目标 SSIM','边缘 SSIM','训练损失','梯度范数','轨迹直度'],ds.flatMap(x=>[x,a(x.model,10,s)]).map(x=>[x.diagonal_fraction*100+'%',String(x.nfe),x.ssim,x.edge_ssim,x.loss_mean,x.grad_norm_mean,x.trajectory_straightness??'—'])))+code('code3'))}`
}
function pointInfo(i){
 const x=points[i], row=D.aPhotos.find(q=>q.photo_id===S.pp&&q.style===S.ps&&q.model===x.model&&q.nfe===x.nfe)
 const plate=row||a(x.model,x.nfe,S.ps)
 return `${image(plate.img,`${photos[row?S.pp:'astronaut']}　/　${names[x.model]}　/　NFE = ${x.nfe}`,'pixels')}
 ${stats([['目标 SSIM',fmt(x.ssim)],['耗时 / ms',fmt(x.latency_ms,1)],['边缘 SSIM',fmt(x.edge_ssim)]])}`
}


function pareto(){
 points=D.averages.filter(x=>names[x.model]);let X=t=>65+524*Math.log(t/2)/Math.log(65),Y=v=>336-(v-.1)*478
 let best=-1,front=points.slice().sort((a,b)=>a.latency_ms-b.latency_ms).filter(p=>p.ssim>best&&(best=p.ssim))
 return `<div class="columns plot"><div><p class="note">目标 SSIM ↑　/　虚线连接相同或更低耗时下画质最好的点</p><svg class="chart scatter" viewBox="0 0 620 410" aria-label="质量与耗时散点图">
 ${[.1,.2,.3,.4,.5,.6,.7].map(t=>`<path d="M55 ${Y(t)}H600" stroke="var(--line)"/><text x="26" y="${Y(t)+5}">${t}</text>`).join('')}
 ${[2,5,10,20,50,100].map(t=>`<text x="${X(t)}" y="363">${t}</text>`).join('')}<text x="320" y="398">单图耗时（毫秒，对数刻度）</text>
 <polyline points="${front.map(p=>[X(p.latency_ms),Y(p.ssim)]).join(' ')}" stroke="var(--accent)" stroke-dasharray="5 4" stroke-width="2" fill="none"/>
  ${[['cgan',1,173,34,'cGAN'],['meanflow_x',1,257,113,'MeanFlow-x'],['flow_matching',2,239,198,'FM'],['diffusion',1,206,329,'DDIM'],['normalizing_flow',1,292,285,'RealNVP']].map(([k,n,x,y,t])=>{
 const p=points.find(q=>q.model===k&&q.nfe===n)
 return `<path d="M${X(p.latency_ms)} ${Y(p.ssim)} L${x-9} ${y-5}" stroke="var(--muted)" fill="none"/><text x="${x}" y="${y}" class="direct">${t} / ${n}</text>`}).join('')}
 ${points.map((p,i)=>`<g transform="translate(${X(p.latency_ms)},${Y(p.ssim)})" class="dot" data-pt="${i}" tabindex="0" role="button" aria-label="${names[p.model]} ${p.nfe} 次"><title>${names[p.model]} / ${p.nfe} 次 / ${fmt(p.ssim)} / ${fmt(p.latency_ms,1)} ms</title><circle r="8" fill="transparent"/><circle r="5.5" stroke="var(--paper)" stroke-width="1.4" fill="${front.includes(p)?'var(--accent)':'var(--ink)'}"/></g>`).join('')}</svg>
 <div class="chooser"><button aria-label="上一个点" data-dir="-1">←</button><span id="currentPoint"></span><button aria-label="下一个点" data-dir="1">→</button></div>
 <p>约 61.6 万个生成器参数、3000 次更新，cGAN 每次都用 30 倍 L1 误差对齐像素，再用 PatchGAN 检查纹理，一步生成最接近配对目标。换到预训练组按画风匹配度评判，DDIM 和 LCM-LoRA 的 CLIP 得分更高。</p></div>
 <div><div id="point">${pointInfo(S.pt)}</div>${tabs('ps',ab)}${tabs('pp',photos)}
 <p class="note">悬停或点选散点。分数按两种画风、三个种子取均值。图像取种子 7，所选照片缺少对应步数时显示航天员。</p></div></div>
 ${foot(drawer('查看完整指标表 / 采样步数与耗时',table(['模型','次数','目标 SSIM','PSNR','边缘 SSIM','Gram 距离','毫秒','显存 / MiB'],points.map(p=>[names[p.model],String(p.nfe),p.ssim,p.psnr,p.edge_ssim,p.gram_style_distance,p.latency_ms,p.peak_vram_mb])))+code('code6'))}`
}
function btable(list){
 return table(['模型','画风','步数','强度','引导系数','内容 SSIM','边缘 SSIM','LPIPS','CLIP 风格','耗时 / ms','显存 / MiB'],list.map(x=>[bn[x.model_key||x.model],ab[x.style]||styles[x.style],String(x.nfe),String(x.strength??(['ddim','lcm'].includes(x.model_key)?(x.photo_id?0.55:D.device.strength):'—')),String(x.guidance??(x.photo_id?({ddim:7.5,lcm:1.5}[x.model_key]??'—'):D.device.guidance[x.model_key]??'—')),x.content_ssim,x.edge_ssim,x.lpips,x.clip_style,x.latency_ms,x.peak_vram_mb]))
}

function identity(){
 const opts={0:'原图',20:'DDIM 20 步',50:'DDIM 50 步'},im=n=>n?b('ddim',n).img:D.bOrig,
 t=b('ddim',20),u=b('ddim',50)
 return `<div class="columns forensic"><figure>${curtain('id',im(S.il),im(S.ir),opts[S.il],opts[S.ir])}<figcaption>NASA 航天员 Eileen Collins / 印象派油画 / 重绘强度 ${D.device.strength}</figcaption></figure><div>
 <div class="controls">左图 ${tabs('il',opts)}</div><div class="controls">右图 ${tabs('ir',opts)}</div><div class="refs">${[0,20,50].map(n=>image(im(n),opts[n])).join('')}</div>
 <p class="pull">20 步时，航天员的脸和头发已经发生变化。再增加 30 步，画中人变成了蓄着胡须的男性，笑容也消失了。衣服和旗帜的位置还在，人物已经很难认出。</p>
 ${table(['油画','内容 SSIM','CLIP 风格','LPIPS','耗时 / ms'],[t,u].map(x=>[x.nfe+' 步',x.content_ssim,x.clip_style,x.lpips,x.latency_ms]))}
 <p class="note">两种画风平均每张耗时，DDIM 20 步为 ${fmt(mean(['A','B'],s=>b('ddim',20,s).latency_ms),1)} ms，LCM-LoRA 四步为 ${fmt(mean(['A','B'],s=>b('lcm',4,s).latency_ms),1)} ms。</p><p class="note">内容 SSIM 越高，生成图的整体结构越接近照片。CLIP 比较画面和风格提示词，LPIPS 越低表示感知差异越小。这些分数都不直接衡量身份。</p></div></div>
 ${foot(drawer('查看完整指标表 / 四种预训练方法',btable(D.b)))}`
}
function bstats(x){
 return stats([['内容 SSIM',fmt(x.content_ssim)],['CLIP 风格',fmt(x.clip_style)],['耗时 / ms',fmt(x.latency_ms,1)]])
}

function grid(){
 const {bs,bm,str,cfg,bp}=S,rows=D.bGrid.filter(x=>x.model===bm&&x.style===bs),vals=k=>[...new Set(rows.map(x=>x[k]))].sort((a,b)=>a-b),u=vals('strength'),v=vals('guidance')
 const scan=bp==='astronaut',x=scan?rows.find(x=>x.strength===u[str]&&x.guidance===v[cfg]):photoB(bp,sids[bs==='A'?0:1],bm)
 return `<div class="columns parameters"><aside>
 ${tabs('bp',{lakeside_pavilion:'古亭样例',astronaut:'航天员参数扫描'})}
 ${tabs('bm',{ddim:'DDIM 20 步',lcm:'LCM-LoRA 4 步'})}${tabs('bs',ab)}
 <p class="note">${scan?'两种画风、两种模型共 36 组实测。重绘强度越大，去噪起点越早。':'古亭只测了下方这一组强度和引导系数。调节滑杆将切换到完整的航天员扫描。'}</p>
 ${range('重绘强度','str',u)}${range('文字引导系数','cfg',v)}${bstats(x)}
 <p class="note">起始时间步 ${x.first_timestep??x.executed_timesteps[0]}　LPIPS ${fmt(x.lpips)}</p></aside>
 <figure>${curtain('grid',scan?D.bOrig:x.orig,x.img,'原图',bn[bm]+' / '+x.nfe+' 步')}<figcaption class="caption"><span>${photos[bp]}　${ab[bs]}</span><small>512 × 512　/　SEED 07</small></figcaption></figure></div>
 ${foot(drawer('36 组参数 / 航天员',btable(D.bGrid)))}`
}

function gallery(){
 const {gm,gp,gs}=S,available=sids.filter(s=>photoB(gp,s,gm)),row=photoB(gp,gs,gm)
 const rowTitle={lakeside_pavilion:'湖畔',astronaut:'航天员',city_twilight:'夜景',ginger_cat:'橘猫'}
 const short={impressionist_oil:'印象派油画',ukiyoe_woodblock:'浮世绘',chinese_ink:'中国水墨',ghibli_watercolor:'吉卜力水彩',cyberpunk_neon:'霓虹插画'}
 return `<div class="controls">${tabs('view',{split:'原图对比',solo:'单图赏析'})}
 ${tabs('gm',{ddim:'DDIM 20 步',lcm:'LCM-LoRA 4 步',gan:'CycleGAN',vae:'SD-VAE AdaIN'})}</div>
 <div class="columns gal"><div>
 ${S.view==='split'?curtain('wall',row.orig,row.img,'原图',styles[gs]):image(row.img,photos[gp]+' / '+styles[gs])}
 <div class="caption"><span><small>PL. ${num(pids.indexOf(gp)*available.length+available.indexOf(gs)+1)}</small>${photos[gp]}　${styles[gs]}</span><small>${bn[gm]}　NFE ${row.nfe}</small></div>
 </div>
 <div class="matrixBox">
 <div class="matrix" style="--cols:${available.length+1}"><span></span><span class="original">原图</span>${available.map(s=>tick('gs',s,short[s],styles[s])).join('')}
 ${pids.map(p=>tick('gp',p,rowTitle[p],photos[p])+image(photoB(p,available[0],gm).orig,photos[p]+' / 原图')+available.map(s=>`<button data-pick="${p}/${s}" aria-label="${photos[p]} / ${styles[s]}" aria-pressed="${p===gp&&s===gs}"><img alt="" src="${photoB(p,s,gm).img}"></button>`).join('')).join('')}</div>
 <p class="note">${available.length===2?'生成器和参考画仅有油画、版画两组。':'重绘强度 0.55，点选作品查看大图。'}　边缘 SSIM ${fmt(row.edge_ssim)}　LPIPS ${fmt(row.lpips)}</p>${bstats(row)}</div></div>
 ${foot(drawer('当前照片 / 各模型指标',btable(D.bPhotos.filter(x=>x.photo_id===gp))))}`
}


function glow(){
 let T=[1,.8,.6,.4,.2,0],rows=T.map(n=>dual('normalizing_flow','T',n)),x=rows[S.temp],s=sample('normalizing_flow','T',T[S.temp],S.ts),p=D.aPhotos.find(o=>o.photo_id==='city_twilight'&&o.style===S.ts)
 return `<h3>把采样温度降到零，夜景更像目标画吗？</h3><div class="two"><div>${curtain('temp',p.orig,s.img,'原图','T = '+T[S.temp],true)}
 <p class="note">RealNVP / 夜景 / 种子 7。当前图的目标 SSIM 为 ${fmt(s.ssim)}。</p></div>
 <div>${tabs('ts',ab)}${range('采样温度 T','temp',T)}${stats([['目标 SSIM',fmt(x.ssim)],['边缘 SSIM',fmt(x.edge_ssim)],['Gram 距离',fmt(x.gram_style_distance,2)]])}
 <p class="note">双画风测试均值 / 三个种子。点选曲线切换温度。</p>
 ${tabs('gmtr',{ssim:'目标 SSIM',edge_ssim:'边缘 SSIM',gram_style_distance:'Gram 距离'})}
 ${line(rows.map(r=>r[S.gmtr]),T,S.temp,'temp','温度')}
 <p>借用 Glow 的温度缩放，令潜变量等于噪声乘温度。零温时，随机变化消失了，连石岸上本该合并的细纹也留下来。目标 SSIM 最高时，纹理的 Gram 距离却没有达到最低。</p></div></div>
 ${foot(drawer('查看完整指标表 / 两种画风的均值',table(['温度','目标 SSIM','内容 SSIM','边缘 SSIM','PSNR','Gram 距离'],rows.map(v=>[String(v.value),v.ssim,v.content_ssim,v.edge_ssim,v.psnr,v.gram_style_distance])))+code('ext92'))}`
}
function ode(){
 let n=S.nfe,s=S.os,m=S.solver,src=(k,t)=>k==='Midpoint'?D.midpoint.images[s+t]:sample('flow_matching',k,t,s).img,
 val=(k,t)=>t===2?D.paper.midpoint_mean[k]:k==='Midpoint'?D.midpoint.twenty:dual('flow_matching',k,t).ssim
 return `<h3>只算两次速度，第二次选在哪里？</h3><div class="two"><div>${curtain('ode',a('flow_matching',2,s).target,src(m,n),'配对目标',solvers[m],true)}<p class="note">航天员 / 种子 7。中点法样例由本站使用原权重在 CPU 复算。</p></div>
 <div>${tabs('solver',solvers)}${tabs('nfe',{2:'调用 2 次',20:'调用 20 次'})}${tabs('os',ab)}
 ${stats(keys(solvers).map(k=>[solvers[k],fmt(val(k,n))]))}
 <p class="note">双画风目标 SSIM / 三个种子。下方按欧拉、Heun、中点顺序显示。</p>
 <div class="refs pixels">${keys(solvers).map(k=>image(src(k,n),solvers[k])).join('')}</div>
 <p>借用 EDM 的预测和校正步骤，先按起点速度走一步，再取两端速度的均值。两次调用的 Heun 在 t = 0 求第二次速度，超出训练范围 [0.05, 1]。中点法取 t = 0.4，面部轮廓明显清楚。</p></div></div>
 ${foot(drawer('查看完整指标表 / 积分方法',table(['方法','2 次','20 次'],keys(solvers).map(k=>[solvers[k],val(k,2),val(k,20)]))+`<p>两次调用的数据来自原报告的 CPU 复算。20 次调用时，欧拉法和 Heun 法采用 GPU 实测结果，中点法由本站在 CPU 上补算。${D.midpoint.count} 个样本复核两次调用，最大绝对误差为 ${D.midpoint.two_max_error}。</p>`)+code('ext93'))}`
}
function color(){
 const al=[.25,.5,.75,1],get=k=>D.large.find(x=>x.key==='astronaut'&&x.alpha===al[S.alpha]&&x.style===sids[0]&&x.control===k),raw=get('raw'),y=get('luma'),
 getm=k=>D.paper.color_mean.find(x=>x.alpha===al[S.alpha]&&x.control===k)
 return `<h3>能保留油画的明暗，又去掉脸上的绿色吗？</h3>
 <div class="two adain"><div>${curtain('color',raw.img,y.img,'直接解码','恢复原图色度')}</div>
 <div>${range('AdaIN 插值系数','alpha',al)}
 ${stats([['原偏绿量',fmt(raw.green_shift,4)],['校正后',fmt(y.green_shift,4)]])}
 ${table(['四组均值','LPIPS','CLIP 风格'],['raw','luma'].map(k=>[k==='raw'?'直接解码':'恢复色度',getm(k).lpips,getm(k).clip_style]))}
 <p>把画作与照片的亮度差等量加到原图的红、绿、蓝通道上。三通道的差值保持不变，脸上的绿色随之退去。偏绿量只在这张脸上计算，LPIPS 和 CLIP 则平均两张照片、两种画风。</p>
 <p class="note">恢复色度后的 LPIPS / 四组均值</p>${line(al.map(v=>D.paper.color_mean.find(x=>x.alpha===v&&x.control==='luma').lpips),al,S.alpha,'alpha','插值系数')}</div></div>
 ${foot(drawer('查看完整指标表 / 色度恢复',table(['强度','处理','LPIPS','CLIP','内容 SSIM'],D.paper.color_mean.map(x=>[String(x.alpha),x.control==='raw'?'解码':'恢复色度',x.lpips,x.clip_style,x.content_ssim])))+code('ext94b','code5'))}`
}

function vae(){
 const va=k=>sample(k,'one',1,S.vs),v=dual('cvae','one',1),w=dual('perceptual','one',1)
 return `<h3>增加感知损失，头盔上的白弧更清楚吗？</h3>
 <div class="two"><div>${curtain('vae',va('cvae').img,va('perceptual').img,'原 cVAE','加入特征与 Gram 损失',true)}</div><div>${tabs('vs',ab)}
 ${stats([['原目标 SSIM',fmt(v.ssim)],['加入两项损失后',fmt(w.ssim)]])}
 ${bars(['原损失','加两项损失'],[v.ssim,w.ssim])}
 <p>训练时，VGG19 比较的是编码器看过目标图后的重建结果。生成时潜变量独立抽样，模型仍要猜出反光的位置。种子 7 下，两种画风的平均目标 SSIM 反而下降。</p>
 <div class="pixels">${pair(["cvae","perceptual"].map((k,i)=>[va(k).img,i?'加入两项损失':'原 cVAE']),true)}</div></div></div>
 ${foot(drawer('cVAE',table(['训练目标','目标 SSIM','PSNR','Gram 距离'],[v,w].map((x,i)=>[i?'加两项损失':'原损失',x.ssim,x.psnr,x.gram_style_distance])))+code('ext94a'))}`
}
function bars(labels,vals){
 return `<div class="bars">${labels.map((t,i)=>`<div><span>${t}</span><i style="width:${vals[i]/Math.max(...vals)*100}%"></i><b>${fmt(vals[i])}</b></div>`).join('')}</div>`
}

function control(){
 const k=S.cat,get=c=>D.large.find(x=>x.key===k&&x.model===S.net&&x.control===c),x=get(S.ctl),opts={base:'无约束',full:'全局 Canny',local:'局部 Canny'},
 orig=photoB(k,sids[0],'ddim').orig,box=x.box.match(/\d+/g).map(Number)
 function crop(img,title){let [l,t,r,b]=box;return `<figure><div class="crop" style="aspect-ratio:${r-l}/${b-t}"><img alt="${title}" src="${img}" style="width:${51200/(r-l)}%;left:${-100*l/(r-l)}%;top:${-100*t/(b-t)}%"></div><figcaption>${title}</figcaption></figure>`}
 return `<h3>只画框内的边缘，能找回猫眼和亭檐吗？</h3><div class="two"><figure>${curtain('cn',orig,x.img,'原图',opts[S.ctl])}<figcaption>${photos[k]} / ${styles[x.style]} / ${bn[S.net]}</figcaption></figure><div>
 ${tabs('cat',{ginger_cat:'窗边橘猫',lakeside_pavilion:'湖畔古亭'})}${tabs('net',{ddim:'DDIM',lcm:'LCM-LoRA'})}${tabs('ctl',opts)}
 <div class="refs crops">${crop(orig,'原图局部')}${crop(get('base').img,'无约束')}${crop(x.img,'当前结果')}</div>
 ${stats([['局部误差',fmt(x.roi_mae,2)],['边缘 SSIM',fmt(x.edge_ssim)],['CLIP 风格',fmt(x.clip_style)]])}
 <p class="note">局部平均绝对误差，越低越好</p>${bars(keys(opts).map(c=>opts[c]),keys(opts).map(c=>get(c).roi_mae))}<div class="hint">${S.ctl!=='base'?image(D.edges[k][S.ctl],'条件图'):''}<p>${k==='ginger_cat'?'猫眼和鼻尖都在同一个方框里。局部引导给出了它们的相对位置，窗外的枝叶还可以自由平涂。':'亭檐在框内，连接亭柱和桥面的斜栏却延伸到框外。局部引导能画回屋顶，连接关系仍可能画错。'}</p></div>
 </div></div>${foot(drawer('查看完整指标表 / 边缘范围',table(['引导','局部误差','内容 SSIM','边缘 SSIM','CLIP 风格','LPIPS'],keys(opts).map(k=>{let x=get(k);return [opts[k],x.roi_mae,x.content_ssim,x.edge_ssim,x.clip_style,x.lpips]})))+code('ext95'))}`
}

S.step=0;
S.gmtr='ssim';
const areas={heroArt:hero,compare,spot,pareto,identity,grid,galleryBody:gallery,ext:()=>[glow,vae,color,control][S.ext]()};
function render(id){
 const el=$('#'+id),opened=[...el.querySelectorAll('details')].map(t=>t.open)
 el.innerHTML=areas[id]()
 if(id==='pareto')setPt(S.pt)
 el.querySelectorAll('details').forEach((t,i)=>t.open=!!opened[i])
}
function setPt(i){
 S.pt=+i;$('#point').innerHTML=pointInfo(S.pt);$('#currentPoint').textContent=names[points[S.pt].model]+'　/　NFE = '+points[S.pt].nfe
 $$('[data-pt]').forEach(el=>el.classList.toggle('active',el.dataset.pt==i))
}
function change(el){
 let {key,val,pick,pt}=el.dataset;
 if(pt!==undefined||key==='pt')return setPt(pt??el.value)
 if(pick)[S.gp,S.gs]=pick.split('/')
 if(key)S[key]=typeof S[key]==='number'?Number(val??el.value):val??el.value;
 if(key==='l'||key==='r')S[key+'n']=1;
 if(key==='bp'&&S.bp!=='astronaut') S.str=S.cfg=1;
 if(key==='gm'&&!photoB(S.gp,S.gs,S.gm))S.gs=sids[0];
 if(key==='il'&&S.il===S.ir)S.ir=S.il===50?20:50
 if(key==='ir'&&S.il===S.ir)S.il=S.ir===0?20:0
 if(key==='ext'){
   $('#extNav').querySelectorAll('button').forEach((n,i)=>n.setAttribute('aria-pressed',i===S.ext))
   $('#ext').replaceChildren();render('ext');return
 }
 let id=keys(areas).find(k=>$('#'+k).contains(el))
 if(!id)return
 let i=[...$('#'+id).querySelectorAll('button,[data-key]')].indexOf(el),focused=document.activeElement===el
 render(id)
 if(id==='galleryBody'&&innerWidth<=880&&(key==='gp'||key==='gs'||pick||key==='gm'))$('#galleryBody').scrollIntoView({block:'start'})
 if(focused)$('#'+id).querySelectorAll('button,[data-key]')[i]?.focus({preventScroll:true})
}
document.addEventListener('input',e=>{
 let el=e.target,k=el.dataset.curtain,t=el.dataset.range
 if(k){curtains[k]=+el.value;el.parentElement.style.setProperty('--pos',el.value+'%')}
 if(t){
  S[t]=+el.value
  if(t==='str'||t==='cfg')S.bp='astronaut'
  let id=keys(areas).find(k=>$('#'+k).contains(el)), node=$('#'+id)
  let holder=document.createElement('div');holder.innerHTML=areas[id]();
  let prev=node.querySelectorAll('img'),curr=holder.querySelectorAll('img')
  prev.forEach((x,i)=>{if(x.src!==curr[i].src)x.src=curr[i].src;x.alt=curr[i].alt})
  for(const sel of ['output','.metrics','table','.note','.chart','figcaption']){
   let fresh=holder.querySelectorAll(sel)
   node.querySelectorAll(sel).forEach((elem,i)=>{if(fresh[i])elem.innerHTML=fresh[i].innerHTML})
  }
  node.querySelectorAll('[data-key=bp]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.val===S.bp))
  el.setAttribute('aria-valuetext',el.parentElement.querySelector('output').textContent)
  node.querySelectorAll('.tag').forEach((x,i)=>x.textContent=holder.querySelectorAll('.tag')[i].textContent)
 }
})

const dialog=$('#zoom');
document.addEventListener('click',e=>{
 let t=e.target.closest('[data-key]:not(select),[data-pick],[data-pt]'),z=e.target.closest('[data-zoom]')
 const arrow=e.target.closest('[data-dir]');if(arrow)setPt((S.pt+points.length+Number(arrow.dataset.dir))%points.length)
 if(t)change(t)
 if(z){
   let img=dialog.querySelector('img')
   img.src=z.dataset.zoom;img.alt=z.querySelector('img').alt;img.classList.toggle('pixels',!!z.closest('.pixels'))
   dialog.querySelector('p').textContent=img.alt;dialog.showModal()
 }
 if(e.target===dialog||e.target.closest('dialog button'))dialog.close()
 if(e.target.closest('#menuBtn')||e.target.closest('nav a')){
   const on=!!e.target.closest('#menuBtn')&&!$('#menu').classList.contains('opened')
   $('#menu').classList.toggle('opened',on);$('#menuBtn').setAttribute('aria-expanded',on)
 }
})
document.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&e.target.matches('g.dot')){e.preventDefault();change(e.target)}})
document.addEventListener('pointerover',e=>{let pt=e.target.closest('[data-pt]');if(pt)setPt(pt.dataset.pt)})
function scrollNav(){let i=-1;$$('nav a').forEach((a,n)=>{if($(a.hash).getBoundingClientRect().top<140)i=n});$$('nav a').forEach((a,n)=>a.classList.toggle('current',i===n))}
window.addEventListener('scroll',scrollNav,{passive:true})
async function init(){
 const res=await fetch('./data/manifest.json')
 if(!res.ok)throw Error('数据加载失败')
 D=await res.json()
 if(!github&&location.hostname.endsWith('.github.io'))github='https://github.com/'+location.hostname.split('.')[0]+'/'+(location.pathname.split('/')[1]?.replace(/^index\.html$/,'')||location.hostname)
 if(github){$('#repo').href=github;$('#repo').removeAttribute('download');$('#repo').innerHTML='GitHub'}
 $('#findings').innerHTML=findings()
 $('#extNav').innerHTML=tabs('ext',{0:'08　频率与边缘',1:'09　cVAE 负结果',2:'10　AdaIN 色度恢复',3:'11　ControlNet 局部控制'})
 for(const k of keys(areas))render(k)
 matchMedia('(max-width:680px)').addEventListener('change',()=>render('spot'))
 setPt(1)
 $('#audit').textContent=`${D.device.GPU}　/　种子 ${D.audit.seeds.join(' / ')}　/　${D.assetCount} 张实验图`
 if(location.hash&&document.getElementById(location.hash.slice(1)))document.getElementById(location.hash.slice(1)).scrollIntoView({behavior:'instant'})
 scrollNav()
}
init().catch(err=>{$('#heroArt').textContent='无法加载实验数据。请使用 README 中的本地预览命令打开网页。';console.error(err)})
