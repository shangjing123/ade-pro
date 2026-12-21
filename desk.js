'use strict'
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)]
const names=['立项文档','模型选型','产品实现 PRD','Agent 评测','主 Agent','产品经理','UI 设计','前端开发','后端开发','测试工程','知识库']
const labels=['产品方案','界面设计','前端实现','后端实现','测试报告']
const roles=[5,6,7,8,9],defaultModel='gemini-4-neon-medium'
const paths={
 calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2-3v5m10-5v5M3 10h18M7 14h.1m4.9 0h.1m4.9 0h.1M7 17h.1m4.9 0h.1',
 people:'M14 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M8 3a4 4 0 1 0 .01 0M16 3a4 4 0 0 1 0 8m2 4a5 5 0 0 1 4 5v1',
 memory:'M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0Zm0 0v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
 stack:'M3 5h18v5H3zM3 14h18v5H3zm4-6.5h.1M7 16.5h.1',
 diagonal:'M6 18 18 6M6 6h12v12',

 grok:'M2 18 20 3l-8 10 10-8M5 12a8 8 0 1 0 15-2M5 11a8 8 0 0 1 9-7',
 codex:'M3 7l6 5-6 5m8 0h9M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2Z',
 agy:'M2 18Q7 19 9 8q3-10 6 0 2 11 7 10M7 18l5-7 5 7',
 launch:'M14 4h6v6M19 5 9 15M9 4H4v16h16v-5',

 trend:'M2 21v-6l4-3v9zm7 0v-8l4 2v6zm7 0V11l4-4v14ZM2 12l6-5 5 4 6-7-2-1 5-1-1 5-1-2-7 8-5-4-6 5Z',
 leaf:'M4 21Q7 12 15 9m-8 8C5 6 13 6 21 3c-1 10-4 16-14 14Zm-1-5Q0 10 2 4q6 1 6 4',
 fold:'M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2ZM9 3v18m8-12-3 3 3 3',
 menu:'M3 5h18M3 12h18M3 19h18',
 house:'m2 11 10-9 10 9m-17-2v12h5v-7h4v7h5V9',
 compass:'M12 2a10 10 0 1 0 .01 0M7 17l3-7 7-3-3 7-7 3Z',
 case:'M2 7h20v14H2zm6 0V4h8v3M2 12l10 2 10-2m-10 1v3',
 paint:'M12 2a10 10 0 1 0 0 20c5 0-1-6 4-6 9 0 7-14-4-14ZM7 8h.1m5-2h.1m5 3h.1M6 13h.1',
 screen:'M2 4h20v13H2zm10 13v4m-4 0h8M9 8l-3 2.5L9 13m6-5 3 2.5-3 2.5',
 server:'M3 3h18v7H3ZM3 14h18v7H3ZM6 6.5h.3M6 17.5h.3m8-11h4m-4 11h4',
 check:'M7 4H4v18h16V4h-3M8 2h8v4H8Zm0 11 3 3 5-6',
 book:'M2 4q6-1 10 2 4-3 10-2v15q-6-1-10 2-4-3-10-2ZM12 6v15',
 flag:'M5 22V3c6-4 8 4 16 0l-3 5 3 5c-8 4-10-4-16 0',
 layers:'m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5',
 file:'M5 2h10l5 5v15H5ZM14 2v6h6M9 12h7m-7 5h5',
 chart:'M3 3v18h18M8 16v-5m5 5V5m5 11V8',
 eye:'M1 12Q12-5 23 12 12 29 1 12Zm11-4a4 4 0 1 0 .1 0',
 folder:'M2 5h8l2 3h10v12H2ZM2 11h20',
 gear:'m10 2-.6 2.5-2 .9L5 4 2.5 8l2 2v4l-2 2L5 20l2.4-1.4 2 .9L10 22h4l.6-2.5 2-.9L19 20l2.5-4-2-2v-4l2-2L19 4l-2.4 1.4-2-.9L14 2ZM12 8a4 4 0 1 0 .01 0',
 refresh:'M3 4v6h6M3 10a9 9 0 0 1 17-2m1 12v-6h-6m6 0a9 9 0 0 1-17 2',
 edit:'m4 16 13-13 4 4L8 20l-5 1 1-5ZM14 6l4 4',
 gem:'M12 0Q13 11 24 12 13 13 12 24 11 13 0 12 11 11 12 0',
 arrow:'M5 12h14m-6-6 6 6-6 6',right:'m9 5 7 7-7 7',up:'M12 20V4m-7 7 7-7 7 7',
 down:'m5 9 7 7 7-7',close:'M5 5l14 14M5 19 19 5',
 chat:'M4 3h16q2 0 2 2v11q0 2-2 2H10l-6 4v-4q-2 0-2-2V5q0-2 2-2Zm3 6h10M7 13h6',
 box:'M2.5 7 12 2l9.5 5v10L12 22l-9.5-5ZM12 22V12l9.5-5M12 12 2.5 7M7 4.5l10 5',
 claude:Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return 'M12 12l'+(11*Math.cos(a))+' '+(11*Math.sin(a))}).join('')
}
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path '+(name==='claude'?'style="stroke:currentColor;stroke-width:2.5" ':'')+'d="'+paths[name]+'"/></svg>'
all('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function load(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
const prefs={title:'我的第一个项目',low:20,urgent:10,...load('ade.settings')}
const linkedBuild=location.hash.match(/^#coop\/([a-f0-9]{20}|default)$/)
if(linkedBuild){prefs.project=linkedBuild[1];prefs.semi=true}
const records=names.map((n,i)=>({model:defaultModel,...load(projectRecord(i))}))
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{show('本机存储已满，请导出重要内容。')}}
function save(i){store(projectRecord(i),records[i])}
function keep(){store('ade.settings',prefs)}
let state={models:[],groups:[]},threads=[],jobs={},dialogIndex=null,alive=false,timer
const local=new Set(),running=i=>local.has(i)||['running','queued'].includes(jobs[names[i]]?.state)||!!records[i].pending
const clock=(t)=>new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
let token=document.querySelector('meta[name=ima]').content
async function api(cmd,data={},url='/team'){
 const res=await fetch(url,{method:'POST',headers:{'X-IMA-Token':token,'Content-Type':'application/json'},body:JSON.stringify({cmd,...data})})
 const value=await res.json()
 if(!res.ok)throw Error(value.error?.message||'连接失败，请刷新页面')
 return value
}
function show(text){
 const t=$('toast')
 const parent=$('confirm').open?$('confirm'):$('modal').open?$('modal'):document.body
 parent.append(t);t.hidden=false;t.textContent=text;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,3800)
}
const narrowNav=matchMedia('(max-width:900px)')
function paintDrawer(){
 const open=narrowNav.matches?document.body.classList.contains('reveal'):!document.body.classList.contains('folded')
 const button=$('fold')
 button.title=open?'收起导航':'展开导航'
 button.setAttribute('aria-label',button.title)
 button.setAttribute('aria-expanded',open)
 $('unfold').setAttribute('aria-expanded',open)
}
function toggleDrawer(open){
 if(narrowNav.matches)document.body.classList.toggle('reveal',open)
 else{document.body.classList.toggle('folded',!open);prefs.folded=!open;keep()}
 paintDrawer()
}
document.body.classList.toggle('folded',prefs.folded!==false)
all('#drawer nav button,#settings').forEach(el=>{el.title=el.textContent;el.setAttribute('aria-label',el.title)})
all('.metrics button').forEach(el=>el.insertAdjacentHTML('beforeend',icon('diagonal')))
all('#tools button').forEach(el=>el.insertAdjacentHTML('beforeend',icon('right')))
$('fold').onclick=()=>toggleDrawer(!narrowNav.matches&&document.body.classList.contains('folded'))
$('shade').onclick=()=>toggleDrawer(false)
narrowNav.addEventListener('change',()=>{document.body.classList.remove('reveal');paintDrawer()})
$('drawer').addEventListener('click',event=>{if(narrowNav.matches&&event.target.closest('nav button,#settings'))toggleDrawer(false)})
paintDrawer()
$('unfold').onclick=()=>toggleDrawer(true)
document.onkeydown=e=>{if(e.key==='Escape'&&!$('modal').open&&!$('confirm').open&&narrowNav.matches)toggleDrawer(false)}
$('overview').onclick=()=>{document.body.classList.remove('reveal');window.scrollTo(0,0)}
const modelName=id=>id==='grok'?'Grok Bot':state.models.find(m=>m.id===id)?.name||id
const groupFor=id=>state.groups.find(g=>g.name===state.models.find(m=>m.id===id)?.group)
const groupOf=i=>groupFor(records[i].model)
const weekly=g=>g?.buckets?.find(b=>b.window==='weekly')
const expired=b=>!!b?.reset&&Date.parse(b.reset)<=Date.now()
const valid=b=>Number.isFinite(b?.left)&&!expired(b)
const percentage=b=>valid(b)?b.left+'%':'—'
const tone=b=>!valid(b)?'':b.left<=prefs.urgent?'urgent':b.left<=prefs.low?'low':''
function dateLabel(t){
 const d=new Date(t)
 return (d.getMonth()+1)+'/'+d.getDate()+' '+clock(d).slice(0,5)
}
function resetOf(b,relative=false){
 if(expired(b))return '等待重置数据'
 if(!b?.reset||!Number.isFinite(Date.parse(b.reset)))return '重置时间未提供'
 const d=new Date(b.reset)
 if(!relative)return dateLabel(d)+' 重置'
 const day=x=>Date.UTC(x.getFullYear(),x.getMonth(),x.getDate())
 const days=(day(d)-day(new Date()))/86400000
 const when=days<2?(days===0?'今天 ':'明天 ')+clock(d).slice(0,5):days+' 天后'
 return when+' 重置'
}
function bar(value,title){
 return '<div class="track" role="progressbar" aria-label="'+esc(title)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+value+'"><i style="width:'+value+'%"></i></div>'
}
const quotaLabels={grok:'Grok Bot',codex:'Codex',gem:'Gemini',agy:'Antigravity',claude:'Claude Opus 5.5'}
const weekLabels={...quotaLabels,gem:'Gemini 应用',agy:'Antigravity · Gemini',claude:'Antigravity · Claude'}
const routeNote=id=>state.models.find(m=>m.id===id)?.provider==='agy'?'本次使用 Antigravity 额度。':'本次使用 Codex 额度。'
function workRow(id){
 const kind=modelKind(id)
 if(kind==='codex'||kind==='grok')return kind
 return /^claude-/i.test(id)||/Claude/i.test(groupFor(id)?.name||'')?'claude':'agy'
}
function modelKind(id){
 if(state.models.some(m=>m.id===id&&m.provider==='codex'))return 'codex'
 if(/^claude-opus-5-5(?:-|$)/.test(id))return 'claude'
 if(/^gemini-(?!pro-orchestrator)/.test(id))return 'gem'
 if(/^grok(?:-|$)/.test(id))return 'grok'
 if(/^(?:codex|gpt-)/.test(id))return 'codex'
 return 'agy'
}
function rowSources(){
 const now=Date.now()
 const nextReset=row=>{
  const time=Date.parse(row.b?.reset)
  return time>now?time:Number.MAX_SAFE_INTEGER
 }
 const gem=state.groups.find(g=>/Gemini/i.test(g.name))
 const claude=state.groups.find(g=>/Claude/i.test(g.name)||/Claude Opus/i.test(g.description))
 const common=(key,g)=>({key,b:weekly(g),pool:g?.name,bad:state.groupsError})
 return [
  {key:'gem',b:state.geminiApp?.weekly,pool:'gemini-app'},
  {key:'grok',b:state.grok,bad:state.grokError},
  {key:'codex',b:state.codex,bad:state.codexError},
  common('agy',gem),
  common('claude',claude)
 ].sort((x,y)=>nextReset(x)-nextReset(y))
}
function activityLine(running,queued){
 if(!running.length&&!queued.length)return ''
 const signal='<span class="signal" aria-hidden="true"><i></i><i></i><i></i></span>'
 const tasks=running.map(j=>'<span>'+esc(j.module)+' · '+esc(modelName(j.model))+'</span>').join('')
 return '<div class="activity">'+(running.length?'<strong>'+signal+'工作中</strong>'+tasks:'')+
  (queued.length?'<span class="waiting">'+queued.length+' 项排队中</span>':'')+'</div>'
}
function updateSummary(){
 const number=(id,value)=>{const el=$(id);const next=String(value??'—');if(el.textContent!==next)el.textContent=next}
 number('numProjects',memoryIndex?.projects.length)
 number('numModels',state.models.length||null)
 number('numPeople',teamIndices.length)
 const date=new Date()
 const stamp=date.toDateString()
 if($('today').dataset.date!==stamp){
   $('today').dataset.date=stamp
   $('today').innerHTML=icon('calendar')+date.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'short'})
 }
}
function quota(){
 updateSummary()
 const rows=rowSources(),alerts=[],warned=new Set()
 const active=alive?[...Object.values(jobs),...collaborationJobs].filter(j=>j.state==='running'||j.state==='queued'):[]
 const delayed=state.groupsError||state.codexError||state.grokError||
  [state.at,state.codex?.at].some(at=>at&&Date.now()/1000-at>120)
 const sync=$('sync')
 sync.title='Antigravity、Codex 和 Grok Bot 自动同步，Gemini 应用按最近记录显示'
 sync.className=alive&&!delayed?'on':''
 const status=alive?(delayed?'部分数据延迟':'自动同步中'):'正在重新连接'
 if(sync.lastElementChild.textContent!==status)sync.lastElementChild.textContent=status
 if(!alive)alerts.push('正在自动重连，当前为上次记录')
 if(state.modelsError||state.codexModelsError)alerts.push('模型列表未更新，请核对登录状态')
 const html=rows.map(({key,b,pool,bad})=>{
  const title=weekLabels[key]
  const here=active.filter(j=>workRow(j.model)===key)
  const running=here.filter(j=>j.state==='running')
  const queued=here.filter(j=>j.state==='queued')
  if(tone(b)&&!warned.has(pool||key)){
   const names=rows.filter(row=>(row.pool||row.key)===(pool||key)).map(row=>weekLabels[row.key])
   alerts.push(names.join('、')+' 周剩余 '+percentage(b)+(tone(b)==='urgent'?'，即将耗尽':'，额度偏低'))
   warned.add(pool||key)
  }
  const amount=expired(b)||key==='gem'&&!valid(b)?'待同步':percentage(b)
  const reset=b?resetOf(b,true):'等待额度数据'
  const app=key==='gem', button=valid(b)?reset:'同步用量'
  const detail=app&&valid(b)?sampleLabel(b)+'，'+resetOf(b):'核对账号并同步 Gemini 应用周用量'
  return '<div class="qrow q-'+key+' '+tone(b)+(running.length?' working':'')+'">'+
   '<span class="qname">'+icon(key)+'<strong>'+title+'</strong>'+(app&&valid(b)?'<small>'+ (b.source==='web'?'网页':'手动')+'</small>':'')+'</span>'+
   (valid(b)?bar(b.left,title+' 周剩余'):'<div class="track unknown"></div>')+
   '<b class="percent">'+amount+'</b>'+
   (app?'<button id="gemUsage" class="reset" title="'+esc(detail)+'" aria-label="同步 Gemini 应用周用量">'+esc(button)+icon('right')+'</button>':
   '<span class="reset" title="'+esc(b?resetOf(b):reset)+'">'+esc(reset)+'</span>')+
   activityLine(running,queued)+(bad?'<small class="delay">更新延迟</small>':'')+'</div>'
 }).join('')
 const list=$('quotaRows')
 if(list._html!==html){list.innerHTML=html;list._html=html}
 const reading=$('gemReading')
 if(reading)reading.textContent=appWeekSummary(state.geminiApp?.weekly)
 const live=active.map(j=>j.module+' · '+modelName(j.model)+(j.state==='running'?' 工作中':' 排队中')).join('，')
 if($('liveModels').textContent!==live)$('liveModels').textContent=live
 const warning=alerts.join('　·　')
 if($('warning').textContent!==warning)$('warning').textContent=warning
 $('warning').hidden=!alerts.length
 all('[data-quota]').forEach(el=>{
  const next=quotaSummary(+el.dataset.quota)
  if(el._summary!==next){
   el.innerHTML=next;el._summary=next
   el.title=[...el.children].map(item=>item.textContent).join(' · ')
  }
 })
}
function quotaSummary(i){
 const kind=modelKind(records[i].model)
 const b=kind==='grok'?state.grok:kind==='codex'?state.codex:weekly(groupOf(i))
 const from=kind==='grok'||kind==='codex'?'':'反重力'
 return b?'<span class="'+tone(b)+'">'+from+'周剩余 <b>'+percentage(b)+'</b></span><span>'+esc(resetOf(b))+'</span>':'<span>'+from+'暂未提供周额度</span>'
}
const tags=i=>'<div class="tags" data-quota="'+i+'">'+quotaSummary(i)+'</div>'
let collaborationJobs=[]
let stamp='',watcher=null,watchTimer
async function watch(){
 clearTimeout(watchTimer)
 if(watcher)return
 const controller=new AbortController()
 watcher=controller
 const timeout=setTimeout(()=>controller.abort(),25000)
 try{
  const res=await fetch('/watch',{method:'POST',headers:{'Content-Type':'application/json','X-IMA-Token':token},
       body:JSON.stringify({since:stamp}),signal:controller.signal})
  if(res.status===403){
   const html=await (await fetch('/',{cache:'no-store'})).text()
   const newToken=new DOMParser().parseFromString(html,'text/html').querySelector('meta[name=ima]')?.content
   if(newToken)token=newToken
   throw Error('reconnect')
  }
  if(!res.ok)throw Error('offline')
  const data=await res.json()
  const changed=JSON.stringify(state.models)!==JSON.stringify(data.catalog.models)
  state=data.catalog;stamp=data.since;alive=true
  collaborationJobs=data.flow?.active||[]
  window.teamFlow?.sync(data.flow?.version)
  openGemUsageLink()
  if(changed)updateChoices()
  await poll(data.jobs)
 }catch{alive=false;stamp=''}
 finally{
  clearTimeout(timeout);watcher=null;quota()
  watchTimer=setTimeout(watch,alive?50:1800)
 }
}
let gemini={threads:[],online:false,named:0,note:''},gemRequest=0
const isGeminiChat=id=>id?.startsWith('gemini:')
async function geminiList(sync=false){
 const seq=++gemRequest
 try{
  const result=await api('geminiThreads',{sync})
  if(seq===gemRequest){gemini=result;updateChoices()}
 }catch(e){
  if(seq===gemRequest)gemini={...gemini,online:false,note:'Gemini 连接暂时不可用。'+e.message}
 }
}
function gemLabel(t){
 if(!isGeminiChat(t.id))return t.group||t.origin
 if(t.saved)return '已同步 · '+t.messages+' 条消息'
 if(!t.named||!t.messages)return t.group
 return t.group+' · '+new Date(t.updated*1000).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' · '+t.messages+' 条消息'
}
async function gemOpen(thread){
 try{await api('geminiWeb',{thread})}catch(e){show(e.message)}
}
function gemWebLink(t){
 const id=t?.id||''
 if(!/^gemini:[0-9a-f]{16}$/.test(id))return ''
 return '<a class="gemOriginal" aria-label="在 Gemini 查看原对话" target="_blank" rel="noopener noreferrer" href="https://gemini.google.com/app/'+id.slice(7)+'">原对话 '+icon('launch')+'</a>'
}
function gemHelp(i,t=null,target=null){
 const path='~/Library/Application Support/ima-AI-Desktop-Pro/ADE Gemini'
 confirmation('连接 Gemini 对话','<div class="gemConnect"><strong id="connectionMsg">'+esc(gemini.online?(gemini.note||'扩展已连接，请检查 Google 账号和对话访问权限。'):'已读取 Mac 对话目录。首次查看正文需要启用 Chrome 扩展。')+'</strong>'+
  (t?'<p>'+esc(t.title)+'</p>':'')+'</div>'+
  '<div class="gemSteps"><b>1　启用一次连接</b><p>用 Chrome 打开 <code>chrome://extensions</code>，开启「开发者模式」，点「加载已解压的扩展程序」。</p>'+
  '<p>按 ⌘ ⇧ G，粘贴下面的路径，选中 ADE Gemini 文件夹。</p><code>'+esc(path)+'</code><div class="actions"><button id="copyPath">复制路径</button><button id="revealGem">打开扩展文件夹</button></div>'+
  '<b>2　打开 Gemini</b><p>在 Chrome 登录与 Mac 客户端相同的账号，展开近期对话。扩展仅在工作台请求时读取对话标题和所选对话的可见文字，无需导入。</p></div>'+
  '<div class="actions end"><button id="returnGem">返回列表</button><button id="gemWeb">在 Chrome 打开'+(t?'原对话':' Gemini')+'</button><button class="primary" id="retryGem">检查连接</button></div>')
 $('copyPath').onclick=async()=>{try{await navigator.clipboard.writeText(path);show('已复制扩展路径')}catch{show('请选中上方路径复制')}}
 $('revealGem').onclick=async()=>{try{await api('geminiSetup')}catch(e){show(e.message)}}
 $('gemWeb').onclick=()=>gemOpen(t?.id)
 $('returnGem').onclick=()=>chooseSource(i,'gem',target)
 const node=$('connectionMsg')
 let checking=false
 async function check(retry=false){
  if(!node.isConnected||checking)return
  checking=true
  if(retry)node.textContent='正在检查连接…'
  await geminiList()
  checking=false
  if(!node.isConnected)return
  if(gemini.online){
   node.textContent='已连接本机扩展。可以查看对话。'
   $('retryGem').textContent=t?'预览对话':'选择对话'
   if(retry){if(t)selectSource(i,t.id,target);else chooseSource(i,'gem',target)}
   return
  }
  if(retry)node.textContent='扩展尚未连接。请确认已启用扩展，点击 Chrome 工具栏的 ADE Gemini 图标后重试。'
  if(!retry)setTimeout(check,3500)
 }
 check()
 $('retryGem').onclick=()=>check(true)
}
let fetchingThreads=null,codexOffline=false,loadedThreads=false,bots=[],botError=false
function getThreads(){
 if(fetchingThreads)return fetchingThreads
 fetchingThreads=(async()=>{
  if(!document.querySelector('[data-origin=gem][aria-pressed=true]'))geminiList()
  const [local,cc,ag,gr]=await Promise.allSettled([api('threads'),api('codexThreads'),api('agyThreads'),api('grokBots')])
  const ready=local.status==='fulfilled'
  codexOffline=cc.status!=='fulfilled'
  $('link').className=ready?'on':''
  $('link').textContent=ready?'Alma 已连接':'Alma 未连接'
  threads=[...(local.value?.threads||[]),...(cc.value?.threads||[]),...(ag.value?.threads||[])]
  bots=gr.value?.bots||[];botError=gr.status!=='fulfilled'
  loadedThreads=true
  updateChoices()
 })().finally(()=>{fetchingThreads=null})
 return fetchingThreads
}
function status(i){
 const r=records[i],job=jobs[names[i]]
 const [style,label]=running(i)?['live',job?.state==='queued'?'已排队':'生成中…']:r.accepted?['ok','已验收']:r.error?['fail','本轮未完成']:r.answer?['wait',roles.includes(i)?'待验收':'已有回复']:['',i===9&&(!records[7].accepted||!records[8].accepted)?'等待开发验收':'待分配']
 return '<span class="status '+style+'">'+label+'</span>'
}
function progress(){
 updateSummary()
 if(window.teamFlow?.meter())return
 $('progressAction').textContent='管理进度'
 $('progressAction').onclick=manager
 const done=roles.filter(i=>records[i].accepted).length,pct=done*20
 $('task').textContent=prefs.title;$('task').title=prefs.title
 $('meter').innerHTML='<div class="pace" style="--done:'+pct+'%"><span>手动验收进度</span>'+bar(pct,'手动验收进度')+'<b>'+pct+'%</b><small>'+done+' / 5 已验收</small></div>'
 all('nav [data-go]').forEach(el=>el.classList.toggle('active',running(+el.dataset.go)))
}
const products=['gem','agy','grok','codex','claude']
const menu=$('modelMenu')
let picker=null
const productOf=r=>products.includes(r.product)?r.product:modelKind(r.model)
const agModels=()=>state.models.filter(m=>m.provider!=='codex')
function modelsOf(product){
 if(product==='codex')return state.models.filter(m=>m.provider==='codex')
 return agModels().filter(m=>product==='agy'||(product==='claude'?/^claude-opus-5-5(?:-|$)/.test(m.id):/^Gemini\b/i.test(m.name)))
}
function botName(r){
 return !r.bot?'主 Bot':bots.find(x=>x.id===r.bot)?.name||(loadedThreads?'Bot 不可用':'读取 Bot…')
}
function choiceLabel(i,isModel){
 const r=records[i],t=sourceOf(i)
 if(isModel){
  const product=productOf(r)
  const label=modelName(r.model)
  const name=r.model==='grok'?'Grok Bot':loadedThreads&&state.models.length&&!state.models.some(m=>m.id===r.model)?'不可用 · '+label:label
  return {icon:product,name,title:names[i]+' · 选择模型 · '+quotaLabels[product]+(name===quotaLabels[product]?'':' / '+name)}
 }
 const name=r.model==='grok'?botName(r):t?(t.module||t.title):r.thread?(loadedThreads?'对话不可用':'读取对话…'):productOf(r)==='codex'?'选择项目对话':'选择对话'
 return {icon:'chat',name,title:names[i]+' · '+(r.model==='grok'?'选择 Bot · '+name:t?'引用 · '+sourceTitle(t):'选择项目对话')}
}
function choiceHTML(i,isModel){
 const info=choiceLabel(i,isModel)
 return icon(info.icon)+'<span class="clip">'+esc(info.name)+'</span>'+icon('down')
}
function choices(i){
 return '<div class="choices">'+['model','thread'].map(k=>{
  const isModel=k==='model',title=esc(choiceLabel(i,isModel).title)
  return '<button class="pick '+(!isModel&&(records[i].thread||records[i].model==='grok')?'chosen':'')+'" title="'+title+'" aria-label="'+title+'" aria-haspopup="dialog" data-choice="'+k+'" data-index="'+i+'" '+(running(i)?'disabled':'')+'>'+choiceHTML(i,isModel)+'</button>'
 }).join('')+'</div>'
}
function updateChoices(){
 if(dialogIndex!==null)drawSource(dialogIndex)
 all('[data-choice]').forEach(el=>{
  const i=+el.dataset.index,isModel=el.dataset.choice==='model'
  const html=choiceHTML(i,isModel),{title}=choiceLabel(i,isModel)
  if(el._html!==html){el.innerHTML=html;el._html=html}
  el.title=title;el.setAttribute('aria-label',title)
  el.disabled=running(i)
  el.classList.toggle('chosen',!isModel&&!!(records[i].thread||records[i].model==='grok'))
 })
 const grok=records[dialogIndex]?.model==='grok'
 if($('targetHeading'))$('targetHeading').textContent=grok?'接收 Bot':'对话来源'
 if($('grokNote'))$('grokNote').hidden=!grok
 all('[data-send]').forEach(b=>b.textContent=grok?(b.dataset.send==='talk'?'准备草稿':actions[b.dataset.send]+'草稿'):actions[b.dataset.send])
 if($('send')){
  $('send').title=records[4].model==='grok'?'准备 Grok Bot 草稿':'发送任务'
  $('send').setAttribute('aria-label',$('send').title)
 }
 if(menu.open&&picker){
  if(running(picker.i))menu.close()
  else if(picker.product)modelOptions()
 }
}
function positionMenu(){
 if(!menu.open||!picker)return
 const {top,bottom,left}=picker.rect
 const margin=10,w=menu.offsetWidth,h=menu.offsetHeight
 const y=bottom+h+16<=innerHeight?bottom+6:top>=h+16?top-h-6:Math.min(innerHeight-h-margin,top)
 menu.style.left=Math.max(margin,Math.min(left,innerWidth-margin-w))+'px'
 menu.style.top=Math.max(margin,y)+'px'
}
function openModels(i,anchor){
 const selected=productOf(records[i])
 picker={i,rect:anchor.getBoundingClientRect(),product:''}
 menu.classList.remove('expanded')
 menu.innerHTML='<section class="products"><div class="menuHeading"><strong>选择 AI 产品</strong><button data-close aria-label="关闭">'+icon('close')+'</button></div>'+
  products.map(p=>'<button data-product="'+p+'" class="p-'+p+'" aria-pressed="'+(p===selected)+'">'+icon(p)+'<span>'+quotaLabels[p]+'</span>'+
   (p===selected?'<b aria-label="当前选用">✓</b>':'')+(p==='grok'?'<small>直接选用</small>':icon('right'))+'</button>').join('')+'</section><section id="modelOptions"></section>'
 menu.showModal()
 positionMenu()
 menu.querySelector('[data-product="'+selected+'"]').focus({preventScroll:true})
}
function modelOptions(){
 const {i,product}=picker
 const list=modelsOf(product),groups=new Map(),single=[]
 for(const m of list){
  const parts=m.name.match(/^(.+?) \((Low|Medium|High|XHigh|Neon|Argon|Carbon)\)$/i)
  if(!parts){single.push(m);continue}
  if(!groups.has(parts[1]))groups.set(parts[1],[])
  groups.get(parts[1]).push({...m,level:parts[2]})
 }
 const order=['Low','Medium','High','XHigh']
 const option=m=>'<button data-model="'+esc(m.id)+'" title="'+esc(m.name)+'" aria-label="'+esc(m.name)+'" aria-pressed="'+(m.id===records[i].model)+'">'+esc(m.level||m.name)+'</button>'
 const opus=product==='claude'&&groups.size===1&&!single.length
 const html='<div class="menuHeading"><button id="backProducts" aria-label="返回 AI 产品">'+icon('right')+'</button><strong>'+quotaLabels[product]+'</strong><small>'+(['gem','claude'].includes(product)?'Antigravity · ':'')+list.length+' 个选项</small></div>'+
  (product==='gem'?'<p class="note">这里的 Gemini 模型使用 Antigravity 额度。Gemini 应用额度单独显示。</p>':'')+
  [...groups].map(([name,levels])=>'<div class="levelGroup'+(opus?' opusLevels':'')+'"><b>'+(opus?'选择推理强度':esc(name))+'</b><div>'+levels.sort((a,b)=>order.indexOf(a.level)-order.indexOf(b.level)).map(option).join('')+'</div></div>').join('')+
  (opus?'<p class="note">通过 Antigravity 调用，三档共享周额度。</p>':'')+
  (single.length?'<div class="singles">'+single.map(option).join('')+'</div>':'')+
  (!list.length?'<p class="note">'+(state.refreshing?.includes(product==='codex'?'codexModels':'models')?'正在读取本机模型…':'暂未读到可用模型，请检查本机登录状态。')+'</p>':'')
 const pane=$('modelOptions')
 if(pane._html!==html){pane.innerHTML=html;pane._html=html;pane.scrollTop=0}
 positionMenu()
}
function applyModel(product,id){
 const i=picker.i,r=records[i]
 if(running(i))return menu.close()
 if(product!=='grok'&&!modelsOf(product).some(m=>m.id===id))return modelOptions()
 if(i===5){
  menu.close()
  return pmDesk.handoff({product,model:id}).catch(e=>show(e.message))
 }
 r.model=id;r.product=product
 menu.close()
 save(i);updateChoices();quota()
}
menu.onclick=e=>{
 const button=e.target.closest('button')
 if(!button||!picker)return
 if(button.id==='backProducts'){
  const previous=picker.product
  picker.product='';menu.classList.remove('expanded')
  menu.querySelector('[data-product="'+previous+'"]').focus()
  positionMenu();return
 }
 const {product,model}=button.dataset
 if(product==='grok')return applyModel(product,'grok')
 if(product){
  picker.product=product
  all('[data-product]').forEach(b=>b.classList.toggle('browsing',b===button))
  menu.classList.add('expanded');modelOptions()
  const first=menu.querySelector('[data-model][aria-pressed="true"]')||menu.querySelector('[data-model]')||$('backProducts')
  first.focus({preventScroll:true})
 }else if(model)applyModel(picker.product,model)
}
menu.addEventListener('close',()=>{if(!menu.open){picker=null;menu.replaceChildren()}})
window.addEventListener('resize',positionMenu)
closeOnBackdrop(menu)
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-choice]')
 if(!el)return
 const i=+el.dataset.index
 if(running(i))return
 if(el.dataset.choice==='model')openModels(i,el)
 else if(records[i].model==='grok')chooseBot(i)
 else chooseSource(i)
})
const teamIndices=[4,...roles,10]
const teamGlyph=i=>['compass','case','paint','screen','server','check','book'][i-4]
const portrait=i=>'<span aria-hidden="true" class="avatar">'+icon(teamGlyph(i))+'</span>'
function card(i){
 return '<article class="agent"><button class="profile" data-go="'+i+'" aria-label="打开'+names[i]+'">'+portrait(i)+'<b>'+names[i]+'</b></button>'+
   status(i)+choices(i)+tags(i)+'<button class="more" data-go="'+i+'" aria-label="查看'+names[i]+'对话">查看对话 '+icon('right')+'</button></article>'
}
function drawCrew(){
 $('crew').innerHTML='<div class="sectionTitle"><h2>开发团队</h2><button data-go="10">'+icon('book')+'知识库</button></div>'+
  '<div class="columnLabels"><span>岗位</span><span>工作状态</span><span>回答模型</span><span>对话上下文</span><span>周剩余</span></div>'+roles.map(card).join('')
 progress()
}
function drawMain(){
 const main=$('mainbox'),i=4
 main.innerHTML='<button class="profile" data-go="4" title="查看主 Agent 对话">'+portrait(i)+'<b>主 Agent</b>'+status(i)+icon("launch")+'</button>'+
 '<textarea id="taskInput" aria-label="向主 Agent 下达任务" placeholder="向主 Agent 下达新的任务…" '+(running(i)?'disabled':'')+'>'+esc(records[i].instruction)+'</textarea>'+
 choices(i)+'<button class="send" id="send" aria-label="发送主任务" title="发送任务" '+(running(i)?'disabled':'')+'>'+icon('up')+'</button>'
 main.querySelector('.choices').insertAdjacentHTML('beforeend',tags(4))
 $('taskInput').oninput=e=>{records[4].instruction=e.target.value;save(4)}
 $('send').onclick=()=>prepare(4,'talk')
 $('taskInput').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&(e.ctrlKey||e.metaKey))prepare(4,'talk')}
}
const modal=$('modal'),confirmBox=$('confirm')
function openPanel(title,content,i=null,mid=false){
 document.body.classList.remove('reveal')
 dialogIndex=i
 modal.classList.toggle('mid',mid)
 $('contents').innerHTML='<div class="modTop"><h2 id="modTitle">'+esc(title)+'</h2><button aria-label="关闭" data-close>'+icon('close')+'</button></div>'+content
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function confirmation(title,content){
 $('confirmBody').innerHTML='<div class="modTop"><h2 id="confirmTitle">'+esc(title)+'</h2><button aria-label="关闭" data-close>'+icon('close')+'</button></div>'+content
 if(!confirmBox.open)confirmBox.showModal()
 confirmBox.scrollTop=0
}
function closeOnBackdrop(el){
 el.addEventListener('click',e=>{if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close()}})
}
closeOnBackdrop(modal);closeOnBackdrop(confirmBox)
modal.onclose=()=>{dialogIndex=null;$('contents').replaceChildren()}
confirmBox.onclose=()=>{if(!confirmBox.open)$('confirmBody').replaceChildren()}
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return
 const d=el.dataset
 if(d.close!==undefined)el.closest('dialog').close()
 if(d.go!==undefined)workspace(+d.go)
 if(d.manage!==undefined)manager()

})
function sampleLabel(b){
 return (b.source==='web'?'网页同步':'手动记录')+'于 '+dateLabel(b.at*1000)
}
function appWeekSummary(week){
 return valid(week)?'周剩余 '+percentage(week)+'，'+sampleLabel(week)+'，'+resetOf(week):'尚无本周记录'
}
function openGemUsageLink(){
 if(location.hash!=='#gemini-usage'||!state.geminiApp)return
 history.replaceState(null,'',location.pathname+location.search)
 gemUsagePanel()
}
window.addEventListener('hashchange',openGemUsageLink)
function gemUsagePanel(){
 const account=state.geminiApp?.account,week=state.geminiApp?.weekly
 if(!account)return show('尚未获取 Gemini 绑定信息，请检查本机服务并刷新页面。')
 const identity=esc(account.label)+' · '+esc(account.mask)
 const previous=appWeekSummary(week)
 confirmation('Gemini 应用周额度',
  '<div class="gemAccount"><b>'+identity+'</b><div id="gemReading">'+esc(previous)+'</div></div>'+
  '<div><p>用上方账号打开 <a class="gemPage" href="https://gemini.google.com/usage" target="_blank" rel="noopener noreferrer">Gemini 用量限额 '+icon('launch')+'</a>，请查看「每周限额」。</p>'+
  '<p class="note">这里记录 Gemini 应用的余额。工作台内发送 Gemini 任务仍使用 Antigravity 额度。</p></div>'+
  '<form id="weekForm" class="stack">'+
  '<div class="weekFields"><label>本周已使用（%）<input id="weekUsed" type="number" inputmode="decimal" required min="0" max="100" step="any" placeholder="填已用比例"></label>'+
  '<label>每周重置时间（本地）<input id="weekReset" type="datetime-local" required></label></div>'+
  '<p id="weekPreview" class="note" role="status">也可复制「每周限额」整段文字，粘贴到已使用比例框。</p>'+
  '<label class="weekCheck"><input id="weekCheck" type="checkbox" required>已核对 '+esc(account.label)+' 的每周用量</label>'+
  '<div class="actions end"><button type="button" data-close>取消</button><button type="submit" class="primary" id="saveWeek">保存周用量</button></div></form>'+
  '<details class="weekMore"><summary>通过 Chrome 扩展同步</summary>'+
  '<p>在 Chrome 的扩展程序管理页启用或重新加载 ADE Gemini 1.1。首次使用时请开启开发者模式，点「加载已解压的扩展程序」，选择下方按钮打开的文件夹。</p>'+
  '<p>在 Chrome 打开或刷新目标账号的用量页即可同步。点「读取 Chrome 用量页」会临时打开用量页，只接收邮箱匹配的每周记录。</p>'+
  '<div class="actions"><button id="usageFolder">显示扩展文件夹</button><button id="syncWeek">读取 Chrome 用量页</button></div></details>'+
  '<p id="weekError" role="alert" hidden></p>')
 const form=$('weekForm'),used=$('weekUsed'),reset=$('weekReset'),preview=$('weekPreview'),error=$('weekError')
 const localDate=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
 reset.min=localDate(new Date(Date.now()+60000))
 reset.max=localDate(new Date(Date.now()+169*3600000))
 if(valid(week))reset.value=localDate(new Date(week.reset))
 function update(){
  preview.textContent=used.validity.valid?'换算后本周剩余 '+Number((100-used.valueAsNumber).toFixed(2))+'%':'请填写 0 至 100 的已使用比例。'
  $('weekCheck').checked=false
  error.hidden=true
 }
 used.oninput=reset.oninput=update
 used.onpaste=e=>{
  const text=e.clipboardData.getData('text/plain').trim()
  if(/^\d+(\.\d+)?$/.test(text))return
  e.preventDefault()
  const week=parseGeminiWeek(text)
  used.value=week?week.used:''
  if(week)reset.value=localDate(new Date(week.reset*1000))
  update()
  if(!week)preview.textContent='请只复制「每周限额」及对应的已使用比例和重置时间，或手动输入。'
 }
 async function sync(cmd,data){
  const buttons=[...$('confirmBody').querySelectorAll('#saveWeek,#syncWeek')]
  buttons.forEach(b=>b.disabled=true)
  error.hidden=true
  try{
   const result=await api(cmd,data)
   state.geminiApp=result
   quota()
   if(form.isConnected&&confirmBox.open)confirmBox.close()
   show('Gemini 应用周剩余 '+percentage(result.weekly))
  }catch(e){
   error.textContent=e.message
   error.hidden=false
   buttons.forEach(b=>b.disabled=false)
  }
 }
 form.onsubmit=e=>{
  e.preventDefault()
  sync('geminiWeek',{window:'weekly',accountId:account.id,used:used.valueAsNumber,
   reset:new Date(reset.value).getTime()/1000,confirmed:$('weekCheck').checked})
 }
 $('syncWeek').onclick=async e=>{
  const b=e.currentTarget
  b.textContent='正在读取…'
  await sync('syncGeminiWeek',{})
  b.textContent='读取 Chrome 用量页'
 }
 $('usageFolder').onclick=async()=>{try{await api('geminiSetup')}catch(e){show(e.message)}}
}
$('quotaRows').onclick=e=>{if(e.target.closest('#gemUsage'))gemUsagePanel()}
async function manager(){
 try{await memoryBoot()}catch(e){return show(e.message)}
 openPanel('项目管理',projectControls()+'<label>项目名称<input id="rename" maxlength="90" value="'+esc(prefs.title)+'"></label><div><h3>手动模式 · 开发进度</h3><p class="note">半自动协同由任务自动记录进度。手动模式的五项交付各占 20%。模型完成回复后，由你确认实际交付结果。取消勾选可撤回验收。</p></div>'+
 '<div>'+roles.map((i,j)=>'<div class="row"><label><input type="checkbox" data-done="'+i+'" '+(records[i].accepted?'checked ':'')+(running(i)?'disabled':'')+'>'+names[i]+' · '+labels[j]+'</label>'+status(i)+'</div>').join('')+'</div><div class="actions end"><button data-close>取消</button><button id="saveProject" class="primary">保存进度</button></div>',null,true)
 editProjects()
 $('saveProject').onclick=async()=>{
  const title=$('rename').value.trim()
  if(!title)return show('请填写任务名称')
  try{
   updateIndex(await api('memoryProject',{project:prefs.project,title}))
   const pmBox=document.querySelector('[data-done="5"]:not(:disabled)')
   if(pmBox&&!pmBox.checked&&records[5].pmAccepted){
    const ref={project:prefs.project,module:names[5],task:'main'}
    const previous=await api('pmState',ref)
    if(previous.delivery?.turn!==records[5].pmAccepted)throw Error('产品经理交付版本已更新，请重新核对。')
    await api('pmChange',{...ref,version:previous.version,action:'revoke'})
    delete records[5].pmAccepted
   }
  }
  catch(e){return show(e.message)}
  all('[data-done]:not(:disabled)').forEach(box=>{const i=+box.dataset.done;if(!running(i)){records[i].accepted=box.checked;save(i)}})
  drawCrew();modal.close()
 }
}
$('settings').onclick=()=>{
 openPanel('设置','<section class="keySlot"><div><h3>API Key</h3><span id="keyStatus" role="status">正在检查…</span></div>'+
 '<p class="note">预留给后续的 API 接入。仅在本机加密保存，当前模型仍沿用原有登录方式。</p>'+
 '<div><input type="password" id="providerKey" aria-label="API Key" placeholder="填写 API Key" maxlength="4096" autocomplete="new-password" spellcheck="false" autocapitalize="off" disabled>'+
 '<button type="button" id="clearKey" hidden>移除</button><button type="button" class="primary" id="storeKey" disabled>保存密钥</button></div></section>'+
 '<h3>额度预警</h3><p>周额度按下次重置时间由近到远排列，时间未知或待同步的排在末尾。Gemini 应用只显示绑定账号的每周记录，可在首页点开更新。Antigravity 与 Codex 通常每 45 秒更新一次，工作台有任务时加快查询。Grok Bot 跟随本机客户端的用量快照。</p>'+
 '<label class="row">余额偏低（%）<input type="number" id="low" min="1" max="100" value="'+prefs.low+'"></label><label class="row">即将用尽（%）<input type="number" id="urgent" min="0" max="99" value="'+prefs.urgent+'"></label>'+
 '<div class="inset"><b>本机 Alma · Antigravity · Codex</b><p class="note">可选 '+state.models.length+' 个模型与推理档位。重置时间按本机时区显示。绿色高亮表示本工作台有任务正在运行。模型请求会消耗所选服务的额度。选择对话后可预览引用。Grok Bot 需在客户端确认发送。</p></div>'+
 '<p class="note">进度、草稿与最近回复保存在此浏览器。ADE 独立记忆在本机加密保存。文字任务和回复同时留在对应岗位的 Alma 会话中。</p><div class="actions end"><button data-close>取消</button><button id="savePrefs" class="primary">保存设置</button></div>',null,true)
 const field=$('providerKey'),status=$('keyStatus'),write=$('storeKey'),clear=$('clearKey')
 async function keyAction(cmd){
  const value=cmd==='save'?field.value.trim():null
  if(cmd==='save'&&(!value||/[^\x21-\x7e]/.test(value))){
   status.textContent='请检查密钥格式';field.focus();return
  }
  field.value='';field.disabled=write.disabled=clear.disabled=true
  try{
   const result=await api(cmd,value?{value}:{},'/key-slot')
   const saved=result.configured
   status.textContent=saved?'已保存到本机':'未设置'
   field.placeholder=saved?'输入新密钥以替换':'填写 API Key'
   write.textContent=saved?'更新密钥':'保存密钥'
   clear.hidden=!saved
   clear.disabled=field.disabled=false
  }catch(e){status.textContent='本机密钥服务不可用，请重新打开设置'}
 }
 field.oninput=()=>{write.disabled=!field.value.trim()}
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!write.disabled)keyAction('save')}
 write.onclick=()=>keyAction('save')
 clear.onclick=()=>{
   confirmation('移除 API Key','<p>将移除本机预留的密钥，已有的模型登录不受影响。</p><div class="actions end"><button data-close>取消</button><button id="removeKey" class="primary">确认移除</button></div>')
   $('removeKey').onclick=()=>{confirmBox.close();keyAction('clear')}
 }
 keyAction('status')
 $('savePrefs').onclick=()=>{
  if(field.value.trim()){field.focus();return status.textContent='请先保存密钥或清空输入框'}
  const low=$('low').valueAsNumber,urgent=$('urgent').valueAsNumber
  if(!(Number.isInteger(low)&&Number.isInteger(urgent)&&low<=100&&urgent>=0&&urgent<low))return show('请填写 0 至 100 的整数，且即将用尽阈值应更低')
  Object.assign(prefs,{low,urgent});keep();quota();modal.close()
 }
}
const actions={prompt:'写提示词',draft:'起草文稿',review:'审核文稿',talk:'发送任务'}
function workspace(i){
 if(i===5)return pmDesk.open().catch(e=>show(e.message))
 const doc=i<4,member=roles.includes(i),r=records[i],lib=i===10,cur=names[i]
 const button=op=>'<button class="'+(op==='talk'||op==='draft'?'primary':'')+'" data-send="'+op+'">'+actions[op]+'</button>'
 const header=member?cur+' Agent':cur
 openPanel(header,
 '<div class="contextHead"><b>回答模型</b><b id="targetHeading">对话来源</b></div>'+choices(i)+'<div class="sourceTools" id="sourceTools"></div><small id="grokNote" hidden>这里只准备草稿。在所选 Bot 中确认发送，回复在 Grok Bot 查看。</small><div class="submeter">'+tags(i)+'<span id="phase">'+status(i)+'</span></div>'+
 '<div class="cols"><div class="stack"><label>'+(doc?'我的要求':lib?'查阅要求':'任务内容')+'<textarea rows="3" id="instruction" placeholder="输入本轮希望得到的结果…">'+esc(r.instruction)+'</textarea></label>'+
 '<div class="memoryStrip">'+icon('leaf')+'<span class="clip" id="memoryStatus"></span><button id="memoryManage">记忆中心</button></div>'+
 '<label>'+(lib?'知识库资料':doc?'资料与草稿':'参考材料（可选）')+'<textarea rows="4" id="draft" placeholder="可粘贴文字或追加 TXT、Markdown 内容">'+esc(r.draft)+'</textarea></label>'+
 '<div class="toolbar"><input hidden type="file" accept=".txt,.md,.markdown,text/plain,text/markdown" id="imported"><button id="importFile">导入材料</button><small>在本机浏览器中保存</small></div>'+
 '<div class="actions">'+(doc?button('draft')+button('prompt')+button('review'):button('talk'))+(i===5?'<button id="pmReview">从产品视角审阅</button>':'')+(i===6?'<button id="visitImage">视觉审校</button>':'')+'</div><p class="errors" id="error"></p></div>'+
 '<div class="stack"><div class="toolbar"><h3 id="sectionName">最近回复</h3><button id="history">Alma 会话记录</button></div>'+
 '<div id="output" class="response"></div><small id="time"></small><div class="actions"><button id="copy">复制回复</button><button id="export">导出 Markdown</button><button id="rememberAnswer">记住这条</button>'+(i===4?'<button id="assign">分派任务</button>':'')+'</div></div></div>'+
 '<div class="footRow"><button id="native">'+icon('chat')+'在 Alma 查看</button><small>记忆按项目和岗位匹配，确认前可核对内容。</small>'+(member?'<button id="accept" class="primary"></button>':'')+'</div>',i)
 for(const k of ['instruction','draft'])$(k).oninput=e=>{r[k]=e.target.value;save(i);if(i===4&&k==='instruction')$('taskInput').value=r[k]}
 memoryStatus(i)
 $('memoryManage').onclick=()=>memoryCenter(i,true)
 $('rememberAnswer').onclick=()=>{
  const selected=window.getSelection()
  const excerpt=selected?.rangeCount&&$('output').contains(selected.getRangeAt(0).commonAncestorContainer)?selected.toString().trim():''
  memoryCenter(i,true,excerpt||r.answer)
 }
 if(i===5)$('pmReview').onclick=()=>{
  if(!r.thread&&!r.draft?.trim()){show('先选择要审阅的项目对话，或加入产品材料。');chooseSource(i);return}
  const prompt='请从产品经理视角审视材料中的产品。结合对话证据，指出目标用户、关键流程和优先解决的问题，给出可验证的改进建议。缺少依据的地方请明确标注。'
  if(!r.instruction?.includes(prompt)){
   r.instruction=[r.instruction,prompt].filter(Boolean).join('\n\n')
   $('instruction').value=r.instruction;save(i)
  }
  prepare(i,'talk')
 }
 $('importFile').onclick=()=>$('imported').click()
 $('imported').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return
  if(f.size>256000||!/\.(txt|md|markdown)$/i.test(f.name))return show('请选用 256 KB 内的 TXT 或 Markdown 文件')
  const text=await f.text()
  if(dialogIndex!==i)return
  r.draft=[r.draft,text].filter(Boolean).join('\n\n');$('draft').value=r.draft;save(i)
 }
 all('[data-send]').forEach(b=>b.onclick=()=>prepare(i,b.dataset.send))
 $('native').onclick=async()=>{try{await api('open',{module:cur})}catch(e){show(e.message)}}
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(r.answer);show('已复制回复')}catch{show('复制失败，请选中文字复制')}}
 $('export').onclick=()=>{
  const data=['# '+cur,'## 我的要求',r.instruction,'## 资料与草稿',r.draft,'## 模型回复',r.answer].join('\n\n')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/markdown;charset=utf-8'}))
  a.download=cur+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 $('history').onclick=()=>showHistory(i)
 if(member)$('accept').onclick=()=>{r.accepted=!r.accepted;save(i);drawCrew();updatePanel(i)}
 if(i===6)$('visitImage').onclick=visual
 if(i===4)$('assign').onclick=assign
 updatePanel(i)
}
function updatePanel(i){
 if(dialogIndex!==i||!$('output'))return
 const r=records[i],busy=running(i)
 $('phase').innerHTML=status(i)
 $('error').textContent=r.error||r.warning||''
 $('sectionName').textContent='最近回复';$('history').textContent='Alma 会话记录'
 $('output').className='response';$('output').textContent=r.answer||(busy?'正在等候模型回复…':'暂无回复。可查看本岗位的 Alma 会话记录。')
 $('time').textContent=r.time?[r.time,actions[r.op],r.lastModel&&modelName(r.lastModel)].filter(Boolean).join(' · '):''
 $('copy').disabled=!r.answer
 $('rememberAnswer').disabled=busy||!r.answer
 if($('assign'))$('assign').disabled=!r.answer||busy
 if($('accept')){
  $('accept').textContent=r.accepted?'撤销验收':'确认验收'
  $('accept').disabled=busy
 }
 all('[data-send],#draft,#instruction,#importFile,#pmReview,#memoryManage').forEach(b=>b.disabled=busy)
 updateChoices()
}
async function showHistory(i){
 if($('output').className==='history')return updatePanel(i)
 const view=$('output')
 $('rememberAnswer').disabled=true
 view.className='history';view.textContent='正在读取 Alma 会话…'
 $('sectionName').textContent='Alma 记录 · 跨项目';$('history').textContent='返回最近回复'
 try{
  const tid=threads.find(t=>t.module===names[i])?.id
  if(!tid)throw Error('未连接 Alma，会话列表将在恢复连接后自动更新')
  const data=await api('preview',{thread:tid})
  if(view.className!=='history')return
  view.innerHTML=(data.truncated?'<small>仅显示最近片段，完整内容请在 Alma 查看。</small>':'')+(data.items.map(m=>'<small>'+(m.role==='user'?'我':esc(names[i]))+'</small><blockquote class="'+m.role+'">'+esc(m.text)+'</blockquote>').join('')||'这段会话暂无文字记录。')
  view.scrollTop=view.scrollHeight
 }catch(e){view.textContent=e.message}
}
function assign(){
 const r=records[4]
 confirmation('分派主 Agent 的回复','<label>接收岗位<select id="target" class="qtyBtn">'+roles.map(i=>'<option value="'+i+'">'+names[i]+'</option>').join('')+'</select></label><label>要交给该岗位的任务<textarea id="assigned" rows="7">'+esc(r.answer)+'</textarea></label><p class="note">将内容追加到该岗位的任务输入框，可继续编辑后发送。</p><div class="actions end"><button data-close>取消</button><button class="primary" id="handover">放入任务框</button></div>')
 $('handover').onclick=()=>{
  const i=+$('target').value
  if(running(i))return show('该岗位正在运行，请稍后分派')
  if(i===5){
   const assignment=$('assigned').value.trim()
   confirmBox.close()
   return pmDesk.open({task:'main',assignment}).catch(e=>show(e.message))
  }
  records[i].instruction=[records[i].instruction,$('assigned').value.trim()].filter(Boolean).join('\n\n')
  save(i);confirmBox.close();workspace(i)
 }
}
function sourceTitle(t){
 return (t.archived?'已归档 · ':'')+(t.origin==='Codex'?t.group+' / ':'')+(t.module||t.title)
}
function drawSource(i){
 const host=$('sourceTools')
 if(!host||dialogIndex!==i)return
 const r=records[i],t=sourceOf(i)
 const picked=t?esc((t.origin||'Alma')+' · '+sourceTitle(t)):r.thread?'来源不可用，请重新选择':'可选 · 引用其他对话的上下文'
 const text='<span class="clip" title="'+picked+'">'+picked+'</span><div class="actions"><button id="findChat">'+icon('folder')+'项目对话</button>'+
 (t?'<button id="peek">预览引用</button>':'')+(isGeminiChat(t?.id)?'<button id="gemOriginal">打开 Gemini 原对话</button>':'')+(t?.origin==='Codex'?'<button id="openChat">在 Codex 打开 '+icon('launch')+'</button>':'')+'</div>'
 if(host._html!==text){
  host.innerHTML=text;host._html=text
  $('findChat').onclick=()=>chooseSource(i)
  if($('peek'))$('peek').onclick=()=>quoteDialog(i)
  if($('gemOriginal'))$('gemOriginal').onclick=()=>window.open('https://gemini.google.com/app/'+t.id.slice(7),'_blank','noopener,noreferrer')
  if($('openChat'))$('openChat').onclick=async()=>{try{await api('openSource',{thread:t.id})}catch(e){show(e.message)}}
 }
 $('findChat').disabled=running(i)
 if($('peek'))$('peek').disabled=running(i)
}
const sourceLabels={codex:'Codex',gem:'Gemini',agy:'Antigravity',alma:'Alma'}
const sourceKind=t=>({ADE:'ade',Codex:'codex',Gemini:'gem',Antigravity:'agy'}[t.origin]||'alma')
const imports=load('ade.savedChats')
function localChats(){
 const recent=records.flatMap((r,i)=>r.answer&&modelKind(r.lastModel)==='gem'?
  [{id:'recent:'+i+':'+r.time,title:names[i]+' · '+r.time,origin:'Gemini',group:'工作台最近回复',text:r.answer,question:r.lastQuestion}]:[])
 return [...Object.values(imports),...recent]
}
const sourceOf=i=>[...threads,...gemini.threads,...localChats()].find(t=>t.id===records[i].thread)
function selectSource(i,id,target=null){
 if(target){
  if(!id)return target.select(null)
  const t=[...threads,...gemini.threads,...localChats(),...target.rows].find(row=>row.id===id)
  if(!t)return show('对话列表已更新，请重新选择。')
  if(isGeminiChat(id)&&!t.saved&&!gemini.online)return gemHelp(i,t,target)
  return target.select(t)
 }
 if(running(i))return
 if(i===5&&id){
  const read=async()=>{
   if(!pmDesk.active())await pmDesk.open({task:'main'})
   if(pmDesk.active())await pmDesk.source(id)
  }
  return read().catch(e=>show(e.message))
 }
 if(isGeminiChat(id)){
  const candidate=gemini.threads.find(t=>t.id===id)
  if(!candidate)return show('对话列表已更新，请重新选择。')
  if(!candidate.saved&&!gemini.online)return gemHelp(i,candidate)
  return quoteDialog(i,null,candidate)
 }
 const r=records[i]
 if(r.thread!==id)delete r.range
 r.thread=id;save(i);updateChoices()
 if(id)quoteDialog(i)
 else confirmBox.close()
}
function chooseBot(i){
 const r=records[i]
 confirmation('选择 Grok Bot','<div id="botChoices"></div><p class="note" id="botMsg"></p><div class="footRow"><button id="botSource">引用其他对话</button><button data-close>返回</button></div>')
 const list=$('botChoices')
 function draw(){
  if(!list.isConnected)return
  const row=(id,name)=>'<button data-bot="'+esc(id)+'" aria-pressed="'+((r.bot||'')===id)+'">'+icon('grok')+'<span>'+esc(name)+'</span>'+((r.bot||'')===id?'<b>✓</b>':'')+'</button>'
  list.innerHTML=row('','主 Bot')+bots.map(b=>row(b.id,b.name)).join('')
  $('botMsg').textContent=botError?'暂时无法读取子 Bot，请检查 Grok Bot 的登录状态。':'主 Bot 跟随客户端的默认设置。选好后，在 Grok Bot 里确认发送。'
 }
 list.onclick=e=>{
  const b=e.target.closest('[data-bot]')
  if(!b||running(i))return
  r.bot=b.dataset.bot;save(i);updateChoices();confirmBox.close()
  if(i===5)pmDesk.render()
 }
 $('botSource').onclick=()=>chooseSource(i)
 draw();getThreads().then(draw)
}
function importChat(i,kind,target=null){
 const origin=sourceLabels[kind]
 confirmation('添加 '+origin+' 对话','<label>对话标题<input id="chatName" maxlength="100" placeholder="便于再次选择的名称"></label><label>可引用的对话文字<textarea id="chatBody" rows="8" placeholder="粘贴已选对话，或导入 TXT、Markdown"></textarea></label><input type="file" accept=".md,.txt,.markdown" id="chatFile"><p class="note">只保存在此浏览器，最多 53,900 字。可以随时在对话列表中移除。</p><div class="actions end"><button id="chatBack">返回</button><button class="primary" id="saveChat">保存并预览</button></div>')
 $('chatBack').onclick=()=>chooseSource(i,kind,target)
 $('chatFile').onchange=async e=>{
  const f=e.target.files[0]
  if(!f)return
  if(f.size>250000||!/\.(txt|md|markdown)$/i.test(f.name))return show('请选择 250 KB 内的 TXT 或 Markdown。')
  const dest=$('chatBody')
  if(!$('chatName').value)$('chatName').value=f.name.replace(/\.[^.]*$/,'').slice(0,100)
  dest.value=await f.text()
 }
 $('saveChat').onclick=()=>{
  const text=$('chatBody').value.trim(),title=$('chatName').value.trim()||text.slice(0,32)
  if(!text||text.length>53900)return show('请填写 1 至 53,900 字的对话文字。')
  const id='import:'+crypto.randomUUID()
  imports[id]={id,origin,group:'本机导入',title,text}
  try{localStorage.setItem('ade.savedChats',JSON.stringify(imports))}
  catch{delete imports[id];return show('保存失败，请检查本机浏览器空间。')}
  selectSource(i,id,target)
 }
}
function chooseSource(i,preferred,target=null){
 const r=target?.record||records[i],p=productOf(r)
 const sources=target?{...sourceLabels,ade:'ADE'}:sourceLabels
 let kind=preferred||(p==='claude'?'agy':p==='grok'?'codex':p),project=null
 confirmation(target?'主 Agent · 选择对话':'选择对话','<div class="sourceTabs'+(target?' leadTabs':'')+'">'+Object.entries(sources).map(([id,label])=>'<button data-origin="'+id+'">'+(id==='alma'||id==='ade'?icon('chat'):icon(id))+label+'</button>').join('')+'</div>'+
  '<div id="sourceCrumb" class="toolbar"></div><div id="gemStatus" hidden><span id="gemStatusLine" role="status"></span><button id="gemConnectBtn">连接说明</button></div><input id="findText" type="search" aria-label="搜索项目或对话"><div id="sourceList"></div>'+
  '<p id="originNote" class="note"></p><div class="footRow"><button id="addChat">导入对话</button><button id="noSource">不引用对话</button><button data-close>取消</button></div>')
 const list=$('sourceList'),input=$('findText'),crumb=$('sourceCrumb')
 let loadingGem=false,gemTimer,showOlder=false
 $('gemConnectBtn').onclick=()=>gemHelp(i,null,target)
 async function syncGem(){
  clearTimeout(gemTimer)
  if(!list.isConnected||kind!=='gem'||loadingGem)return
  loadingGem=true
  render()
  await geminiList(true)
  loadingGem=false
  if(!list.isConnected||kind!=='gem')return
  render()
  gemTimer=setTimeout(syncGem,gemini.online?30000:4200)
 }
 function render(){
  if(!list.isConnected)return
  const projectList=kind==='codex'&&!project
  all('[data-origin]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.origin===kind))
  const rows=[...threads,...gemini.threads,...localChats(),...(target?.rows||[])].filter(t=>sourceKind(t)===kind)
  const terms=input.value.trim().toLowerCase().split(/\s+/)
  const older=t=>kind==='gem'&&gemini.savedCount&&!t.named&&isGeminiChat(t.id)
  const olderCount=rows.filter(older).length
  const matched=rows.filter(t=>(!older(t)||showOlder||terms[0])&&(!project||t.project===project.id)&&terms.every(s=>(t.group+' '+t.title+' '+(t.module||'')).toLowerCase().includes(s)))
  matched.sort((a,b)=>Number(!!b.saved)-Number(!!a.saved)||Number(!!a.archived)-Number(!!b.archived)||Number(b.updated||0)-Number(a.updated||0))
  input.placeholder=projectList?'搜索项目名或对话标题':'搜索对话标题'
  crumb.innerHTML=project?'<button id="backProjects">‹ 返回项目</button><b class="clip">'+esc(project.name)+'</b><small>选择对话</small>':
   '<b>'+sources[kind]+' · '+(projectList?'选择项目':'选择对话')+'</b>'
  if(project)$('backProjects').onclick=()=>{project=null;reset()}
  $('addChat').hidden=kind!=='agy'
  $('gemStatus').hidden=kind!=='gem'
  if(kind==='gem'){
   const n=gemini.threads.filter(t=>t.messages&&!t.saved).length
   $('gemStatusLine').textContent='本机 '+n+' 条对话 · '+(loadingGem?'正在同步…':gemini.online?(gemini.note||'已同步 '+gemini.named+' 个标题'):'启用连接后显示标题与正文')
   $('gemStatus').classList.toggle('synced',gemini.online&&!gemini.note)
   $('gemConnectBtn').textContent=gemini.online?'连接说明':'启用连接'
  }
  if(kind==='gem'&&gemini.savedCount){
   const time=new Date(gemini.savedAt*1000).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
   $('gemStatusLine').textContent=gemini.savedCount+' 条对话可预览 · '+time+' 同步'
   $('gemStatus').classList.add('synced')
   $('gemConnectBtn').textContent='更多连接'
  }
  if(kind==='gem'&&gemini.restoreError)$('gemStatusLine').textContent='未能解锁本机副本，原始文件已保留。'
  $('originNote').textContent=kind==='ade'?'仅列出本项目的主 Agent 手动记录和已结束的协同。':kind==='gem'&&gemini.savedCount?'已同步的对话可以直接引用。只有确认发送后，引用内容才会发给所选模型。':kind==='gem'?'仅在选择时读取对话正文，发送前可预览和删改。':
   kind==='agy'?'仅引用本机可读取的对话文字。未列出的对话可以手动导入。':
   kind==='codex'&&codexOffline?'Codex 当前未连接，请检查本机登录状态。':'选中对话后可预览引用，发送前可删改。'
  const empty='<p class="note">'+(!loadedThreads?'正在读取…':terms[0]?'没有匹配结果':projectList?'暂无可用项目':'暂无可引用的对话')+'</p>'
  let optionsHTML
  if(projectList){
   const projects=new Map()
   for(const t of matched){
    if(!projects.has(t.project))projects.set(t.project,{name:t.group,count:0})
    projects.get(t.project).count++
   }
   optionsHTML=[...projects].map(([id,g])=>'<button data-project="'+esc(id)+'"><small>'+g.count+' 条'+(terms[0]?'匹配':'')+'对话</small><span>'+esc(g.name)+'</span>'+icon('right')+'</button>').join('')||empty
  }else{
   optionsHTML=matched.map(t=>'<div class="sourceEntry"><button data-source="'+esc(t.id)+'" aria-pressed="'+(r.thread===t.id)+'"><small>'+esc((t.archived?'已归档 · ':'')+gemLabel(t))+'</small><span>'+esc(t.module||t.title)+'</span>'+icon('right')+'</button>'+
    gemWebLink(t)+(!target&&imports[t.id]?'<button data-remove="'+esc(t.id)+'">移除</button>':'')+'</div>').join('')||empty
   if(olderCount&&!terms[0]){
    optionsHTML+='<button id="olderMac">'+(showOlder?'收起':'显示')+' Mac 目录中的 '+olderCount+' 条未连接记录</button>'
   }
  }
  if(list._rendered===optionsHTML)return
  const focused=list.contains(document.activeElement)?document.activeElement:null
  const offset=list.scrollTop
  list.innerHTML=optionsHTML
  list._rendered=optionsHTML
  if($('olderMac'))$('olderMac').onclick=()=>{showOlder=!showOlder;render()}
  if(focused){
   const next=focused.id==='olderMac'?$('olderMac'):Array.from(list.querySelectorAll('[data-source]')).find(b=>b.dataset.source===focused.dataset.source)
   next?.focus({preventScroll:true})
  }
  list.scrollTop=offset
 }
 function reset(){input.value='';render();input.focus();list.scrollTop=0;syncGem()}
 all('[data-origin]').forEach(b=>b.onclick=()=>{kind=b.dataset.origin;project=null;reset()})
 $('noSource').onclick=()=>selectSource(i,'',target)
 $('addChat').onclick=()=>importChat(i,kind,target)
 input.oninput=render
 list.onclick=e=>{
  const button=e.target.closest('button')
  if(!button||(!target&&running(i)))return
  const d=button.dataset
  if(d.project){
   project={id:d.project,name:button.querySelector('span').textContent};reset()
  }else if(d.remove){
   if(button.textContent==='移除'){button.textContent='确认移除';return}
   delete imports[d.remove];store('ade.savedChats',imports)
   records.forEach((r,j)=>{if(r.thread===d.remove){r.thread='';delete r.range;save(j)}})
   updateChoices();render()
  }else if(d.source)selectSource(i,d.source,target)
 }
 reset();getThreads().then(render)
}
async function readSourceText(t){
 return t.text?{items:[...(t.question?[{role:'user',text:t.question}]:[]),{role:t.id.startsWith('recent:')?'assistant':'quote',text:t.text}]}:await api('preview',{thread:t.id})
}
function quoteContent(t,q){
  const lines=q.items.map(m=>m.role==='quote'?m.text:(m.role==='user'?'用户':'助手')+'：'+m.text)
  const title=(t.origin||'Alma')+' · '+(t.origin==='Gemini'||t.origin==='Antigravity'?t.group+' / ':'')+sourceTitle(t)
  return {lines,title}
}
async function quoteDialog(i,payload=null,candidate=null){
 const r=records[i],t=candidate||sourceOf(i)
 const isGem=isGeminiChat(t?.id)
 const grok=payload?.model==='grok'
 const info=grok?'<p>将以下引用、角色要求、任务和材料整理为「'+esc(botName(r))+'」的本机草稿，下一步可以编辑。</p>':payload?'<p>将以下引用、任务和材料（'+payload.draft.length+' 字）通过 Alma 发给 <b>'+esc(modelName(payload.model))+'</b>。'+routeNote(payload.model)+'结果保存在「'+names[i]+'」，不会回写来源。</p><p class="inset taskExcerpt">'+esc(payload.instruction||'使用本轮材料')+'</p>':''
 confirmation(payload?'核对审阅内容':'预览对话上下文',info+(payload?memoryBox():'')+'<div class="stack" id="previewStack">正在读取选中的对话…</div>'+
 '<div class="actions end"><button id="unlink">取消引用</button><button data-close '+(payload?'':'class="primary"')+'>'+(payload?'返回编辑':'保留选择')+'</button>'+(payload?'<button id="confirmed" disabled class="primary">'+(grok?'预览草稿':'确认发送')+'</button>':'')+'</div>')
 $('unlink').onclick=()=>{r.thread='';delete r.range;save(i);updateChoices();confirmBox.close()}
 if(payload)mountMemory(payload,payload.memoryView)
 const holder=$('previewStack')
 const keepChoice=holder.nextElementSibling.querySelector('button[data-close]')
 if(candidate){
  keepChoice.disabled=true
  $('unlink').textContent='返回列表'
  $('unlink').onclick=()=>chooseSource(i,'gem')
 }
 if(isGem)holder.textContent=t.saved?'正在读取已同步的对话…':'正在从 Gemini 读取所选对话的可见文字…'
 try{
  if(!t)throw Error('本机会话不可用，请取消引用或重新选择。')
  const q=await readSourceText(t)
  if(!holder.isConnected||!confirmBox.open)return
  if(isGem&&q.source?.id===t.id){
   Object.assign(t,q.source)
   if(candidate){
    keepChoice.disabled=false
    keepChoice.onclick=()=>{
     if(running(i))return
     if(r.thread!==t.id)delete r.range
     r.thread=t.id
     r.range=Number($('range').value)
     save(i);updateChoices()
    }
   }
  }
  const {lines,title}=quoteContent(t,q)
  const savedAt=q.savedAt?new Date(q.savedAt*1000).toLocaleString('zh-CN'):''
  const budget=payload?Math.max(0,Math.min(54000,63300-payload.instruction.length-payload.draft.length)):54000
  holder.innerHTML='<b>'+esc(title)+'</b>'+(savedAt?'<small>本机副本 · '+esc(savedAt)+' 同步</small>':'')+'<div class="toolbar"><label>引用范围<select id="range" class="qtyBtn"><option value="0">'+(q.truncated?'可用片段':'全部可用文字')+' · '+lines.length+' 条</option>'+[6,12,24].filter(n=>n<lines.length).map(n=>'<option value="'+n+'">最近 '+n+' 条</option>').join('')+'</select></label><small id="counter"></small></div>'+
   '<textarea rows="9" id="quote" aria-label="对话引用内容" '+(payload?'':'readonly')+'></textarea><p class="note" id="quoteNote"></p>'
  const field=$('quote')
  const count=()=>{
   const size=field.value.trim().length
   $('counter').textContent=size+' / '+budget+' 字'
   $('counter').className=size>budget?'urgent':''
   $('quoteNote').textContent=!size?'暂无可引用的文字。请更换会话或取消引用。':size>budget?'超过本轮上限，请选择较短范围或在发送前删减。':
     (q.truncated?'仅显示最近片段。':'')+(payload?'可直接删改引用，原会话保持不变。':savedAt?'发送前还可以调整引用范围和文字。':'发送前会读取最新内容，可再次选择范围和删改。')
   if(payload)$('confirmed').disabled=!payload.memoryVersion||!size||size>budget
  }
  const populate=()=>{
   field.value=lines.slice(-Number($('range').value)).join('\n\n').replaceAll('〔ima 本次输入〕','【历史输入】').replaceAll('〔本次输入结束〕','【历史结束】')
   count()
  }
  if(r.thread===t.id&&r.range&&lines.length>r.range)$('range').value=String(r.range)
  $('range').onchange=()=>{if(!candidate){r.range=Number($('range').value);save(i)}populate()};field.oninput=count;populate()
  if(payload)$('confirmed').onclick=()=>{
   const context=field.value.trim()
   if(!payload.memoryVersion||!context||context.length>budget)return
   if(grok)return grokDraft(i,{...payload,context})
   confirmBox.close();submit(i,{...payload,context})
  }
 }catch(e){
  holder.textContent=e.message
  if(isGem&&holder.isConnected){
   holder.insertAdjacentHTML('beforeend','<div class="actions"><button id="checkGem">检查连接</button><button id="openGemOriginal">打开原对话</button><button id="retryPreview">重试</button></div>')
   $('checkGem').onclick=()=>gemHelp(i,t)
   $('openGemOriginal').onclick=()=>gemOpen(t.id)
   $('retryPreview').onclick=()=>quoteDialog(i,payload,candidate)
  }
 }
}
async function grokDraft(i,payload){
 const r=records[i]
 confirmation('准备 Grok Bot 草稿','<p id="buildingDraft">正在本机整理文字…</p>')
 const pending=$('buildingDraft')
 try{
  const {memoryView,...request}=payload
  const result=await api('grokDraft',request)
  if(!pending.isConnected||!confirmBox.open)return
  const bot=r.bot||''
  if(bot&&!bots.some(x=>x.id===bot))throw Error('请先重新选择可用的 Bot。')
  confirmation('Grok Bot · '+botName(r),'<p>请核对草稿。在 Grok Bot 空白输入框中填入后，由你确认发送。回复留在该 Bot 的会话中。</p><textarea id="botText" aria-label="草稿全文" rows="10"></textarea><p id="botNotice" class="note"></p><div class="actions end"><button data-close>返回</button><button id="copyBot">复制全文</button><button class="primary" id="fillBot">填入 Grok Bot</button></div>')
  const field=$('botText'),fill=$('fillBot')
  field.value=result.text
  function count(){
   const size=field.value.length
   fill.disabled=!field.value.trim()||size>1000
   $('botNotice').textContent=size>1000?'共 '+size+' 字。超过 1,000 字，请复制全文到选定的 Bot，或精简后填入。':size+' / 1,000 字 · 若已有草稿或未设置主 Bot，请复制全文手动粘贴。'
  }
  field.oninput=count;count()
  $('copyBot').onclick=async()=>{
   try{await navigator.clipboard.writeText(field.value);show('已复制全文')}
   catch{field.select();show('请按 ⌘ C 复制')}
  }
  fill.onclick=()=>{
   const link='grokbot://app/v1/prompt?'+(bot?'id='+encodeURIComponent(bot)+'&':'')+'text='+encodeURIComponent(field.value.replace(/[\r\n]+/g,' '))
   window.location.href=link
  }
 }catch(e){if(pending.isConnected)pending.textContent=e.message}
}
async function prepare(i,op){
 if(running(i))return
 const {model,instruction='',draft='',thread}=records[i]
 if(model!=='grok'&&!state.models.some(m=>m.id===model))return show('请先选择可用模型')
 if(!instruction.trim()&&!draft.trim())return show('请先填写任务或材料')
 if(op==='review'&&!draft.trim())return show('请添加待审文稿')
 if(i===4&&!instruction.trim())return show('请填写主任务')
 if(model==='grok'&&records[i].bot&&!bots.some(x=>x.id===records[i].bot))return chooseBot(i)
 const current=records[i],panel=dialogIndex
 try{
  await ensureMemory()
  const data={project:prefs.project,module:names[i],op,model,instruction,draft}
  const view=await api('memoryPreview',data)
  if(current!==records[i]||panel!==dialogIndex||model!==current.model||thread!==current.thread||running(i))return
  if(thread)return quoteDialog(i,{...data,memoryView:view})
  const grok=model==='grok'
  confirmation(actions[op]+' · '+names[i],'<p>'+(grok?'为 '+esc(botName(current))+' 准备本机草稿。':'通过 Alma 发给 <b>'+esc(modelName(model))+'</b>。'+routeNote(model))+'</p><p class="inset">本轮要求 '+instruction.length+' 字 · 材料 '+draft.length+' 字 · 无额外引用</p>'+memoryBox()+'<div class="actions end"><button data-close>返回编辑</button><button id="confirmed" class="primary">'+(grok?'预览草稿':'确认发送')+'</button></div>')
  mountMemory(data,view)
  $('confirmed').onclick=()=>{
   if(!data.memoryVersion)return
   if(grok)return grokDraft(i,data)
   confirmBox.close();submit(i,data)
  }
 }catch(e){show(e.message)}
}
function redraw(i){
 if(i===5)pmDesk.redraw()
 drawCrew()
 if(i===4)drawMain()
 updatePanel(i)
}
async function submit(i,data){
 if(running(i))return
 const r=records[i]
 local.add(i);r.error='';r.warning='';redraw(i)
 try{
  const {memoryView,...request}=data
  const job=await api('run',request)
  r.pending=job.id;jobs[names[i]]=job
  show(names[i]+'已提交')
 }catch(e){r.error=e.message;show(e.message)}
 finally{local.delete(i);save(i);redraw(i);poll()}
}
let polling=false
async function poll(incoming){
 if(polling)return
 polling=true
 try{
  const prev=jobs
  jobs=incoming||await api('jobs')
  for(let i=0;i<names.length;i++){
   const r=records[i],j=jobs[names[i]]
   if(!r.pending||local.has(i)){
    if(prev[names[i]]?.state!==j?.state)redraw(i)
    continue
   }
   if(j?.id!==r.pending){
    r.error='连接已重启或本轮已被替换。请在 Alma 核对记录。'
   }else if(j.state==='done'){
    const result=await api('job',{module:names[i],id:j.id})
    if(i===5&&j.task){
     if(!j.review&&j.mode!=='off')Object.assign(r,{op:j.op,answer:result.answer,lastQuestion:r.pmQuestion||'',lastModel:j.model,time:new Date(j.end*1000).toLocaleString('zh-CN')})
     r.error=''
     try{await pmDesk.completed(j,result)}catch(e){r.warning=e.message;show(e.message)}
     delete r.pmQuestion
    }else Object.assign(r,{op:j.op,answer:result.answer,lastQuestion:modelKind(j.model)==='gem'?r.instruction:'',lastModel:j.model,time:new Date(j.end*1000).toLocaleString('zh-CN'),error:'',accepted:i===5?r.accepted:false})
    if(result.warning){r.warning=result.warning;show(result.warning)}
    else show(names[i]+'已回复')
    memoryBoot().catch(e=>show(e.message))
   }else if(j.state==='failed'){r.error=j.error}
   else{if(prev[names[i]]?.state!==j.state)redraw(i);continue}
   delete r.pending;save(i);redraw(i)
   if(r.error)show(r.error)
  }
 }catch{if(alive){alive=false;quota()}}
 finally{polling=false;quota()}
}
let reviewing=false,visualResult=''
async function visual(){
 if(!agModels().some(m=>m.id===records[6].model)){workspace(6);show('截图审校需要先选择 Antigravity 支持的模型。');return}
 const data={module:'UI 设计',op:'visual',model:records[6].model,instruction:'审校界面截图（未保存图片）'}
 let view
 try{await ensureMemory();data.project=prefs.project;view=await api('memoryPreview',data)}catch(e){return show(e.message)}
 openPanel('视觉审校 · Antigravity','<p>发送本次截图和下方选定的记忆。图片限 4 MB 内的 PNG 或 JPEG，截图和回复不写入 Alma。</p>'+memoryBox()+'<div class="submeter">'+esc(modelName(records[6].model))+tags(6)+'</div><input id="picture" type="file" accept="image/png,image/jpeg"><img id="vPreview" alt="所选截图预览" hidden><div class="response" id="vAnswer">'+esc(visualResult)+'</div><div class="actions end"><button data-go="6">UI 设计 Agent</button><button class="primary" id="analyze" disabled>'+(reviewing?'审校中…':'发送截图审校')+'</button></div>',null,true)
 mountMemory(data,view)
 let img
 $('picture').onchange=e=>{
  const f=e.target.files[0]
  $('analyze').disabled=true;$('vPreview').hidden=true
  if(!f)return
  if(f.size>4194304||!['image/png','image/jpeg'].includes(f.type))return show('请选择 4 MB 内的 PNG 或 JPEG')
  const reader=new FileReader(),preview=$('vPreview')
  reader.onload=()=>{if(!preview.isConnected||$('picture').files[0]!==f)return;preview.src=reader.result;preview.hidden=false;img=reader.result.split(',')[1];$('analyze').disabled=reviewing}
  reader.readAsDataURL(f)
 }
 $('analyze').onclick=async()=>{
  if(reviewing||!img||!data.memoryVersion)return
  reviewing=true;$('analyze').disabled=true;$('analyze').textContent='审校中…'
  try{const out=await api('visual',{...data,image:img},'/assist');visualResult=out.answer
   if(out.warning)show(out.warning)
   if($('vAnswer')){
    const next=await api('memoryPreview',data)
    if($('vAnswer'))mountMemory(data,next)
   }
   memoryBoot().catch(e=>show(e.message))
  }
  catch(e){visualResult=e.message}
  finally{reviewing=false;if($('vAnswer')){$('vAnswer').textContent=visualResult;$('analyze').textContent='发送截图审校';$('analyze').disabled=$('vPreview').hidden}else show('视觉审校已返回，请打开查看')}
 }
}
$('visual').onclick=visual
async function openReviewLink(){
 const link=location.hash.match(/^#review\/(\d+)\/([a-f0-9-]{36})$/)
 if(!link)return
 const i=Number(link[1]),id='codex:'+link[2]
 if(!names[i])return
 await getThreads()
 if(location.hash!==link[0])return
 window.history.replaceState(null,'',location.pathname+location.search)
 const source=threads.find(t=>t.id===id)
 if(!source)return show('当前账号未找到该项目对话，请从「项目对话」中选择。')
 if(running(i))return show('该岗位正在工作，请等本轮结束后再打开。')
 const r=records[i]
 const pick=()=>{
  if(i===5)return selectSource(5,id)
  if(r.thread!==id)delete r.range
  r.thread=id;updateChoices();workspace(i)
 }
 if(r.thread&&r.thread!==id){
  confirmation('切换审阅来源','<p>将「'+names[i]+'」的引用来源切换为「'+esc(sourceTitle(source))+'」。当前草稿保留，尚未发送任何内容。</p><div class="actions end"><button data-close>取消</button><button id="pickReview" class="primary">选中并打开</button></div>')
  $('pickReview').onclick=()=>{confirmBox.close();pick()}
 }else pick()
}
// The signed-in browser can deliver verified visible turns to this loopback-only page.
// Nothing is placed on the clipboard automatically or submitted to a model.
function browserSyncPanel(){
 if(location.hash!=='#gemini-connection')return
 confirmation('同步内置浏览器中的 Gemini 对话','<p class="note">只接收已核对的对话标题、编号、提问和回答。新快照将替换上一份浏览器副本，保存在本机并加密，不改动 Gemini 原对话。</p><label>浏览器同步数据<textarea rows="3" id="webSyncData" spellcheck="false" autocomplete="off"></textarea></label><p id="syncReview" role="status">等待本机同步</p><div class="actions end"><button data-close>关闭</button><button id="saveBrowserChats" disabled class="primary">保存本机副本</button></div>')
 const field=$('webSyncData'),action=$('saveBrowserChats'),status=$('syncReview')
 let rows=[]
 field.oninput=()=>{
  action.disabled=true
  try{
   rows=JSON.parse(field.value)
   const count=rows.reduce((n,row)=>n+row.items.length,0)
   status.textContent=rows.length+' 条对话，共 '+count+' 条消息'
   action.disabled=!count
  }catch{status.textContent='请检查同步数据格式'}
 }
 action.onclick=async()=>{
  action.disabled=true
  try{
   const done=await api('geminiBrowserSync',{rows})
   field.value='';rows=[];field.closest('label').hidden=true;action.hidden=true
   status.textContent='已加密保存 '+done.count+' 条对话、'+done.messages+' 条消息'
   await geminiList()
  }catch(e){status.textContent=e.message;action.disabled=false}
 }
}
$('memoryHome').onclick=$('memoryQuick').onclick=()=>memoryCenter()
$('reviewQuick').onclick=visual
$('openRoster').onclick=()=>{
 openPanel('团队岗位','<div class="rosterList">'+teamIndices.map(i=>
  '<button data-member="'+i+'">'+portrait(i)+'<b>'+names[i]+'</b><small>'+esc(choiceLabel(i,true).name)+'</small>'+icon('right')+'</button>').join('')+'</div>',null,true)
 all('[data-member]').forEach(button=>button.onclick=()=>{
   const i=Number(button.dataset.member)
   if(i===5)modal.close()
   workspace(i)
 })
}
$('openCatalog').onclick=()=>{
 const sections=['agy','codex'].map(provider=>{
   const items=state.models.filter(m=>m.provider===provider)
   return items.length?'<section class="catalogGroup"><h3>'+icon(provider)+(provider==='agy'?'Antigravity':'Codex')+' · '+items.length+'</h3>'+
    items.map(m=>'<div>'+esc(m.name)+'</div>').join('')+'</section>':''
 }).join('')
 openPanel('模型与推理档位','<p class="note">这里列出可直接调用的模型与档位。可在各岗位的「回答模型」中切换。</p>'+
  (sections||'<p>正在读取模型列表，请稍后再试。</p>'),null,true)
}
drawCrew();drawMain();getThreads();watch()
memoryBoot().catch(e=>{
 if(e instanceof TypeError)setTimeout(()=>ensureMemory().catch(err=>show(err.message)),800)
 else show(e.message)
})
window.addEventListener('hashchange',browserSyncPanel)
browserSyncPanel()
window.addEventListener('hashchange',openReviewLink)
openReviewLink()
function openProductManager(){
 if(location.hash!=='#pm')return
 history.replaceState(null,'',location.pathname+location.search)
 pmDesk.open().catch(e=>show(e.message))
}
window.addEventListener('hashchange',openProductManager)
openProductManager()
setInterval(getThreads,90000)
setInterval(()=>{if(!document.hidden)quota()},1000)
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden){
  getThreads();quota()
  if(!watcher)watch()
 }
})
