'use strict'
// Shadow DOM keeps the PM 1.1 typography and layout out of the rest of the team.
const pmDesk=(()=>{
const host=document.getElementById('pmHost'),root=host.attachShadow({mode:'open'})
root.innerHTML='<link rel="stylesheet" href="/pm.css"><div class="desk"><div id="root"></div><dialog id="dialog" aria-labelledby="dTitle"></dialog><div id="toast" role="status" hidden></div></div>'
const $=id=>root.getElementById(id),desk=root.querySelector('.desk')
const glyph={
back:"m10 6-6 6 6 6M4 12h16",launch:"M13 4h7v7M20 4l-9 9M9 5H4v15h15v-5",
trend:'M2 21v-6l4-3v9zm7 0v-8l4 2v6zm7 0V11l4-4v14ZM2 12l6-5 5 4 6-7-2-1 5-1-1 5-1-2-7 8-5-4-6 5Z',
leaf:'M4 21Q7 12 15 9m-8 8C5 6 13 6 21 3c-1 10-4 16-14 14Zm-1-5Q0 10 2 4q6 1 6 4',
folder:'M2 7V5a1 1 0 0 1 1-1h6l2.5 3H21a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7ZM2 10h20',
down:'m6 9 6 6 6-6',next:'m9 6 6 6-6 6',add:'M12 5v14M5 12h14', close:'m6 6 12 12M6 18 18 6',
chat:'M5 3h14q2 0 2 2v11q0 2-2 2H9l-6 4V5q0-2 2-2ZM7.5 8.5h9M7.5 12.5H14',
book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
brain:'M12 5c-1-4-7-3-7 2-4 0-4 6-2 7-2 3 1 6 4 6 1 3 5 2 5-1V5Zm0 0c1-4 7-3 7 2 4 0 4 6 2 7 2 3-1 6-4 6-1 3-5 2-5-1M5 7q0 3 2 3m12-3q0 3-2 3M8 14q-3 0-3 4m11-4q3 0 3 4',
stack:'m2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',log:'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5M12 7v5l3 2',
mark:'M5 4q0-1 1-1h12q1 0 1 1v18l-7-4-7 4Z',check:'m4 12 5 5L20 6',file:'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 4h4',
edit:'M13 5H5Q3 5 3 7v12q0 2 2 2h12q2 0 2-2v-7M18 2l4 4-10 10-5 1 1-5L18 2Zm-3 3 4 4',
copy:'M9 9h12v13H9zM5 16H3V2h12v3',send:'M12 20V4m-7 7 7-7 7 7',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.5',
swap:'M3 7h17l-4-4M21 17H4l4 4',star:'M12 2Q13 11 22 12 13 13 12 22 11 13 2 12 11 11 12 2Z',
eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
role:'M5 7h14a2 2 0 0 1 2 2v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9q0-2 2-2Zm4 0V4h6v3M3 12q8 4 18 0m-9 0v3',
flag:'M5 21V4c5-4 9 4 15 0v11c-6 4-10-4-15 0',target:'M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5m0 5 8-8m-3-1v4h5',
clip:'m21 11-9 9a6 6 0 0 1-9-8l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l9-9',
menu:'M3 6h18M3 12h18M3 18h18',fold:'M3 4h18v16H3ZM9 4v16m7-11-3 3 3 3',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
branch:'M6 3v13m2 3a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-2-2c1-9 12-1 12-11m2-2a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 6 6',play:'M7 4v16l13-8Z',spark:'M3 18Q8 18 8 23 8 18 13 18 8 18 8 13 8 18 3 18Zm3-9c6 0 8-2 8-8 0 6 2 8 8 8-6 0-8 2-8 8 0-6-2-8-8-8Z'};
const I=(k,s=18)=>k?`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="${glyph[k]}"/></svg>`:'';
const B=(action,label,icon='',cl='',title='')=>`<button type="button" class="${cl}" data-do="${action}" ${title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':''}>${I(icon)}${label}‌</button>`.replace('‌','');
const pmPortrait=cl=>`<span class="pmPortrait ${cl||''}" aria-hidden="true">${I('role')}</span>`;

const $dialog=$('dialog');
function close(){if($dialog.open)$dialog.close()}
function modal(title,body,foot='',size='',sup=''){
 if($('toast')){$('toast').hidden=true;desk.append($('toast'))} $dialog.className=size;$dialog.innerHTML=`<div class="dhead"><div>${sup?'<small>'+sup+'</small>':''}<h2 id="dTitle">${title}</h2></div>${B('close','','close','icon','关闭')}</div><div class="dbody">${body}</div>${foot?'<div class="dfoot">'+foot+'</div>':''}`;
 if(!$dialog.open)$dialog.showModal();$dialog.querySelector('.dbody').scrollTop=0
}
let timer;
function note(text){let z=$('toast');($dialog.open?$dialog:desk).append(z);z.hidden=false;z.textContent=text;clearTimeout(timer);timer=setTimeout(()=>z.hidden=true,2800)}
const act=(a,l)=>B(a,l,'','primary'), outline=(a,l)=>B(a,l,'','outline');
const cancel=()=>B('close','取消','','plain');
const tag=(s,n=0)=>`<span class="tag tone${n}">${esc(s)}</span>`;
const label=(name,n='')=>`<div class="label">${name}<small>${n}</small></div>`;

const scopes=['role','project','task','global'],groups=['岗位规则','项目决策','任务记忆','全局偏好']
const hints=['本岗位跨项目沿用。','仅本项目的所有岗位共享。','仅用于当前任务。','所有项目和所有岗位共享。']
const origins={excerpt:'从回复摘录',user:'主动设定',correction:'对话纠正',example:'示范答案',center:'记忆中心'}
const byId=id=>data.rules.find(r=>r.id===id)
const title=r=>groups[scopes.indexOf(r.scope)]
const config=()=>records[5]
const current=()=>({module:names[5],project:prefs.project,task:taskId})
const cacheKey=(id=taskId)=>'ade.pm.'+prefs.project+'.'+id
const readDraft=()=>load(cacheKey())
const saveDraft=()=>store(cacheKey(),localDraft)
let data,taskId,localDraft,view,mode='continue',page='chat',omit=[],pin,tab=0,query='',filter='all',choice,
    loading=0,refreshNo=0,sendPreview,typing,clickBusy=false,transient=null
const visible=()=>!host.hidden
const active=()=>visible()&&!!data
function payload(){
 return {...current(),op:'talk',model:config().model,instruction:localDraft.instruction||'',
  draft:localDraft.material||'',context:localDraft.quote||'',omit,memoryMode:mode}
}
function cacheDelivery(){
 const r=config()
 if(data.delivery){
  r.accepted=true;r.pmAccepted=data.delivery.turn
 }else if(r.pmAccepted){r.accepted=false;delete r.pmAccepted}
 save(5);drawCrew()
}
async function open(options={}){
 await ensureMemory()
 if(document.querySelector('#modal').open)document.querySelector('#modal').close()
 document.body.classList.remove('reveal')
 document.body.classList.add('pmOpen')
 host.hidden=false
 page=options.page||'chat';filter='all';query='';tab=0
 try{
  const r=config()
  await loadTask(options.task||r.pmTask||'main',null,options.assignment)
  if(options.choice)await handoff(options.choice)
 }catch(e){back();show(e.message)}
}
function back(){
 close();clearTimeout(typing);loading++;refreshNo++
 host.hidden=true;data=null
 $('root').replaceChildren()
 document.body.classList.remove('pmOpen')
 drawCrew();updateChoices()
}
async function loadTask(id,state=null,assigned=''){
 const ticket=++loading
 clearTimeout(typing);refreshNo++
 const result=state||await api('pmState',{...current(),task:id})
 if(!visible()||ticket!==loading)return
 data=result;taskId=id
 const r=config()
 r.pmTask=id
 localDraft=readDraft()
 if(id==='main'&&!r.pmMigrated){
  localDraft.instruction=localDraft.instruction||r.instruction||''
  localDraft.material=localDraft.material||r.draft||''
  r.pmMigrated=true;saveDraft()
 }
 if(assigned){
  localDraft.instruction=[localDraft.instruction,assigned].filter(Boolean).join('\n\n')
  saveDraft()
 }
 cacheDelivery()
 omit=[];mode='continue';transient=null
 await refresh()
 if(ticket!==loading||!visible())return
 close();render()
}
async function change(action,params={}){
 const next=await api('pmChange',{...current(),action,version:data.version,...params})
 if(next.conflict)return next
 if(next.task.id!==taskId){
  page='chat';await loadTask(next.task.id,next)
 }else{
  data=next;cacheDelivery();await refresh()
 }
 return next
}
async function refresh(){
 const ticket=++refreshNo
 const next=await api('pmPreview',payload())
 if(ticket!==refreshNo||!visible())return false
 view=next
 if($('rail'))$('rail').outerHTML=rail()
 if($('pmCount'))$('pmCount').textContent=turnSize()
 return true
}
function turnSize(){
 return config().model==='grok'?'仅准备草稿':mode==='off'?'仅本轮':view.manifest.chars+' 字'
}
async function completed(job,result){
 if(job.project!==prefs.project)return
 const previous=load(cacheKey(job.task))
 if(previous.instruction===config().pmQuestion)previous.instruction=''
 previous.quote='';previous.source=''
 store(cacheKey(job.task),previous)
 config().thread='';save(5)
 if(!active()||job.task!==taskId)return
 const next=await api('pmState',current())
 if(!active()||next.task.id!==taskId||job.project!==prefs.project)return
 data=next
 if(job.mode==='off'||result.warning)transient={question:config().pmQuestion,answer:result.answer,model:job.model}
 localDraft=previous;mode='continue';omit=[]
 await refresh();render()
 if(result.warning)note(result.warning)
}
function redraw(){
 if(!active()||page!=='chat')return
 const busy=running(5)
 if($('draft'))$('draft').disabled=busy
 if($('workStatus'))$('workStatus').textContent=busy?'正在等待 '+modelName(config().model)+' 回复…':config().error||''
 const b=root.querySelector('[data-do="send"]')
 if(b)b.disabled=busy
}
function render(){
 if(!active())return
 desk.classList.remove('open')
 const t=data.task,r=config(),count=data.rules.filter(x=>!x.deleted).length
 $('root').innerHTML=`<div id="shade" data-do="shade"></div><aside>
 <div class="brand"><strong>ADE Pro</strong>${B('fold','','fold','icon','收起侧栏')}</div>
 ${B('project','<span>'+esc(prefs.title)+'</span>'+I('down',15),'folder','choose',prefs.title)}
 <div class="sideLabel">工作空间</div><nav>
 ${[['chat','工作对话','chat'],['train','培养中心','book'],['memory','记忆管理','brain']].map(([k,l,i])=>B('page:'+k,l+(k==='memory'?'<em>'+count+'</em>':''),i,k===page?'nav active':'nav')).join('')}</nav>
 <div class="sideLabel">最近任务${B('new','','add','icon','新建任务')}</div>
 <div class="tasks">${data.tasks.slice().reverse().map(x=>B('task:'+x.id,'<span>'+esc(x.title)+'</span>',x.parent?'branch':'',x.id===taskId?'task on':'task',x.title)).join('')}</div>
 ${B('new','新建任务','add','addtask')}
 <div class="endcap"><div class="prototype">${B('alma','在 Alma 查看','launch','')}<span>产品经理 1.1 · 本机加密记忆</span></div></div></aside>
 <main><header><div class="hero">${B('menu','','menu','icon menu','打开侧栏')}
 ${pmPortrait('profile')}<div class="identity"><h1>产品经理 Agent</h1>
 ${B('switch','<span>'+esc(modelName(r.model))+'</span>'+I('down',15),'star','picker','切换模型')}</div>
 <div class="controls">${data.delivery?B('delivery','<span>已验收版本</span>','check','cream','查看已验收版本'):''}
 ${B('back','<span>团队总览</span>','back','cream','返回团队总览')}</div></div></header>
 <div class="wrap ${page}">${page==='chat'?chat():page==='train'?train():memManage()}</div></main>`
 if(page==='memory')list()
 if($('thread'))$('thread').scrollTop=$('thread').scrollHeight
 redraw()
}
function reply(r,i){
 const saved=!!r.id
 const id=saved?i:'temp'
 return `<section class="turn"><div class="mine"><p>${esc(r.question)}</p><span>我</span></div>
 <div class="answer">${pmPortrait()}<div><div class="meta"><b>产品经理</b><small>${esc(modelName(r.model))}${saved?'':' · 仅本轮'}</small>
 ${r.manifest?B('packet:'+id,'本轮依据','stack','sub'):''}${saved&&data.delivery?.turn===r.id?tag('已验收'):''}</div>
 <div class="prose">${esc(r.answer).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>')}</div><div class="feedback">
 ${saved?B('correct:'+i,'纠正并训练','edit','teach')+B('keep:'+i,'记住这条','mark','sub'):''}
 ${saved&&!data.task.parent&&data.delivery?.turn!==r.id?B('accept:'+i,'验收此版','check','sub'):''}
 ${B('copy:'+id,'','copy','icon','复制回复')+B('export:'+id,'','file','icon','导出 Markdown')}
 ${saved?B('forget:'+i,'','trash','icon','忘记这轮'):''}</div></div></div></section>`
}
function chat(){
 const t=data.task,r=config(),bot=r.model==='grok',log=[...data.log,...(transient?[transient]:[])]
 return `<article class="paper threadbox">
 <div class="bar"><h2>${esc(t.title)}</h2>${B('rename','','edit','icon','修改任务名')}
 ${t.parent?B('task:'+t.parent,'回原任务','branch','sub'):''}
 ${B('context','上下文','stack','mobileContext sub')}
 ${B('materials','<span>'+(t.original?'需求原文':'参考材料')+'</span>','file','sub docbtn','查看参考材料')}</div>
 <div id="thread">${t.parent?'<div class="branch">'+I('branch',15)+'独立复核 · 未带入原对话和旧草稿</div>':''}
 ${log.map(reply).join('')||'<div class="empty">'+pmPortrait('profile')+'<h3>从一份需求开始</h3><p>补充需求原文，或直接告诉产品经理要解决的问题。</p>'+B('materials','添加需求原文','file','outline')+'</div>'}</div>
 <div class="composeWrap">
 <p role="status" id="workStatus"></p>
 <div class="composer"><textarea rows="2" aria-label="给产品经理的任务" maxlength="32000" id="draft" placeholder="向产品经理提问，或说说你希望它怎么改…">${esc(localDraft.instruction)}</textarea>
 <div class="row">${t.parent?'':B('source',localDraft.quote?'已引用对话':'引用对话','clip','sub')}
 ${bot?B('bot',esc(botName(r)),'chat','sub'):B('review','产品审阅','eye','sub')}
 <span class="spacer"></span><small id="pmCount">${turnSize()}</small>
 ${B('send','','send','send',bot?'准备草稿':'发送任务')}</div></div>
 </div></article>${rail()}`
}
function rail(){
 const use=view.items.filter(x=>!omit.includes(x.id))
 return `<section class="paper rail" id="rail"><div class="bar"><h2>${I('stack',20)}本轮上下文</h2>${B('context','预览','eye','sub')}</div>
 <div class="railbody">
 ${groups.map((g,i)=>{
 const rows=use.filter(x=>x.kind===scopes[i])
 return `<button class="group" data-do="context"><div class="grouphead"><span class="gicon tone${i%3}">${I(['role','flag','target','leaf'][i],17)}</span><b>${g}</b><small>${rows.length} 条</small>${I('next',15)}</div><div class="examples">${rows.length?rows.slice(0,2).map(r=>'<p>'+esc(r.text.slice(0,100))+'</p>').join(''):'<small>本轮暂无</small>'}</div></button>`
 }).join('')}
 <div class="evidence">${B('materials','<span>参考材料</span><small>'+use.filter(x=>['original','draft','quote'].includes(x.kind)).length+' 项</small>'+I('next',15),'file','linebtn')}
 ${B('context','<span>近期问答</span><small>'+use.filter(x=>x.kind==='history').length+' 轮</small>'+I('next',15),'log','linebtn')}</div></div>
 <footer>${B('switch','切换模型与交接','swap','wide outline')}</footer></section>`
}


function train(){
 const recent=data.log.at(-1)
 return `<article class="paper trainbox scroll"><div class="bar"><h2>培养中心</h2>${B('page:memory','管理记忆','brain','sub')}</div>
 <div class="inner"><h3>你希望产品经理学会什么？</h3>
 <p class="muted">先核对规则和适用范围，保存后可以换模型试跑。</p>
 <div class="tabs">${['纠正回答','设定规则','示范好答案'].map((x,i)=>B('teach:'+i,x,'',tab===i?'sel':'')).join('')}</div>
 ${tab===0?(recent?`<div class="ref"><div class="meta">${pmPortrait()}<b>最近的回复</b><small>${esc(modelName(recent.model))}</small></div><p>${esc(recent.answer)}</p></div>${B('correct:'+(data.log.length-1),'纠正并训练','edit','primary')}`:'<p>当前任务还没有回复。</p>'+outline('page:chat','开始对话')):
 `<label>${tab===1?'工作规则':'示范答案'}<textarea id="training" rows="6" placeholder="${tab===1?'例如，每条产品建议都要给出验收步骤。':'粘贴你认可的示范内容。'}"></textarea></label>
 <div class="row">${act('manual','预览并选范围')}</div>`}
 </div></article><section class="paper scroll"><div class="bar"><h2>${I('log')}培养记录</h2></div>
 <div class="inner loglist">${data.rules.filter(m=>!m.deleted).map(m=>`<button data-do="detail:${m.id}"><small>${origins[m.source]} · ${title(m)}${m.active?'':' · 已停用'}</small><p>${esc(m.text)}</p></button>`).join('')||'保存后，可以在这里查看和修改。'}</div></section>`
}
function memManage(){
 return `<article class="paper memview"><div class="bar"><h2>记忆管理</h2>${act('create','新增记忆')}</div>
 <div class="tools"><div class="tabs">${['all',...scopes,'trash'].map((k,i)=>B('filter:'+k,['全部',...groups,'回收站'][i],'',k===filter?'sel':'')).join('')}</div>
 <label class="search">${I('search',16)}<input id="query" aria-label="搜索记忆" placeholder="搜索记忆" value="${esc(query)}"></label></div>
 <div class="location">${I('folder',16)}${esc(prefs.title)} ／ ${esc(data.task.title)}<span class="spacer"></span>${B('clear','清空本任务问答','trash','sub')}</div><div id="list" class="scroll"></div></article>`
}
function list(){
 const match=data.rules.filter(m=>(filter==='trash'?m.deleted:(!m.deleted&&(filter==='all'||m.scope===filter)))&&
  (m.text+origins[m.source]).toLowerCase().includes(query.trim().toLowerCase()))
 $('list').innerHTML=match.map(m=>`<div class="memoryrow ${!m.active?'paused':''}"><button class="mtext" data-do="detail:${m.id}"><div class="meta">${tag(title(m),scopes.indexOf(m.scope)%3)}<small>${origins[m.source]} · v${m.rev}</small></div><p>${esc(m.text)}</p></button>
 <div class="row">${m.deleted?outline('restore:'+m.id,'恢复'):`<button class="toggle ${m.active?'yes':''}" data-do="toggle:${m.id}" role="switch" aria-checked="${m.active}"><i></i>${m.active?'生效中':'已停用'}</button>${B('edit:'+m.id,'','edit','icon','编辑记忆')+B('trash:'+m.id,'','trash','icon','移入回收站')}`}</div></div>`).join('')||'<div class="empty">这里还没有符合条件的记忆。</div>'
}
function detail(id){
 const r=byId(id),origin=data.log.find(row=>row.id===r.origin)
 modal('记忆详情',`<div class="meta">${tag(title(r))}<small>${origins[r.source]} · v${r.rev} · ${r.deleted?'已删除':r.active?'生效中':'已停用'}</small></div>
 <p>${esc(r.text)}</p>${origin?'<details><summary>查看来源回复</summary><p>'+esc(origin.answer)+'</p></details>':''}
 ${r.versions.map(v=>`<div class="version"><p>v${v.rev} · ${origins[v.source]}<br>${esc(v.text)}</p>${B('revert:'+id+':'+v.rev,'恢复此版','log','sub')}</div>`).join('')}`,
 r.deleted?act('restore:'+id,'恢复记忆'):B('trash:'+id,'移入回收站','trash','danger')+'<span class="spacer"></span>'+outline('toggle:'+id,r.active?'停用':'启用')+act('edit:'+id,'编辑记忆'))
}
function editor(){
 const i=scopes.indexOf(pin.scope),correct=pin.source==='correction'&&!pin.id
 const before=data.log.find(r=>r.id===pin.turn)
 modal(correct?'确认要学会的规则':pin.id?'编辑记忆':'保存为记忆',
 `<label>记忆内容<textarea id="rule" rows="4" placeholder="输入工作规则或已确认的决定">${esc(pin.text)}</textarea></label>
 ${label('适用范围')}<div class="scopes">${[2,1,0,3].filter(n=>!pin.id||n===i).map(n=>B('scope:'+n,['产品经理','当前项目','仅当前任务','全局'][n],['role','flag','target','leaf'][n],i===n?'sel':'')).join('')}</div>
 <p class="muted">${hints[i]}${i!==2?'请确认这条内容可以共享。':''}</p>
 ${before?'<details><summary>来源回复 · '+esc(modelName(before.model))+'</summary><blockquote>'+esc(before.answer)+'</blockquote></details>':''}
 <small>${correct&&mode==='continue'?'试跑使用原问题和新规则，排除被纠正的这一轮问答。确认发送后才调用所选模型。':'保存规则本身不调用模型。'}</small>`,
 cancel()+outline('saveRule','确认保存')+(correct&&mode==='continue'?act('trial','保存并试跑'):''))
}
async function ruleChange(action,params,trial=false){
 const res=await change(action,params)
 if(res.conflict){
  const m=res.conflict
  pin.retry={action,params,trial,conflict:m}
  return modal('检查可能冲突的规则',`<p>已有规则 · ${title(m)}</p><blockquote>${esc(m.text)}</blockquote><p>待生效</p><blockquote>${esc(params.text||byId(params.id)?.text)}</blockquote><p class="muted">同时保留可能造成矛盾。请核对后决定。</p>`,
   cancel()+outline('allow','同时保留')+(action==='rule'&&!params.id&&m.scope===params.scope?act('replace','替换旧规则'):''))
 }
 const question=data.log.find(r=>r.id===params.turn)?.question
 if(pin?.typed&&localDraft.instruction){localDraft.instruction='';saveDraft()}
 close();render()
 if(trial&&question)return confirmSend(question,params.turn)
 note('已更新记忆')
}
function checks(items,ignored){
 return `<div class="row chooseHeading"><b>将带入的内容</b><small id="amount"></small></div><div class="checks">${items.map(o=>`<div class="checkitem"><label><input type="checkbox" data-pick="${o.id}" ${ignored.includes(o.id)?'':'checked'}><span><b>${esc(o.name)}</b><span class="summary">${esc(o.text)}</span></span></label>${B('expand','','down','icon','展开内容')}</div>`).join('')||'<small>不带入额外材料。</small>'}</div>`
}
function picked(){
 return Array.from(root.querySelectorAll('[data-pick]:not(:checked)'),el=>el.dataset.pick)
}
function count(){
 const nodes=Array.from(root.querySelectorAll('[data-pick]:checked'))
 $('amount').textContent='已选 '+nodes.length+' 项 · '+nodes.reduce((a,n)=>a+n.nextElementSibling.querySelector('.summary').textContent.length,0)+' 字'
}
async function context(){
 if(!await refresh())return
 modal('本轮上下文预览',`<p class="muted">仅调整下一次发送。记忆管理中的规则保持不变。</p>${checks(view.items,omit)}
 ${label('本轮要求')}<p>${esc(localDraft.instruction||'尚未填写')}</p>`,
 outline('off',mode==='off'?'恢复记忆':'仅本轮')+act('saveContext','保留选择'),'large')
 count()
}
async function handoff(selected){
 if(!active())return open({choice:selected})
 if(!await refresh())return
 choice={...selected,branch:false,skip:omit.slice(),blind:[]}
 transfer()
}
function transfer(){
 const blind=choice.branch
 const items=blind?view.items.filter(x=>!['history','quote','draft'].includes(x.kind)&&
  !['excerpt','example'].includes(byId(x.id)?.source)):view.items
 modal('交接上下文',`<div class="transfer"><span>${esc(modelName(config().model))}</span>${I('swap')}<b>${esc(modelName(choice.model))}</b></div>
 <div class="modes">${[['接着做','保留本任务的对话和编辑内容。','log'],['独立复核','开新分支，排除旧结论与草稿。','branch']].map(([n,d,i],index)=>data.task.parent&&index?'':B('mode:'+index,'<section><b>'+n+'</b><small>'+d+'</small></section>',i,Number(blind)===index?'sel':'')).join('')}</div>
 ${blind?'<div class="alert">仅带原文和勾选的规则。请核对原文本身是否含旧结论。</div>':''}
 ${checks(items,blind?choice.blind:choice.skip)}
 <p class="muted">${blind?'原任务保留不变。':'取消勾选只影响下一轮。'}切换不会发起模型请求。</p>`,cancel()+act('applyModel',blind?'切换并独立复核':'确认切换'),'large',esc(prefs.title))
 count()
}
async function applyChoice(){
 const selected=choice,exclude=picked()
 if(selected.branch){
  const next=await change('branch',{omit:exclude})
  if(!next.task.parent)throw Error('复核分支创建失败')
 }
 omit=exclude
 Object.assign(config(),{model:selected.model,product:selected.product})
 save(5);updateChoices();quota()
 await refresh();close();page='chat';render()
 if(selected.model==='grok')chooseBot(5)
}


function materials(){
 const blind=data.task.parent
 modal('任务材料',`<label>需求原文<textarea id="original" rows="5" maxlength="50000" placeholder="放入已确认的原始需求，独立复核会继承本栏内容。" ${blind?'readonly':''}>${esc(data.task.original)}</textarea></label>
 ${blind?'<p class="muted">本分支只读原文快照。要替换原文，请回原任务修改后重新复核。</p>':
 `<div class="row"><input type="file" id="file" accept=".txt,.md,.markdown" hidden>${outline('import','导入 TXT 或 Markdown')}</div>
 <label>参考材料与旧草稿<textarea id="material" rows="3" maxlength="54000" placeholder="仅保留在当前任务，独立复核不会使用。">${esc(localDraft.material)}</textarea></label>
 <label>引用的对话 ${esc(localDraft.source||'')}<textarea id="quoteText" rows="3" maxlength="54000" placeholder="可编辑或清空，只用于一次发送。">${esc(localDraft.quote)}</textarea></label>
 <p class="muted">原文在本机加密保存。草稿和待发送的引用留在本浏览器，只会随当前任务提交。</p>`}`,
 blind?act('close','关闭'):cancel()+act('saveMaterials','保留材料'),'large')
}
async function source(ref){
 const t=[...threads,...gemini.threads,...localChats()].find(x=>x.id===ref)
 if(!t)throw Error('未找到来源，请重新选择')
 if(data.task.parent)throw Error('独立复核不引用其他对话')
 const before=taskId
 const q=t.text?{items:[...(t.question?[{role:'user',text:t.question}]:[]),{role:'assistant',text:t.text}]}:await api('preview',{thread:t.id})
 if(!active()||taskId!==before)return
 const title=sourceTitle(t)
 const content=q.items.map(x=>(x.role==='user'?'用户':'助手')+'：'+x.text).join('\n\n')
   .replaceAll('〔ima 本次输入〕','【历史输入】').replaceAll('〔本次输入结束〕','【历史结束】')
 confirmBox.close()
 modal('预览引用 · '+esc(title),`<p class="muted">${q.truncated?'当前为对话节选。':''}可在本机删改，发送后不回写原对话。最多 54,000 字。</p>
 <textarea id="quoteRef" aria-label="引用正文" rows="12">${esc(content)}</textarea>`,cancel()+act('attach','仅本轮引用'),'large')
 $('quoteRef').dataset.title=title
}
function packet(row){
 const m=row.manifest
 modal('本轮依据',`<p>${esc(modelName(row.model))} · ${m.chars} 字 · ${m.review?'独立复核':'工作对话'}</p>
 <small>以下为实际提交的资料清单、版本与内容摘要编号。未选内容共 ${m.excluded.length} 项。</small>
 ${m.items.map(x=>`<div class="version"><b>${esc(x.name)}</b><small>v${x.rev} · ${x.size} 字 · ${x.hash.slice(0,10)}</small></div>`).join('')||'<p>仅发送本轮任务。</p>'}`,act('close','关闭'))
}
async function confirmSend(question,correctedTurn){
 if(running(5))return note('产品经理正在工作，请稍候')
 const request=payload()
 if(question){
  request.instruction=question
  request.omit=[...new Set([...request.omit,correctedTurn])]
 }
 if(!request.instruction.trim())return note('请先填写任务')
 if(request.model!=='grok'&&!state.models.some(m=>m.id===request.model))return note('请重新选择可用模型')
 if(!question&&!data.task.parent&&mode==='continue'&&request.model!=='grok'){
  const match=request.instruction.trim().match(/^(请记住|记住|岗位记忆|项目记忆|全局记忆|任务记忆)[：:，, \t]+([^\r\n]+)$/)
  if(match){
   pin={scope:({'项目记忆':'project','岗位记忆':'role','全局记忆':'global'})[match[1]]||'task',text:match[2],source:'user',typed:true}
   return editor()
  }
 }
 const result=await api('pmPreview',request)
 if(!active()||request.task!==taskId)return
 sendPreview={...request,pmVersion:result.version}
 const grok=request.model==='grok'
 modal(grok?'预览 Grok Bot 草稿':question?'确认试跑':'确认发送',
 `<div class="transfer"><b>${esc(modelName(request.model))}</b><span>${result.manifest.chars} 字</span></div>
 <p class="muted">${grok?'仅生成本机草稿。':routeNote(request.model)+' 任务和材料经 Alma 提交。'}${data.task.parent?'复核分支不带原任务的问答。':''}</p>
 <details class="packet"><summary>展开完整输入 · ${result.manifest.items.length} 项依据</summary><p>${esc(result.text+result.message)}</p></details>
 ${label('本轮要求')}<p>${esc(request.instruction)}</p>`,
 cancel()+(question?'':outline('context','调整上下文'))+act('confirmSend',grok?'生成草稿':'确认发送'),'large')
}
async function submitTurn(){
 if(running(5)||!sendPreview)return
 const input=sendPreview
 sendPreview=null;close()
 if(input.model==='grok')return grokDraft(5,input)
 config().pmQuestion=input.instruction
 await submit(5,input)
 redraw()
}
function nextPage(name){
 page=name;tab=0;query='';filter='all';close();render()
}
function switchProject(){
 modal('切换项目',memoryIndex.projects.map(p=>`<button data-do="selectProject:${esc(p.id)}" class="viewitem">${I('folder')}<b>${esc(p.title)}</b>${p.id===prefs.project?I('check'):''}</button>`).join(''),
 cancel()+act('newProject','新建项目'))
}
async function setProject(id){
 if(names.some((_,i)=>running(i))||reviewing)return note('请等待当前任务完成')
 const index=id?await api('memoryBoot',{project:id}):await api('memoryProject',{project:prefs.project,title:$('projectTitle').value.trim(),create:true})
 close();back();activateProject(index);await open()
}
function saveFile(r){
 const file=new Blob(['# '+data.task.title+'\n\n'+r.question+'\n\n'+r.answer],{type:'text/markdown;charset=utf-8'})
 const link=document.createElement('a')
 link.href=URL.createObjectURL(file);link.download=data.task.title+'.md';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
async function action(button){
 const [key,id,rev]=button.dataset.do.split(':')
 const row=id==='temp'?transient:data.log[+id]
 if(key==='close')return close()
 if(key==='back')return back()
 if(key==='shade')return desk.classList.remove('open')
 if(key==='menu')return desk.classList.add('open')
 if(key==='fold')return matchMedia('(max-width:870px)').matches?desk.classList.remove('open'):desk.classList.toggle('fold')
 if(key==='page')return nextPage(id)
 if(key==='project')return switchProject()
 if(key==='newProject')return modal('新建项目','<label>项目名称<input id="projectTitle" maxlength="90"></label>',cancel()+act('createProject','新建并切换'))
 if(key==='selectProject'||key==='createProject')return setProject(id)
 if(key==='task'){page='chat';return loadTask(id)}
 if(key==='new'||key==='rename'){
  return modal(key==='new'?'新建任务':'修改任务名',`<label>任务名称<input id="taskName" maxlength="80" value="${key==='rename'?esc(data.task.title):''}" placeholder="例如，拜访纪要评审"></label>`,cancel()+act(key+'Save','保存'))
 }
 if(key==='newSave'||key==='renameSave'){await change(key==='newSave'?'new':'rename',{title:$('taskName').value});return nextPage('chat')}
 if(key==='alma')return api('open',{module:names[5]})
 if(key==='packet')return packet(row)
 if(key==='materials')return materials()
 if(key==='import')return $('file').click()
 if(key==='saveMaterials'){
  const original=$('original').value,material=$('material').value,quote=$('quoteText').value
  if(original!==data.task.original)await change('original',{text:original})
  Object.assign(localDraft,{material,quote})
  if(!quote)localDraft.source=''
  saveDraft();await refresh();return nextPage('chat')
 }
 if(key==='source')return chooseSource(5)
 if(key==='bot')return chooseBot(5)
 if(key==='attach'){
  const text=$('quoteRef').value.trim()
  if(!text||text.length>54000)return note('请将引用控制在 1 至 54,000 字')
  Object.assign(localDraft,{quote:text,source:$('quoteRef').dataset.title})
  saveDraft();await refresh();return nextPage('chat')
 }
 if(key==='switch'){
  if(running(5))return note('请等本轮完成后再切换')
  return openModels(5,button)
 }
 if(key==='mode'){
  choice[choice.branch?'blind':'skip']=picked()
  choice.branch=id==='1'
  return transfer()
 }
 if(key==='applyModel')return applyChoice()
 if(key==='expand')return button.closest('.checkitem').classList.toggle('expanded')
 if(key==='off'){mode=mode==='off'?'continue':'off';omit=[];return context()}
 if(key==='context')return context()
 if(key==='saveContext'){omit=picked();await refresh();return nextPage('chat')}
 if(key==='review'){
  localDraft.instruction=[localDraft.instruction,'请从产品经理视角审阅需求，说明关键流程、用户风险与可复现的验收步骤，列出待确认事项。'].filter(Boolean).join('\n')
  saveDraft();$('draft').value=localDraft.instruction
  return confirmSend()
 }
 if(key==='send')return confirmSend()
 if(key==='confirmSend')return submitTurn()
 if(key==='copy'){await navigator.clipboard.writeText(row.answer);return note('已复制回复')}
 if(key==='export')return saveFile(row)
 if(key==='accept'){
  pin={turn:row.id}
  return modal('验收产品方案','<p>该版本会成为本项目的产品交付物。继续讨论或独立复核将保留这个版本。</p><blockquote>'+esc(row.answer)+'</blockquote>',cancel()+act('approve','确认验收'))
 }
 if(key==='approve'||key==='revoke'){await change(key==='approve'?'accept':'revoke',{turn:pin?.turn});close();render();return note('已同步首页验收进度')}
 if(key==='delivery')return modal('已验收版本','<h3>'+esc(data.delivery.title)+'</h3><small>'+esc(modelName(data.delivery.model))+'</small><p>'+esc(data.delivery.answer)+'</p>',outline('revoke','撤销验收')+act('close','关闭'))
 if(key==='clear'||key==='forget'){
  pin=key==='clear'?{all:true}:{turn:row.id}
  return modal('移除问答','<p>确认从本任务移除'+(pin.all?'全部问答':'这轮问答')+'？已保存的规则、已验收版本和 Alma 会话仍会保留。</p>',cancel()+act('forgetNow','确认移除'))
 }
 if(key==='forgetNow'){await change('forget',pin);close();render();return}
 if(key==='correct'){
  pin={source:'correction',scope:'task',turn:row.id}
  return modal('纠正这条回复','<blockquote>'+esc(row.answer)+'</blockquote><label>希望产品经理以后怎么改？<textarea id="feedback" rows="4"></textarea></label>',cancel()+act('previewRule','预览修改'))
 }
 if(key==='previewRule'){pin.text=$('feedback').value.trim();return pin.text?editor():note('请输入纠正内容')}
 if(key==='keep'){
  const sel=window.getSelection()?.toString()
  pin={text:sel&&row.answer.includes(sel)?sel:row.answer,turn:row.id,scope:'task',source:'excerpt'}
  return editor()
 }
 if(key==='create'||key==='manual'){
  pin={scope:'task',source:key==='manual'&&tab===2?'example':'user',text:$('training')?.value||''}
  return editor()
 }
 if(key==='teach'){tab=+id;return render()}
 if(key==='filter'){filter=id;return render()}
 if(key==='detail')return detail(id)
 if(key==='edit'){
  const r=byId(id)
  pin={id,text:r.text,scope:r.scope,source:r.source}
  return editor()
 }
 if(key==='scope'){pin.scope=scopes[+id];pin.text=$('rule').value;return editor()}
 if(key==='trial'||key==='saveRule'){
  pin.text=$('rule').value.trim()
  const {text,source,scope,turn,id}=pin
  return ruleChange('rule',{text,source,scope,turn,id,confirmedScope:true},key==='trial')
 }
 if(key==='allow'||key==='replace'){
  const {action,params,trial,conflict}=pin.retry
  const revised=key==='replace'?{...params,id:conflict.id}:{...params,allow:[...(params.allow||[]),conflict.id]}
  return ruleChange(action,revised,trial)
 }
 if(['toggle','trash','restore','revert'].includes(key)){
  pin={}
  return ruleChange(key,{id,rev:Number(rev)})
 }
}
root.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]')
 if(!b||clickBusy)return
 clickBusy=true
 try{await action(b)}catch(error){note(error.message)}
 finally{clickBusy=false}
})
root.addEventListener('input',e=>{
 const el=e.target
 if(el.id==='draft'){
  localDraft.instruction=el.value;saveDraft()
  clearTimeout(typing)
  typing=setTimeout(()=>refresh().catch(e=>note(e.message)),230)
 }
 if(el.id==='query'){query=el.value;list()}
 if(el.dataset.pick)count()
})
root.addEventListener('change',async e=>{
 if(e.target.id!=='file')return
 const file=e.target.files[0],box=$('original')
 if(!file)return
 if(file.size>256000||!/\.(txt|md|markdown)$/i.test(file.name))return note('请使用 256 KB 以内的文本文件')
 const body=await file.text()
 if(box.isConnected)box.value=[box.value,body].filter(Boolean).join('\n')
})
root.addEventListener('keydown',e=>{
 if(e.target.id==='draft'&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){
  e.preventDefault();root.querySelector('[data-do="send"]').click()
 }
})
return {open,active,handoff,source,redraw,completed,render}
})()
