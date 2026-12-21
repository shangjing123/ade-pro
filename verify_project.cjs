// Browser checks are owned by ADE. Model output is never evaluated as a test.
const fs=require('node:fs'), {createRequire}=require('node:module');
const input=JSON.parse(fs.readFileSync(0,'utf8'));
const pw=createRequire(fs.realpathSync(input.play))('playwright-core');
const report={passed:false,checks:[],images:[]};
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
let current='浏览器启动';
async function run(){
 const browser=await pw.chromium.launch({channel:'chrome',headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:1360,height:880},serviceWorkers:'block'});
  const origin=new URL(input.url).origin;
  await ctx.route('**/*',route=>{
    const u=new URL(route.request().url());
    return u.origin===origin||['data:','blob:'].includes(u.protocol)?route.continue():route.abort();
  });
  const page=await ctx.newPage();
  page.setDefaultTimeout(12500);
  const errors=[],writes=[],hits=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.method()==='POST')writes.push(r.url());if(r.url().endsWith('/audition'))hits.push(r.url())});
  const snap=async name=>{
    await page.screenshot({path:input.dir+'/'+name+'.png',animations:'disabled',timeout:10000});
    report.images.push(name+'.png');
  };
  const btn=name=>page.getByRole('button',{name,exact:true});
  const plays=async side=>page.waitForFunction(s=>{
    const a=document.querySelector('[aria-label="副歌音频 '+s+'"]');
    return a&&!a.paused&&a.currentTime>.12&&[...document.querySelectorAll('audio')].filter(t=>!t.paused).length===1
  },side);
  current='打开预览';
  if(input.kind==='soul'){
   current='确认后端可试听状态';
   const id=new URL(input.url).searchParams.get('audition');
   const project=await (await ctx.request.get(origin+'/api/v1/projects/'+id)).json();
   const tracks=project.hook_versions.filter(t=>t.instrumental===true&&t.duration_sec===30&&t.hook_audio_url);
   check(['ver_a','ver_b'].every(v=>tracks.some(t=>t.version_id===v)),'真实项目没有两段可用的器乐副歌');
   const ready=await ctx.request.get(origin+'/api/v1/projects/'+id+'/audition');
   check(ready.ok()&&(await ready.json()).ready===true,'真实项目的 hook_versions 已含 ver_a 与 ver_b，试听接口仍报未就绪。请用 project.get("hook_versions", []) 中 version_id、instrumental 为真、hook_audio_url 非空的字典判断；删除版本字段猜测。');
   const missing=await ctx.request.get(origin+'/api/v1/projects/proj_00000000000000000000000000000000/audition');
   check(missing.status()===404,'无效作品应返回 404');
   report.checks.push('就绪查询与无效作品处理');
   current='无效链接回退与旧版恢复';
   const fallback=await ctx.newPage();
   try{
    fallback.setDefaultTimeout(8000);
    const postings=[],lookups=[];
    fallback.on('request',r=>{
      if(r.method()==='POST')postings.push(r.url());
      if(r.url().endsWith('/audition'))lookups.push(r.url());
    });
    await fallback.goto(origin+'/?audition=bad-id',{waitUntil:'networkidle'});
    check(lookups.length===0,'无效编号不应触发就绪查询');
    await fallback.getByRole('button',{name:/开始创作/}).first().waitFor();
    await fallback.goto(origin+'/?audition=proj_00000000000000000000000000000000',{waitUntil:'networkidle'});
    check(lookups.length>0&&!await fallback.getByRole('group',{name:'副歌试听'}).count(),'不存在的作品应回退首页');
    await fallback.getByRole('button',{name:/开始创作/}).first().waitFor();
    await fallback.goto(origin+'/?resume='+id,{waitUntil:'domcontentloaded'});
    await fallback.getByRole('button',{name:/继续上次创作/}).click();
    await fallback.getByRole('group',{name:'副歌试听'}).waitFor();
    check(postings.length===0,'恢复作品不应发起生成');
    report.checks.push('无效链接回到首页，原有恢复入口可用');
   }finally{await fallback.close()}
   current='直接恢复试听';
   await page.goto(input.url,{waitUntil:'domcontentloaded'});
   const group=page.getByRole('group',{name:'副歌试听'});
   await group.waitFor();
   check(hits.length>0,'创作页没有核对作品状态');
   check(await page.locator('audio').evaluateAll(list=>list.every(a=>a.paused)),'不应自动播放');
   await snap('audition');
   current='试听 A 与 B 互斥播放';
   await group.getByRole('button',{name:'试听 A'}).click();await plays('A');
   await page.getByLabel('副歌音频 A',{exact:true}).evaluate(a=>{a.currentTime=7});
   await group.getByRole('button',{name:'试听 B'}).click();await plays('B');
   check(await page.getByLabel('副歌音频 B',{exact:true}).evaluate(a=>a.currentTime>=6.85),'切换后播放进度丢失');
   check(page.url()===input.url,'试听发生跳转');
   report.checks.push('打开即见 A/B，切换保留进度并停播上一段');
   current='选版与编辑';
   await page.getByRole('button',{name:/选版与编辑/}).click();
   const choices=page.locator('.version-choice');
   await choices.last().waitFor();
   check(await choices.count()===2&&await choices.evaluateAll(c=>c.every(e=>e.getAttribute('aria-pressed')==='false')),'试听改变了正式选择');
   await page.locator('[data-take="B"] .version-choice').click();
   check(await page.locator('[data-take="B"] .version-choice').getAttribute('aria-pressed')==='true','选版没有生效');
   check(await page.locator('[data-take="A"] .version-choice').getAttribute('aria-pressed')==='false','同时选中两版');
   await snap('selected-b');
   report.checks.push('试听不改变选择，明确选择 B 后才选中');
   current='手机宽度的独立试听页';
   await page.setViewportSize({width:390,height:844});
   await page.goto(input.listen,{waitUntil:'domcontentloaded'});
   await btn('试听 B').waitFor();
   await page.waitForFunction(()=>document.querySelectorAll('button:enabled').length===2);
   check(await page.locator('button').count()===2&&await page.locator('video,iframe,a:not([href="#main-content"]):visible').count()===0,'独立试听页出现额外操作');
   await snap('mobile');
   await btn('试听 B').click();await plays('B');
   await btn('试听 A').click();await plays('A');
   await btn('暂停 A').click();
   check(await page.locator('audio').evaluateAll(a=>a.every(e=>e.paused)),'暂停无效');
   check(page.url()===input.listen&&ctx.pages().length===1&&!writes.length,'试听不应额外提交或跳转');
   report.checks.push('手机宽度仅两个按钮，可播放和暂停，无额外生成');
  }else{
   await page.goto(input.url);
   for(const step of input.checks){
    current=step;
    const text=step.slice(3);
    if(step.startsWith('点击 '))await page.getByText(text,{exact:true}).first().click();
    if(step.startsWith('填写 ')){
      const p=text.indexOf('=');
      check(p>0,'字段格式不对');
      await page.getByLabel(text.slice(0,p)).fill(text.slice(p+1));
    }
    if(step.startsWith('看到 '))await page.getByText(text).first().waitFor({state:'visible'});
    report.checks.push(step);
   }
   await snap('result');
  }
  check(!errors.length,'页面脚本发生异常');
  report.passed=true;
 }finally{await browser.close()}
}
run().catch(err=>{
 console.error(current,err);
 report.target=current==='确认后端可试听状态'?'be':'fe';
 report.reason=current+'未通过。'+(current==='确认后端可试听状态'&&err.message.startsWith('真实项目')?err.message:'请核对对应实现。');
}).finally(()=>process.stdout.write(JSON.stringify(report)));
