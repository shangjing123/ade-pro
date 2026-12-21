'use strict'
// The project id survives renames. Choosing a quoted source never changes this id.
const memoryScopes=[
 ['role','岗位记忆','同一岗位跨项目使用',5000,'例如，评审建议都要附上可复现的验收步骤。'],
 ['project','项目记忆','当前项目的所有岗位共享',3500,'例如，首版只支持单条导出。'],
 ['global','全局记忆','所有项目与岗位共享',1500,'例如，先给结论，用简体中文。']
]
const memoryModes={continue:'接着做',review:'独立复核',off:'仅本轮'}
let memoryIndex=null,memoryLoading=null
function projectRecord(i){
 return (!prefs.project||prefs.project==='default'?'ima-v1.':'ade.project.'+prefs.project+'.')+i
}
function updateIndex(data){
 memoryIndex=data
 prefs.project=data.project
 prefs.title=data.projects.find(x=>x.id===data.project).title
 window.teamFlow?.sync()
 keep()
 progress()
}
async function memoryBoot(){
 if(memoryLoading)return memoryLoading
 const legacy={}
 records.forEach((r,i)=>{if(r.guidance)legacy[names[i]]=r.guidance})
 memoryLoading=api('memoryBoot',{title:prefs.title,project:prefs.project||'default',legacy}).then(data=>{
  if(prefs.project&&prefs.project!==data.project){
   throw Error('当前项目不在记忆库中，已暂停发送，避免混入其他项目。')
  }
  updateIndex(data)
  records.forEach((r,i)=>{if(r.guidance){delete r.guidance;save(i)}})
  if(dialogIndex!==null)memoryStatus(dialogIndex)
 }).finally(()=>{memoryLoading=null})
 return memoryLoading
}
async function ensureMemory(){
 if(!memoryIndex)await memoryBoot()
}
function memoryStatus(i){
 if(!$('memoryManage')||dialogIndex!==i)return
 const count=memoryIndex?.counts[names[i]]||0
 $('memoryStatus').textContent=prefs.title+' · '+(count?'已留存 '+count+' 轮':'尚无近期问答')
 $('memoryManage').textContent='记忆中心'
}
function projectControls(){
 return '<div class="projectTools"><label>当前项目<select id="projectSelect" class="qtyBtn">'+
 memoryIndex.projects.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===prefs.project?'selected':'')+'>'+esc(p.title)+'</option>').join('')+
 '</select></label><button id="projectSwitch" disabled>切换</button><button id="projectNew">新建项目</button></div>'+
 '<small>切换项目会分别保留进度、草稿、回复和近期问答。全局偏好和岗位要求继续沿用。</small>'
}
function activateProject(data){
 prefs.project=data.project
 records.splice(0,records.length,...names.map((_,i)=>({model:defaultModel,...load(projectRecord(i))})))
 visualResult=''
 updateIndex(data)
 memoryBoot().catch(e=>show(e.message))
 drawCrew();drawMain();updateChoices()
}
function editProjects(){
 const blocked=()=>records.some((r,i)=>running(i))||reviewing
 $('projectSelect').onchange=e=>{$('projectSwitch').disabled=e.target.value===prefs.project}
 function switchTo(data){
  if(blocked())return show('请等待正在执行的任务结束再切换项目')
  activateProject(data);modal.close()
  show('已切换至「'+prefs.title+'」')
 }
 $('projectSwitch').onclick=()=>switchTo({...memoryIndex,project:$('projectSelect').value,counts:{}})
 $('projectNew').onclick=()=>{
  if(blocked())return show('请等待正在执行的任务结束再新建项目')
  confirmation('新建项目','<label>项目名称<input id="projectTitle" maxlength="90" placeholder="例如，音乐项目"></label><p class="note">新项目使用独立的项目记忆。原项目的进度和材料会保留。</p><div class="actions end"><button data-close>取消</button><button class="primary" id="projectCreate">新建并切换</button></div>')
  $('projectCreate').onclick=async e=>{
   const title=$('projectTitle').value.trim()
   if(!title)return show('请填写项目名称')
   if(blocked())return show('请等待正在执行的任务结束')
   e.target.disabled=true
   try{
    const data=await api('memoryProject',{project:prefs.project,title,create:true})
    confirmBox.close();switchTo(data)
   }catch(error){show(error.message);e.target.disabled=false}
  }
  $('projectTitle').focus()
 }
}
async function memoryCenter(i=4,fromWorkspace=false,seed=''){
 try{await ensureMemory()}catch(e){return show(e.message)}
 const body='<div id="memoryCenter" class="stack"><div class="memoryIdentity">'+icon('leaf')+'<b class="clip">'+esc(prefs.title)+'</b>'+
 (fromWorkspace?'<span>'+esc(names[i])+'</span>':'<select id="memoryRole" class="qtyBtn" aria-label="岗位">'+names.map((name,j)=>'<option value="'+j+'" '+(j===i?'selected':'')+'>'+name+'</option>').join('')+'</select>')+
 '</div><div class="stack" id="memoryEditor">正在读取本机记忆…</div></div>'
 if(fromWorkspace)confirmation('记忆中心',body)
 else openPanel('记忆中心',body,null,true)
 const host=$('memoryEditor'),pid=prefs.project
 let snapshot,dirty=false
 function refresh(data){
  if(!host.isConnected)return
  snapshot=data
  const rows=data.history.slice().reverse()
  memoryIndex.counts[names[i]]=rows.length
  memoryStatus(i)
  host.innerHTML='<p class="note">换模型后沿用以下规则。也可以直接说“请记住，以后评审先看用户目标”。</p>'+
   memoryScopes.map(([key,title,help,max,hint])=>'<label class="memoryField"><span><b>'+title+'</b><small>'+help+'</small></span>'+
    '<textarea rows="2" maxlength="'+max+'" id="mem-'+key+'" placeholder="'+hint+'">'+esc(data.notes[key])+'</textarea></label>').join('')+
   '<details class="memoryLog"><summary>近期问答 · '+rows.length+' 轮 <small>本项目 · '+esc(names[i])+'</small></summary>'+
   (rows.length?'<p class="note">自动带入最近 4 轮及最多 2 条相关旧问答，长内容会节选。最多保留 48 轮。</p><div class="memoryRows">'+
    rows.map(r=>'<details><summary>'+esc(r.question.slice(0,50))+'</summary><small>'+esc(new Date(r.time*1000).toLocaleString('zh-CN'))+' · '+esc(modelName(r.model))+' · 带入 '+r.used+' 字记忆</small><p>'+esc(r.question)+'</p><p>'+esc(r.answer)+'</p><button data-forget="'+esc(r.id)+'">忘记这轮</button></details>').join('')+
    '</div><button data-forget="">清空本岗位的近期问答</button>':'<p class="note">尚无问答。使用“接着做”完成任务后自动留存。</p>')+'</details>'+
   '<div id="forgetCheck" class="stack" hidden></div><small>本机加密保存。修改或清空记忆不会删除 Alma 会话和浏览器中的草稿、最近回复。</small>'+
   '<div class="actions end"><button data-close>取消</button><button class="primary" id="memorySave">保存记忆</button></div>'
  const edits=()=>{dirty=true;if($('memoryRole'))$('memoryRole').disabled=true}
  host.oninput=edits
  if(seed){
   const field=$('mem-role')
   field.value=[field.value,seed].filter(Boolean).join('\n')
   seed='';edits();field.focus();field.setSelectionRange(field.value.length,field.value.length)
  }
  const save=$('memorySave')
  save.onclick=async()=>{
   const notes=Object.fromEntries(memoryScopes.map(([k])=>[k,$('mem-'+k).value.trim()]))
   save.disabled=true
   try{
    await api('memorySave',{project:pid,module:names[i],notes,version:snapshot.version})
    if(!host.isConnected)return
    host.closest('dialog').close();show('已保存在本机，下一轮生效')
   }catch(e){save.disabled=false;show(e.message)}
  }
  host.querySelectorAll('[data-forget]').forEach(b=>b.onclick=()=>{
   if(dirty)return show('请先保存已编辑的规则')
   const box=$('forgetCheck'),turn=b.dataset.forget
   box.hidden=false
   box.innerHTML='<p>确认从本机记忆中移除'+(turn?'这轮问答':'本项目、本岗位的全部近期问答')+'？已保存的规则不会改变。</p><div class="actions end"><button id="cancelForget">取消</button><button id="forgetNow">确认移除</button></div>'
   $('cancelForget').onclick=()=>{box.hidden=true}
   $('forgetNow').onclick=async e=>{
    if(dirty)return show('请先保存已编辑的规则')
    e.target.disabled=true
    try{refresh(await api('memoryClear',{project:pid,module:names[i],version:snapshot.version,turn}))}
    catch(error){show(error.message);e.target.disabled=false}
   }
   $('cancelForget').focus()
  })
 }
 async function get(){
  const index=i
  host.textContent='正在读取本机记忆…'
  try{
   const data=await api('memoryRead',{project:pid,module:names[index]})
   if(i===index)refresh(data)
  }catch(e){host.textContent=e.message}
 }
 if($('memoryRole'))$('memoryRole').onchange=e=>{
  i=+e.target.value
  if(i===5)return pmDesk.open({page:'memory'}).catch(e=>show(e.message))
  get()
 }
 await get()
}
function renderMemory(data,view){
 const pin=view.pin?'<p class="pinNote">任务成功后将保存到'+view.pin.label+' · '+esc(view.pin.value)+'</p>':''
 const note=view.mode==='off'?'本轮不读取、不写入记忆。':view.mode==='review'?'仅带已保存的规则。本轮不读取、不写入近期问答。':
   data.model==='grok'?'只为草稿补入记忆。Grok Bot 的回复不会自动回传。':
   view.pin?'本轮只保存指定规则。':'成功后保留任务和回复节选。原始引用、附件和截图不自动加入记忆。'
 return '<div class="memoryModes">'+Object.entries(memoryModes).map(([k,v])=>'<button data-mode="'+k+'" aria-pressed="'+(k===view.mode)+'">'+v+'</button>').join('')+'</div>'+
  '<details class="memoryLog"><summary>本轮记忆 · '+view.count+' 轮问答 · '+Array.from(view.text).length+' 字</summary><div id="memoryText">'+esc(view.text||'没有带入记忆')+'</div></details>'+
  '<small>'+note+'</small>'+pin
}
function mountMemory(data,view){
 const host=$('memoryPreview')
 if(!host)return
 data.memoryMode=view.mode;data.memoryVersion=view.version
 if(data.memoryView)data.memoryView=view
 host.innerHTML=renderMemory(data,view)
 host.onclick=async e=>{
  const mode=e.target.closest('[data-mode]')?.dataset.mode
  if(!mode||mode===data.memoryMode)return
  const expanded=host.querySelector('details').open
  host.querySelectorAll('button').forEach(b=>b.disabled=true)
  const send=$('confirmed')||$('analyze')
  if(send)send.disabled=true
  delete data.memoryVersion
  try{
   const next=await api('memoryPreview',{...data,memoryMode:mode})
   if(!host.isConnected)return
   mountMemory(data,next)
   host.querySelector('details').open=expanded
   if($('quote'))$('quote').dispatchEvent(new Event('input'))
   else if(send)send.disabled=send.id==='analyze'&&($('vPreview').hidden||reviewing)
  }catch(error){
   if(!host.isConnected)return
   show(error.message);mountMemory(data,view)
   host.querySelector('details').open=expanded
   if($('quote'))$('quote').dispatchEvent(new Event('input'))
   else if(send)send.disabled=send.id==='analyze'&&($('vPreview').hidden||reviewing)
  }
 }
}
function memoryBox(){
 return '<section class="memoryPreview"><b class="clip">'+icon('leaf')+esc(prefs.title)+'</b><div id="memoryPreview" class="stack"></div></section>'
}
