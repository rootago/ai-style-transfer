const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
(async()=>{
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const shots=path.resolve(__dirname,'../../tmp/webqa')
fs.mkdirSync(shots,{recursive:true})
process.chdir(path.resolve(__dirname,'..'))
const server=http.createServer((req,res)=>{
 let name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html',abs=path.resolve(name)
 if(!abs.startsWith(process.cwd()+path.sep)||!fs.existsSync(abs)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'.html':'text/html; charset=UTF-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'})[path.extname(abs)]||'application/octet-stream');fs.createReadStream(abs).pipe(res)
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
server.unref()
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
try{
for(let [width,height] of [[1440,900],[390,844]]){
 let p=await browser.newPage({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce'}), errors=[],req=0
 p.setDefaultTimeout(5000)
 p.on('pageerror',e=>{errors.push(String(e));console.log(e.message)})
 p.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.log(msg.text())}})
 p.on('response',r=>{req++;if(!r.url().startsWith('http://127.0.0.1:'))errors.push('external');if(r.status()>=400)errors.push(r.url())})
 p.on('requestfailed',r=>errors.push([r.url(),r.failure()]))
 await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:"networkidle"})
 await p.evaluate(()=>document.fonts.ready)
 async function shot(id,name){
  if(id)await p.locator(id).first().evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}))
  await p.evaluate(async()=>{await Promise.all([...document.images].filter(e=>e.src).map(e=>e.decode()));await document.fonts.ready})
  let overflow=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+.5&&!e.closest('table,pre,.crop')).map(e=>e.className).slice(0,6)])
  console.log(width,name,overflow)
  assert.equal(overflow[0],0)
  assert(await p.evaluate(()=>[...document.querySelectorAll('pre')].every(e=>e.textContent.includes('def ')&&getComputedStyle(e).whiteSpace==='pre'&&getComputedStyle(e).overflowX==='auto')))
  assert(!/undefined|NaN/.test(await p.locator('body').innerText()))
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  await p.evaluate(()=>{const f=document.activeElement;if(f?.tagName==='INPUT') f.blur()})
  await p.screenshot({path:shots+'/'+name+width+'.png'})
 }
 await shot(null,'hero')
 console.log(await p.locator('#audit').textContent())
 if(process.argv[2]==='short'){await p.close();continue}
 console.log('Verification',await p.evaluate(async()=>{
  const save={...S}
  const check=(html,x)=>{if(!html.includes(x.img)||/undefined|NaN/.test(html))throw Error(x.img)}
  for(const x of D.aPhotos){Object.assign(S,{ap:x.photo_id,as:x.style,l:x.model,ln:x.nfe});let out=compare();check(out,x);if(!out.includes(fmt(x.target_ssim))||!out.includes(fmt(x.target_psnr,2)))throw Error('single image metrics')}
  for(const x of D.bGrid){Object.assign(S,{bp:"astronaut",bs:x.style,bm:x.model,str:[.35,.55,.75].indexOf(x.strength),cfg:(x.model==='ddim'?[5,7.5,10]:[1,1.5,2]).indexOf(x.guidance)});check(grid(),x)}
  for(const x of D.bPhotos){Object.assign(S,{gs:x.style,gp:x.photo_id,gm:x.model_key});check(gallery(),x)}
  for(const x of D.large.filter(x=>x.task==='structure')){Object.assign(S,{cat:x.key,net:x.model,ctl:x.control});check(control(),x)}
  for(const os of ['A','B'])for(const solver of keys(solvers))for(const nfe of [2,20]){Object.assign(S,{os,solver,nfe});if(/undefined|NaN/.test(ode()))throw Error('solver')}
  Object.assign(S,save)
  let assets=[...new Set(JSON.stringify(D).match(/\.\/assets\/img\/[^"]+\.webp/g))]
  if(assets.length!==D.assetCount)throw Error('assetCount')
  if(innerWidth>500){
    const jobs=assets.slice()
    await Promise.all(Array.from({length:6},async()=>{while(jobs.length){let im=new Image();im.src=jobs.pop();await im.decode()}}))
    for(const path of ['./assets/HW2-code.zip','./assets/report.pdf']){let resp=await fetch(path);if(!resp.ok||(await resp.blob()).size===0)throw Error(path)}
  }
  return [assets.length,D.aPhotos.length,D.bGrid.length,D.bPhotos.length,D.large.length]
 }))
 await shot('#track-a','compare')
 assert.equal(await p.locator('select').count(),0)
 assert.equal(await p.locator('#track-a img[src*="astronaut"],#steps img[src*="astronaut"],#trade img[src*="astronaut"]').count(),0)
 let ctrl=p.locator('[data-curtain="a"]'),box=await ctrl.boundingBox()
 await p.mouse.move(box.x+box.width*.5,box.y+box.height*.5)
 await p.mouse.down();await p.mouse.move(box.x+box.width*.73,box.y+box.height*.5,{steps:14});await p.mouse.up()
 assert(Number(await ctrl.inputValue())>65);await ctrl.press('ArrowLeft')
 if(width===390){
  await ctrl.scrollIntoViewIfNeeded()
  box=await ctrl.boundingBox()
  const cd=await p.context().newCDPSession(p)
  for(const [type,u] of [['touchStart',.72],['touchMove',.46],['touchMove',.25],['touchEnd',0]]){
    await cd.send('Input.dispatchTouchEvent',{type,touchPoints:u?[{x:box.x+box.width*u,y:box.y+box.height/2}]:[]})
  }
  assert(Number(await ctrl.inputValue())<45)
 }
 await p.locator('[data-key=ap][data-val="ginger_cat"]').click()
 await p.locator('[data-key=l][data-val="diffusion"]').click()
 await p.locator('[data-key=ln][data-val="10"]').click()
 await p.locator('[data-key="as"][data-val="B"]').click()
 await p.locator('#compare summary').last().click();assert(await p.locator('#compare pre').first().isVisible())
 await shot('#compare details[open]','code')
 await p.locator('#compare summary').last().click()
 await shot('#steps','spot');await p.locator('[data-key=spotMode][data-val=meanflow]').click()
 await p.locator('[data-key=mode][data-val=ratio]').click();await shot('#steps','ratio')
 await p.locator('[data-key=mode][data-val=ode]').click()
 await p.locator('[data-key=solver][data-val=Midpoint]').click();await p.locator('[data-key=nfe][data-val="20"]').click();await shot('#steps','ode')
 await shot('#trade','pareto')
 assert(await p.evaluate(()=>{
  const rects=[...document.querySelectorAll('.scatter .direct')].map(t=>t.getBoundingClientRect())
  return rects.length===5&&rects.every((a,i)=>rects.every((b,j)=>i===j||b.bottom<=a.top||b.top>=a.bottom||a.left>=b.right||a.right<=b.left))&&document.querySelector('#point img').width<=280
 }))
 await p.locator('#pareto summary').click();await shot('#pareto details','paretoTable')
 assert(await p.evaluate(()=>{const el=document.querySelector('#pareto .tablewrap');return el.offsetHeight<=360&&el.scrollHeight>360&&getComputedStyle(el.querySelector('th')).position==='sticky'&&el.querySelectorAll('td strong').length>=5}))
 await p.locator('#pareto summary').click();await p.locator('[data-pt="4"]').hover()
 await shot('#track-b','identity')
 await shot('#parameters','grid')
 await p.locator('#grid summary').click();await shot('#grid details','gridTable')
 assert.equal(await p.locator('#grid tbody tr').count(),36)
 await p.locator('#grid summary').click()
 await p.locator('[data-key=bm][data-val=lcm]').click()
 await p.locator('[data-range=str]').press('ArrowRight')
 await p.locator('[data-range=cfg]').press('Home')
 assert.equal(await p.locator('[data-key=bp][aria-pressed=true]').getAttribute('data-val'),'astronaut')
 await shot('#gallery','gallery')
 assert.equal(await p.locator('.matrix .image').count(),4)
 await p.locator('.matrix .image').first().click();await p.keyboard.press('Escape')
 await shot('#gallery .matrix','matrix')
 await p.locator('[data-key=view][data-val=split]').click()
 await p.locator('[data-pick="ginger_cat/chinese_ink"]').click();await shot('#galleryBody','wall')
 await p.locator('[data-key=view][data-val=solo]').click()
 await p.locator('[data-key=gp][data-val=ginger_cat]').click()
 await p.locator('[data-key=gs][data-val=chinese_ink]').click()
 assert((await p.locator('.gal .image img').first().getAttribute('src')).includes('ginger_cat_ddim__chinese_ink'))
 await p.locator('.gal .image').first().click();assert(await p.locator('dialog').isVisible());await p.keyboard.press('Escape')
 for(let k of ['gan','vae','ddim','lcm'])await p.locator('[data-key=gm][data-val='+k+']').click()
 await shot('#extensions','glow')
 let im=p.locator('#ext .curtain img').first(),old=await im.getAttribute('src')
 await p.locator('[data-range=temp]').press('Home')
 assert.notEqual(await im.getAttribute('src'),old);assert.equal(await p.locator('#ext output').textContent(),'1')
 await p.locator('#ext summary').last().click();assert(await p.locator('#ext pre').first().isVisible())
 await shot('#ext details[open]','source0')
 for(let i of [1,2,3]){
  await p.locator('[data-key=ext][data-val="'+i+'"]').click()
  if(i==2)await p.locator('[data-range=alpha]').press('ArrowLeft')
  if(i==3)await p.locator('[data-key=cat][data-val=lakeside_pavilion]').click()
  await shot('#extNav','ext'+i);
  if(i===2) assert(await p.evaluate(()=>document.querySelector('#ext>details')&&getComputedStyle(document.querySelector('.adain>div')).position===(innerWidth>780?'sticky':'static')))
  await p.locator('#ext summary').last().click();await shot('#ext details[open]','source'+i);if(i===3){
   await shot('#ext pre','controlcode')
   assert(await p.evaluate(()=>{const el=document.querySelector('#ext pre');el.scrollLeft=400;return el.scrollLeft>0&&el.querySelectorAll('.changed').length>0}))
  }
 }
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.locator('[data-key=ext][data-val="0"]').click()
 await p.evaluate(()=>Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{}))))
 await p.waitForLoadState('networkidle')
 console.log({width,req,errors});assert.deepEqual(errors,[])
 await p.close()
}
}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
