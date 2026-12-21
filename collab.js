'use strict'
// The manual composer and its per-role records never own a collaboration job.
window.teamFlow=(()=>{
 const pane=$('flowHome'), people=[4,5,1,6,7,8,9], glyph=['compass','case','layers','paint','screen','server','check']
 const states={running:'协同中',design:'等你审批方案',accept:'等你验收',failed:'已暂停',stopped:'已停止',done:'已验收'}
 const stepNames={waiting:'待接手',queued:'已排队',running:'工作中',done:'已交付',failed:'待处理',stopped:'已停止'}
 const kind={testPass:'复核通过',source:'工程',tested:'实测',code:'改动',context:'引用',draft:'草案',goal:'发起',assign:'分工',work:'开始',pass:'交接',result:'回复',ask:'请教',gate:'待审批',approve:'通过',revise:'退回',error:'异常',retry:'重试',stop:'停止'}
 const decision=text=>{
   const line=text.split('\n').find(x=>/待确认取舍|待决策|需你确认|待用户确认|是否同意|请你决定|待拍板/.test(x))
   return brief(line?line.replace(/^\s*\d+[.、]\s*/,''):text,185)
 }
 const active=x=>x&&!['done','stopped'].includes(x.status)
 const holding=x=>x&&['design','accept'].includes(x.status)
 const brief=(s,n=66)=>s.length>n?s.slice(0,n)+'…':s
 const label=k=>k==='summary'?'汇总交付':k==='plan'?'拆解任务':k==='consult'?'答疑':''
 const whoLabel=(key,n)=>n.role+(label(key)?' · '+label(key):'')
 const who=(key,n)=>esc(whoLabel(key,n))
 const btn=(action,title,cls='outline')=>'<button class="flowBtn '+cls+'" data-flow="'+action+'">'+title+'</button>'
 const statusText=f=>f.blocked&&f.status==='accept'?'测试退回待处理':f.status==='accept'&&f.build?.inspection?'实操已通过，等你验收':states[f.status]
 const eventViews=[
   ['动态',null],
   ['交接原文',['assign','pass','ask']],
   ['审批',['gate','approve','testPass','revise']],
   ['异常',['error','retry','revise','stop']]
 ]
 let eventView=0
 let enabled=!!linkedBuild||location.hash==='#coop'||(location.hash===''&&prefs.semi===true)
 let project='',historyList=[],flow=null,selected='',version=-1,seq=0,ready=false,editing=false,mutating=false
 const current=()=>!selected||historyList[0]?.id===selected
 // Use actual handoffs and replies from this run. Never interpolate missing history.
 function activityChart(){
   const host=$('chart'),events=flow?.events||[]
   const key=[project,flow?.id,flow?.rev,ready].join('.')
   if(host.dataset.key===key)return
   host.dataset.key=key
   $('numRuns').textContent=ready?historyList.length:'—'
   if(!events.length){
     host.innerHTML=ready?'<p class="noEvents">当前项目还没有协同记录</p>':'<p class="noEvents">正在读取记录…</p>'
     return
   }
   const start=events[0].at,end=Math.max(start+1,events.at(-1).at)
   const points=Array.from({length:13},(_,i)=>{
     const at=start+Math.round(i*(end-start)/12)
     const seen=events.filter(e=>e.at<=at)
     return {at,hand:seen.filter(e=>e.kind==='pass').length,reply:seen.filter(e=>e.kind==='result').length}
   })
   const last=points.at(-1),top=Math.max(3,Math.ceil(Math.max(last.hand,last.reply)/3)*3)
   const y=n=>108-n/top*100,x=i=>i*25
   const line=key=>points.map((p,i)=>{
     if(!i)return 'M0 '+y(p[key])
     const mid=x(i)-12.5
     return 'C'+mid+' '+y(points[i-1][key])+' '+mid+' '+y(p[key])+' '+x(i)+' '+y(p[key])
   }).join(' ')
   const axis=[0,4,8,12].map(i=>'<span>'+clock(points[i].at*1000).slice(0,end-start>=180?5:8)+'</span>').join('')
   const labels=[3,2,1,0].map(n=>'<span>'+top*n/3+'</span>').join('')
   host.innerHTML='<div class="chartKey"><span>交接 <b>'+last.hand+'</b></span><span>回复 <b>'+last.reply+'</b></span><time>'+new Date(start*1000).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})+' · 本轮累计</time></div>'+
    '<div class="plot" tabindex="0" role="slider" aria-label="本轮累计交接和回复，左右键查看时间点" aria-valuemin="0" aria-valuemax="12">'+
    '<div class="ticks">'+labels+'</div><svg viewBox="0 0 300 116" preserveAspectRatio="none" aria-hidden="true">'+
    '<defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#83aec0" stop-opacity=".28"/><stop offset="1" stop-color="#83aec0" stop-opacity=".01"/></linearGradient></defs>'+
    [0,1,2,3].map(n=>'<path class="gridline" d="M0 '+y(n*top/3)+'h300"/>').join('')+
    '<path stroke="none" fill="url(#wash)" d="'+line('hand')+' L300 108 L0 108 Z"/><path class="handLine" d="'+line('hand')+'"/><path class="replyLine" d="'+line('reply')+'"/></svg>'+
    '<div class="guide"><i></i><i></i></div><output></output></div><div class="axis">'+axis+'</div>'
   const plot=host.querySelector('.plot'),guide=plot.querySelector('.guide'),tip=plot.querySelector('output')
   function select(i){
     i=Math.min(12,Math.max(i,0))
     const p=points[i],left=i/12*100
     plot.setAttribute('aria-valuenow',i)
     tip.textContent=clock(p.at*1000)+' · 交接 '+p.hand+' / 回复 '+p.reply
     plot.setAttribute('aria-valuetext',tip.textContent)
     guide.style.left=left+'%'
     guide.children[0].style.top=y(p.hand)/1.16+'%'
     guide.children[1].style.top=y(p.reply)/1.16+'%'
     tip.style.left='clamp(78px,'+left+'%,100% - 78px)'
   }
   select(12)
   plot.onpointermove=e=>select(Math.round((e.clientX-plot.getBoundingClientRect().left)/plot.clientWidth*12))
   plot.onkeydown=e=>{
     if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return
     e.preventDefault()
     select(e.key==='Home'?0:e.key==='End'?12:+plot.getAttribute('aria-valuenow')+(e.key==='ArrowRight'?1:-1))
   }
 }
 function jump(target){
   const node=$(target)||$('flowGoal')||pane
   node.scrollIntoView({block:'center'})
   const focus=node.matches('button,textarea')?node:node.querySelector('summary,button,textarea')
   focus?.focus({preventScroll:true})
 }
 function progressButton(){
   const button=$('progressAction')
   const next=pane.querySelector('.fGate .primary')||pane.querySelector('.fGate [data-flow="revise"]')||pane.querySelector('.buildPanel a.primary,[data-flow="create"]')
   button.textContent=next?.textContent||($('flowGoal')?'填写任务目标':flow?'查看分工':'查看任务')
   button.onclick=()=>next?next.click():jump($('flowGoal')?'flowGoal':'fTasks')
 }

 function mode(on,save=false){
   enabled=on
   document.body.classList.toggle('coop',on)
   const insights=document.querySelector('.insights')
   if(on)document.querySelector('.progress').after(insights)
   else document.querySelector('.metrics').after(insights)
   if(save){
     prefs.semi=on;keep()
     if(location.hash.startsWith('#coop')||location.hash==='#manual')history.replaceState(null,'',location.pathname+location.search)
   }
   $('teamMode').setAttribute('aria-pressed',on)
   $('manualMode').setAttribute('aria-pressed',!on)
   $('crew').hidden=$('mainbox').hidden=on
   pane.hidden=!on
   draw()
   if(on&&!memoryIndex)sync()
 }
 function meter(){
   activityChart()
   if(!enabled)return false
   progressButton()
   const nodes=Object.values(flow?.nodes||{}),steps=nodes.filter(n=>!n.for)
   const total=flow?(steps.length===1?8:steps.length)+2:0
   const done=steps.filter(n=>n.state==='done').length+Number(!!flow?.approved)+Number(flow?.status==='done')
   const pct=flow?.build?flow.completion:(total?Math.round(100*done/total):0)
   $('task').textContent=prefs.title;$('task').title=prefs.title
   $('meter').innerHTML='<div class="pace" style="--done:'+pct+'%"><span>协同进度</span>'+bar(pct,'协同进度')+'<b>'+pct+'%</b><small>'+(total?done+' / '+total+' 个节点':'尚未启动')+'</small></div>'
   const pace=$('meter').querySelector('.pace')
   if(flow?.build){
      pace.querySelector('span').textContent='交付进度'
      pace.querySelector('small').textContent=flow.status==='done'?'验收通过':flow.status==='failed'?'已保存，等待处理':flow.blocked?'实测或评审未通过':flow.status==='accept'?'实测完成，待验收':flow.status==='design'?'等待你的方案审批':flow.build.stage
   }else if(flow)pace.querySelector('small').textContent='仅文稿 · '+done+' / '+total+' 个节点'
   all('nav [data-go]').forEach(el=>el.classList.toggle('active',running(+el.dataset.go)||collaborationJobs.some(x=>x.module===names[+el.dataset.go])))
   return true
 }
 function setResult(data){
   flow=data.flow;historyList=data.history;ready=true
   const latest=historyList[0],flag=$('teamBadge')
   flag.hidden=!active(latest)
   flag.textContent=holding(latest)?(latest.status==='accept'?(flow?.blocked?'待修复':'待验收'):'待审批'):latest?.status==='failed'?'暂停':'进行中'
   draw()
 }
 async function sync(v){
   if(mutating)return
   if(!memoryIndex){
     if(enabled&&!memoryLoading){
       pane.innerHTML='<div class="paper flowHead">正在连接项目记忆…</div>'
       ensureMemory().catch(e=>{
         if(!memoryIndex)pane.innerHTML='<div class="paper flowHead">'+esc(e.message)+btn('reload','重新连接')+'</div>'
       })
     }
     return
   }
   if(project!==prefs.project){
     project=prefs.project;ready=false;editing=false;selected='';flow=null;historyList=[];version=-1
     $('teamBadge').hidden=true;pane.replaceChildren();draw()
   }
   if(ready&&v===version&&v!==undefined){
     if(enabled&&!flow&&state.models.length&&!$('flowGoal'))draw()
     return
   }
   if(v!==undefined)version=v
   const ticket=++seq
   try{
     const result=await api('flowRead',{project,id:selected})
     if(ticket===seq)setResult(result)
   }catch(e){
     if(ticket!==seq)return
     version=-1
     if(enabled&&!ready)pane.innerHTML='<div class="paper flowHead">'+esc(e.message)+btn('reload','重新连接')+'</div>'
     clearTimeout(sync.timer);sync.timer=setTimeout(()=>sync(),3000)
   }
 }
 async function send(cmd,p,dialog){
   if(mutating||project!==prefs.project||!ready)return
   const prev=project
   mutating=true;seq++
   const button=$('flowCommit')
   if(button)button.disabled=true
   try{
     const data=await api(cmd,{project,...p})
     if(project!==prev||prefs.project!==prev)return
     if(dialog)dialog.close()
     selected='';editing=false
     setResult(data)
   }catch(e){
     if(button)button.disabled=false
     if($('flowError'))$('flowError').textContent=e.message
     else show(e.message)
   }finally{mutating=false;sync()}
 }
 function options(id){
   return ['agy','codex'].map(provider=>{
     const items=state.models.filter(m=>m.provider===provider)
     return '<optgroup label="'+(provider==='agy'?'Antigravity':'Codex')+'">'+items.map(m=>'<option value="'+esc(m.id)+'" '+(m.id===id?'selected':'')+'>'+esc(m.name)+'</option>').join('')+'</optgroup>'
   }).join('')
 }
 // Drafts stay in the setup form. A saved run uses only its own encrypted snapshot.
 const refLimit=24000
 const refHint='默认只给主 Agent。开发模式勾选共享后，参与岗位也会收到所选摘录。不会回写原对话。'
 const countText=text=>Array.from(text).length
 function referenceRow(ref,canChange){
   const name=ref?esc(ref.title)+' · '+(ref.size||countText(ref.text))+' 字':'选择旧对话，接着之前的任务工作'
   return '<div class="leadRef"><div>'+icon('chat')+'<b>主 Agent 对话</b><span title="'+esc(ref?.title||'')+'">'+name+'</span></div>'+
     '<div class="fButtons">'+(ref?btn('viewRef','查看引用'):'')+
     (canChange?btn('chooseRef',ref?'更换对话':'选择对话')+(ref?btn('clearRef','移除'):''):'')+'</div></div>'
 }
 function showDraft(ref){
   const box=$('fDraftRef')
   box.attachment=ref
   box.innerHTML=referenceRow(ref,true)
   $('flowGoal').placeholder=ref?'写下接下来要做的事，留空则从已选对话继续…':'写下目标、已知事实、限制和交付要求…'
   confirmBox.close()
 }
 function snapshot(ref){
   return '<details class="fDoc leadSnapshot"><summary>'+esc(ref.title)+' · '+countText(ref.text)+' 字</summary><p>'+esc(ref.text)+'</p></details>'
 }
 function attach(f,ref){
   if(!f)return showDraft(ref)
   if(f.id!==flow?.id||f.rev!==flow.rev)return show('任务已更新，请重新选择对话。')
   if(!ref&&!f.reference)return confirmBox.close()
   const design=f.status==='design'
   const option=(value,title,desc,checked=false)=>'<label class="refOption"><input type="radio" name="useRef" value="'+value+'" '+(checked?'checked':'')+'><span><b>'+title+'</b><small>'+desc+'</small></span></label>'
   confirmation(ref?'主 Agent · 接续任务':'移除主 Agent 引用',(ref?snapshot(ref)+'<p class="note">'+refHint+'</p>':'<p>移除后不再提供这段原文，已产生的分工和交接记录会保留。</p>')+
    (f.build?'':design?option('next','保留方案，下一次汇总生效','现在不调用模型，任务继续等待你审批。',true):
     option('summary','只重新汇总','保留各岗位成果，主 Agent 汇总后再次等待验收。',true))+
    option('replan','从主 Agent 重新分工','立即消耗模型额度，重做当前方案，旧成果可在交接记录中查看。开发前仍需审批。',!!f.build)+
    commitRow(f.build?'确认重新分工':design?'保存并等待审批':'确认重新汇总'))
   const commit=$('flowCommit'),pid=project
   const usage=()=>confirmBox.querySelector('[name="useRef"]:checked').value
   confirmBox.querySelectorAll('[name="useRef"]').forEach(el=>el.onchange=()=>{
     commit.textContent=usage()==='replan'?'确认重新分工':design?'保存并等待审批':'确认重新汇总'
   })
   commit.onclick=()=>{
     if(pid!==project||f.id!==flow?.id||f.rev!==flow.rev)return $('flowError').textContent='当前项目或任务已更新，请重新打开。'
     send('flowAction',{action:'context',id:f.id,rev:f.rev,reference:ref,use:usage()},confirmBox)
   }
 }
 function ownChats(){
   const rows=historyList.filter(x=>!active(x)).map(x=>({
     origin:'ADE',id:'run:'+x.id,run:x.id,group:'已结束的协同 · '+dateLabel(x.created*1000),
     title:x.goal,updated:x.created
   }))
   if(memoryIndex?.counts?.[names[4]])rows.unshift({origin:'ADE',id:'local:main',title:'主 Agent · 手动问答',group:prefs.title})
   return rows
 }
 async function readLocal(t,pid){
   if(!t.run){
     const data=await api('memoryRead',{project:pid,module:names[4]})
     return {truncated:true,items:data.history.flatMap(x=>[{role:'user',text:x.question},{role:'assistant',text:x.answer}])}
   }
   const {flow:f}=await api('flowRead',{project:pid,id:t.run})
   if(active(f))throw Error('请选择已结束的协同任务。')
   const items=[{role:'user',text:f.goal}]
   if(f.reference){
     const quote=await api('flowQuote',{project:pid,id:f.id,rev:f.rev})
     items.push({role:'user',text:'原始引用 · '+f.reference.title+'\n'+quote.text})
   }
   if(f.decision)items.push({role:'user',text:'方案批示 · '+f.decision})
   if(f.revisionNote)items.push({role:'user',text:'修订 · '+f.revisionNote})
   for(const [key,n] of Object.entries(f.nodes)){
     if(n.state==='done'&&n.answer)items.push({role:'assistant',text:whoLabel(key,n)+'\n'+n.answer})
   }
   return {items}
 }
 function referencePicker(action){
   const draft=$('fDraftRef'),f=draft?null:flow,ref=draft?draft.attachment:f?.reference,pid=project
   const model=draft?pane.querySelector('.fModel').value:f.models[names[4]]
   if(!model)return show('请先选择主 Agent 模型。')
   const target={record:{model,product:state.models.find(m=>m.id===model)?.provider,thread:ref?.thread},rows:ownChats(),select:t=>t?preview(t):accept(null)}
   function fresh(){return project===pid&&prefs.project===pid&&(draft?draft.isConnected:flow?.id===f.id&&flow.rev===f.rev)}
   function accept(value){
     if(!fresh())return show('项目或任务已变更，请重新打开。')
     attach(f,value)
   }
   async function preview(t){
     const viewOnly=!draft&&!holding(f)
     confirmation('主 Agent · '+(t?'预览对话':'查看引用'),'<div class="stack" id="previewStack">正在读取选中的对话…</div><div class="actions end">'+
       (t?'<button id="refBack">返回列表</button>':'')+'<button data-close>'+(viewOnly?'关闭':'取消')+'</button>'+
       (viewOnly?'':'<button class="primary" id="refUse" disabled>'+(draft?'用于本次协同':'选择接续方式')+'</button>')+'</div>')
     const host=$('previewStack'),use=$('refUse')
     if(t)$('refBack').onclick=()=>chooseSource(4,sourceKind(t),target)
     try{
       let lines,title,clipped=false
       if(t){
         const q=t.origin==='ADE'?await readLocal(t,pid):await readSourceText(t)
         if(q.source?.id===t.id)Object.assign(t,q.source)
         const data=quoteContent(t,q)
         lines=data.lines;title=Array.from(data.title).slice(0,500).join('');clipped=q.truncated
       }else{
         const saved=draft?ref:await api('flowQuote',{project:pid,id:f.id,rev:f.rev})
         lines=[saved.text];title=saved.title
       }
       if(!host.isConnected||!confirmBox.open||!fresh())return
       const sizes=[6,12,24].filter(n=>n<lines.length)
       host.innerHTML='<b>'+esc(title)+'</b><div class="toolbar">'+(t?
         '<label>引用范围<select class="qtyBtn" id="range"><option value="0">'+(clipped?'可用片段':'全部可用文字')+' · '+lines.length+' 条</option>'+
         sizes.map(n=>'<option value="'+n+'">最近 '+n+' 条</option>').join('')+'</select></label>':'<b>已选文字</b>')+
         '<small id="counter"></small></div><textarea id="quote" rows="9" aria-label="主 Agent 对话引用内容" '+(viewOnly?'readonly':'')+'></textarea><p class="note" id="quoteNote"></p>'
       const field=$('quote'),range=$('range')
       function count(){
          const size=countText(field.value.trim())
          $('counter').textContent=size+' / '+refLimit+' 字'
          $('quoteNote').textContent=!size?'没有可用文字，请另选对话。':size>refLimit?'引用过长，请缩小范围或删减文字。':(clipped?'当前来源只提供部分历史。':'')+(viewOnly?'':'可删改引用。')+refHint
          if(use)use.disabled=!size||size>refLimit
       }
       function fill(){
          field.value=lines.slice(-Number(range?.value||0)).join('\n\n')
          count()
       }
       if(range){
         if(sizes.length&&!t?.run&&lines.join('').length>refLimit)range.value='6'
         range.onchange=fill
       }
       field.oninput=count;fill()
       if(use)use.onclick=()=>accept({title,text:field.value.trim(),thread:t?.id||ref?.thread})
     }catch(e){
       if(!host.isConnected)return
       host.textContent=e.message
       if(isGeminiChat(t?.id)){
         const help=document.createElement('button')
         help.textContent='检查 Gemini 连接';help.onclick=()=>gemHelp(4,t,target);host.append(help)
       }
     }
   }
   if(action==='chooseRef')chooseSource(4,null,target)
   if(action==='viewRef'&&ref)preview(null)
   if(action==='clearRef')accept(null)
 }
 function setup(){
   if(pane.querySelector('#flowGoal'))return
   const tpl=people.map((i,j)=>{
     const model=records[i].model
     const pick=state.models.some(x=>x.id===model)?'':'<option value="" selected>请选择可直连模型</option>'
     return '<label><span>'+icon(glyph[j])+names[i]+'</span><select class="fModel" aria-label="'+names[i]+' 模型">'+pick+options(model)+'</select></label>'
   }).join('')
   pane.innerHTML='<section class="paper flowSetup"><div class="flowHead"><h2>'+icon('compass')+' 发起协同任务</h2>'+
     (historyList.length?btn('latest','返回协同记录'):'')+'</div>'+
     '<p>主 Agent 先拟定分工，方案经你批准后开始执行，最后由你验收。</p>'+
     '<textarea id="flowGoal" maxlength="6000" aria-label="本轮协同目标" rows="3" placeholder="写下目标、已知事实、限制和交付要求…"></textarea>'+
     '<div id="fDraftRef">'+referenceRow(null,true)+'</div>'+
     '<div class="buildInputs"><label>交付类型<select id="buildType"><option value="web">可运行网页 · 新建或导入</option><option value="soul">音乐工作室 · 交接包</option><option value="paper">仅方案与文稿</option></select></label>'+
     '<div id="projectInputs"><label id="sourceLabel">本机项目目录或 ZIP（留空新建）<input id="sourcePath" placeholder="粘贴包含 index.html 的目录或 ZIP 路径"></label>'+
     '<label id="testLabel">浏览器验收 · 每行一步<textarea id="browserChecks" rows="3" placeholder="填写 标题=渡口&#10;点击 保存&#10;看到 渡口"></textarea></label>'+
     '<small id="profileHint"></small><label class="flowCheck"><input type="checkbox" id="shareQuote">将选定的对话摘录同步给参与岗位</label></div></div>'+
     '<div class="fRoster">'+tpl+'<label><span>'+icon('chart')+'调用上限</span><select id="flowBudget">'+[8,12,16,20,24].map(x=>'<option '+(x===16?'selected':'')+' value="'+x+'">'+x+' 次</option>').join('')+'</select></label></div>'+
     '<label class="flowCheck"><input type="checkbox" id="flowRules" checked>沿用全局、项目和各自岗位已保存的规则</label>'+
     '<div class="flowHead"><small>只在独立副本中开发，原项目不变。方案批准后才写入代码，实测通过后由你验收。</small>'+
     btn('new','确认分工设置 '+icon('arrow'),'primary')+'</div></section>'
   function chooseBuild(){
     const k=$('buildType').value
     $('projectInputs').hidden=k==='paper'
     $('projectInputs').classList.toggle('web',k==='web')
     $('buildType').closest('.buildInputs').classList.toggle('web',k==='web')
     $('sourceLabel').hidden=$('testLabel').hidden=k!=='web'
     $('profileHint').textContent=k==='soul'?'读取已核验的 12 月 17 日交接包，验证双轨播放、编辑和选版。仅在本机运行。':'支持静态网页。验收步骤支持点击、填写、看到，至少指定一项应看到的内容。'
   }
   $('buildType').onchange=chooseBuild
   chooseBuild()
 }
 function start(){
   const reference=$('fDraftRef').attachment
   const goal=$('flowGoal').value.trim()||(reference?'延续所选对话中的任务。沿用已确认的决定，接着处理未完成的工作，遇到不确定的范围先列出待确认事项。':'')
   if(!goal){$('flowGoal').focus();return show('请填写本轮目标')}
   const models=Object.fromEntries(all('#flowHome .fModel').map((s,j)=>[names[people[j]],s.value]))
   if(Object.values(models).some(m=>!m))return show('请为每个岗位选择可直连模型。Grok Bot 仅支持手动草稿。')
   const request=$('flowGoal').dataset.request||crypto.randomUUID()
   $('flowGoal').dataset.request=request
   const args={goal,models,reference,budget:+$('flowBudget').value,notes:$('flowRules').checked,request}
   const type=$('buildType').value
   if(type!=='paper'){
     args.build={path:type==='web'?$('sourcePath').value.trim():'',profile:type,share:$('shareQuote').checked,checks:type==='web'?$('browserChecks').value.split('\n').map(t=>t.trim()).filter(Boolean):[]}
     if(type==='web'&&!args.build.checks.some(t=>t.startsWith('看到 ')))return show('请给出可验证结果，例如“看到 已保存”。')
   }
   confirmation('启动半自动协同','<b>'+esc(prefs.title)+'</b><p class="flowWords">'+esc(goal)+'</p><p>主 Agent 将用 '+esc(modelName(models[names[4]]))+' 分配任务，最多调用 '+args.budget+' 次。'+(args.notes?'各岗位将使用已保存的规则。':'本次不附加已保存的规则。')+'</p>'+
    (args.build?'<p>在副本中实施 · '+esc(type==='soul'?'音乐工作室交接包':args.build.path||'新建网页')+'。参与岗位会获得项目需求，开发模型会收到相关源码。'+(args.build.share?'已选择共享对话摘录。':'原引用仅主 Agent 可见。')+'</p><p>'+esc(args.build.checks.join(' → '))+'</p>':'<p>本次仅提交文字成果。</p>')+
    (reference?snapshot(reference)+'<p class="note">'+refHint+'</p>':'')+
    '<p>方案审批和最终验收需要你明确通过。允许一次同事咨询、一次测试自动退回，均计入上限。关闭页面后本机服务仍可继续工作。</p>'+commitRow('开始协同'))
   const pid=project
   $('flowCommit').onclick=()=>pid===project&&send('flowStart',args,confirmBox)
 }
 const commitRow=text=>'<p id="flowError" role="alert"></p><div class="actions end"><button data-close>取消</button><button id="flowCommit" class="primary">'+text+'</button></div>'
 function act(action,focus){
   const f=flow,first=f.status==='design',payload={action,id:f.id,rev:f.rev}
   let body='',title='',commit=''
   if(action==='consult'){
     title='补发待处理的咨询';commit='派发咨询'
     payload.key=f.pendingAsk.key
     body='<p>'+esc(f.pendingAsk.role+' → '+f.pendingAsk.peer)+'</p><p>'+esc(f.pendingAsk.text)+'</p><small>收到回复后将更新相关方案并再次等待你审批。</small>'
   }else if(action==='stop'){
     title='停止后续分派';commit='确认停止'
     body='当前成果和交接记录会保留。已经发出的请求可能仍消耗额度，无法撤回。'
   }else if(action==='retry'){
     title='继续未完成的任务';commit='确认重试'
     const broken=Object.values(f.nodes).find(n=>n.state==='failed')
     body='<p>'+esc(f.error)+'</p><small>请先核对 Alma 的对应会话，避免重复计费。已完成的岗位不会重复执行。</small>'
     if(broken)body+='<label>'+esc(broken.role)+' · 重试模型<select id="fRetry">'+options(f.models[broken.role])+'</select></label>'
     if(f.calls>=f.budget){body+='<p>本次将调用上限提高到 '+Math.min(24,f.budget+4)+' 次。</p>';payload.extend=true}
   }else{
     const revise=action==='revise'
     title=revise?'指定返工岗位':first?'审批团队方案':'最终验收'
     commit=revise?'确认退回':first?'批准并交给开发':'确认验收完成'
     const key=first?(f.nodes.ui?'ui':'pm'):!revise?'summary':(f.build?.target|| (f.nodes.be?'be':'fe'))
     const choices=Object.entries(f.nodes).filter(([k,n])=>!n.for&&n.state==='done'&&(!revise||!f.blocked||(f.build&&k==='qa')||!['qa','summary'].includes(k)))
     if(revise)body='<label>从哪个岗位重新开始<select id="fTarget">'+choices.map(([k,n])=>'<option value="'+k+'" '+(k===(focus||key)?'selected':'')+'>'+who(k,n)+'</option>').join('')+'</select></label><small>会重做该岗位和依赖它的步骤。改动方案后需要再次审批。</small>'
     else body='<p>'+esc(first?'批准后将把当前成果与批示交给开发，并在测试评审后暂停。':'验收后本轮将归档，手动项目的验收标记不变。')+'</p>'+
        choices.filter(([k])=>k!=='plan').map(([k,n])=>'<details class="fDoc" '+(k===key?'open':'')+'><summary>'+who(k,n)+'</summary><p>'+esc(human(n.answer))+'</p></details>').join('')
     body+='<label>'+(revise?'修改要求（必填）':'审批意见（可选）')+'<textarea id="fNote" rows="3" maxlength="1500"></textarea></label>'
   }
   confirmation(title,'<strong>'+esc(brief(f.goal,90))+'</strong>'+body+commitRow(commit))
   $('flowCommit').onclick=()=>{
     if(flow?.id!==f.id||flow.rev!==f.rev)return $('flowError').textContent='任务已更新，请关闭并核对最新内容。'
     send('flowAction',{...payload,key:$('fTarget')?.value||payload.key,note:$('fNote')?.value||'',model:$('fRetry')?.value},confirmBox)
   }
 }
 function human(s){
   return String(s||'').replace(/^本岗决定[：:]?/,'').replace(/^(?:退回|请教)[|｜]([^|｜]+)[|｜]/,'请$1处理 · ').replace(/\*\*|`/g,'').replace(/^(本岗决定|交接要点)[：:]/,'')
 }
 function buildPanel(f){
   const b=f.build
   if(!b)return '<div class="buildMeta">文稿协同 · 本轮未连接可运行工程</div>'
   const v=b.verified
   const activeRoles=Object.values(f.nodes).filter(n=>['queued','running'].includes(n.state)).map(n=>esc(n.role)+' · '+esc(modelName(n.model))).join('　')
   const link=(url,title,main=false)=>/^http:\/\/127\.0\.0\.1:\d+\//.test(url||'')?'<a class="flowBtn '+(main?'primary':'outline')+'" rel="noreferrer" target="_blank" href="'+esc(url)+'">'+title+' ↗</a>':''
   const ok=v?.passed&&v.hash===b.digest
   const actions=ok?link(v.url,'打开成品',true)+link(v.listen,'独立试听')+btn('evidence','查看实测截图')+btn('package','显示源码包')+btn('resumeBuild','恢复预览'):''
   const info=(v?.checks||[]).map(t=>'<li>'+esc(t)+'</li>').join('')
   return '<section class="buildPanel"><div class="flowHead"><h3>'+esc(b.name)+' <small>版本 '+b.version+'</small></h3><div class="fButtons">'+actions+'</div></div>'+
   (activeRoles?'<p class="working">'+activeRoles+' 正在工作</p>':'')+
   (v?'<strong class="testStatus '+(ok?'verified':'')+'">'+(ok?'本机实测已通过 · '+v.checks.length+' 项':esc(v.reason))+'</strong>':'')+
   '<details class="fDoc deliveryDetail" data-row="delivery"><summary>改动与测试详情</summary>'+
   '<div class="buildMeta">'+esc(b.files)+' 个源文件 · '+(b.share&&f.reference?'各岗位共享所选摘录':'按岗位交接')+' · '+esc(b.doc)+'</div>'+
   (b.changes.length?'<div class="buildChanges">'+b.changes.slice(-2).map(c=>'<p><b>'+esc(c.role==='be'?'后端':'前端')+'</b> '+esc(human(c.summary))+'</p>').join('')+'</div>':'')+
   (v?'<ul class="buildChecks">'+info+'</ul>':'')+
   (ok&&b.inspection?.hash===b.digest?'<p><strong>实操复核通过</strong>　'+esc(b.inspection.note)+'</p>':'')+
   '<details class="fDoc" data-row="proof" ><summary>项目版本与历史验证</summary><p>'+esc([b.source,b.digest.slice(0,12),...b.changes.map(c=>'v'+c.version+' · '+c.files.join('、')),...b.evidence.map(v=>'v'+v.version+' · '+(v.passed?'通过':v.reason))].join('\n'))+'</p></details></details></section>'
 }
 function eventList(events){
   const filter=eventViews[eventView][1]
   if(!filter)return condensed(events)
   const rows=[]
   events.forEach((e,i)=>{
     if(filter.includes(e.kind)||(eventView===3&&e.kind==='tested'&&e.text.includes('未通过')))rows.push(message(e,i))
   })
   return rows.reverse().join('')||'<p class="noRecords">本轮暂无'+eventViews[eventView][0]+'记录</p>'
 }
 function eventToolbar(){
   return '<div id="eventFilter" role="group" aria-label="筛选协同记录">'+eventViews.map(([label],i)=>
    '<button type="button" data-view="'+i+'" aria-controls="fEvents" aria-pressed="'+(i===eventView)+'">'+label+'</button>').join('')+'</div>'
 }
 function condensed(events){
    const visible=[],detail=[]
    let senders=[]
    events.forEach((e,i)=>{
      if(e.kind==='pass'){senders.push(e.src);detail.push(message(e,i));return}
      if(e.kind==='assign'){detail.push(message(e,i));return}
      if(e.kind==='work'){
        if(senders.length)visible.push(message({...e,kind:'pass',src:'上游岗位',text:senders.join('、')+' 已交给'+e.dst+'，正在处理。'},i))
        else visible.push(message(e,i))
        senders=[]
        return
      }
      if(e.kind==='result'&&['be','fe'].includes(e.key)&&events[i-1]?.kind==='code')return
      visible.push(message(e,i))
    })
    return visible.reverse().join('')+(detail.length?'<details class="fDoc" data-row="log"><summary>展开全部交接原文</summary>'+detail.reverse().join('')+'</details>':'')
 }
 function message(e,i){
   return '<details class="fEvent e-'+e.kind+'" data-row="'+i+'"><summary><time>'+clock(e.at*1000)+'</time><span class="fTag">'+kind[e.kind]+'</span><b>'+esc(e.src)+' '+icon('arrow')+' '+esc(e.src==='主 Agent'&&e.dst===e.src?'全体':e.dst)+'</b>'+
    '<span class="fSnippet">'+esc(brief(e.kind==='work'?'接手任务 · '+human(e.text):human(e.text),78))+'</span></summary><div>'+(e.model?'<small>'+esc(modelName(e.model))+'</small>':'')+'<p>'+esc(e.text)+'</p></div></details>'
 }
 function task(k,n){
   return '<details class="fNode '+n.state+'" data-row="n'+k+'"><summary><span class="fOwner">'+icon(glyph[people.indexOf(names.indexOf(n.role))]||'case')+'<b>'+who(k,n)+'</b><em>'+stepNames[n.state]+'</em></span>'+
   '<small>'+esc(modelName(n.model||flow.models[n.role]))+'</small><span class="fSnippet">'+esc(n.task)+'</span></summary>'+
   '<p>'+esc(n.task)+(n.answer?'\n\n'+esc(human(n.answer)):'')+'</p></details>'
 }
 function draw(){
   progress()
   if(!enabled)return
   queueMicrotask(()=>{if(enabled)progressButton()})
   if(!ready){pane.innerHTML='<div class="paper flowHead">正在读取本项目的协同记录…</div>';return}
   if((!flow||editing)&&!active(historyList[0])){
     if(!state.models.length){pane.innerHTML='<div class="paper flowHead">正在读取可用模型…</div>';return}
     return setup()
   }
   if(!flow)return
   const f=flow,first=f.status==='design',key=first?(f.nodes.ui?'ui':'pm'):(f.blocked?'qa':'summary')
   const doc=f.nodes[key]
   if(pane.dataset.id!==f.id){
      pane.replaceChildren()
      pane.dataset.id=f.id
      eventView=0
      pane.classList.remove('allRows')
   }
   const focusedView=document.activeElement.closest('#eventFilter button')?.dataset.view
   const open=new Set([...pane.querySelectorAll('details[open]')].map(e=>e.dataset.row))
   const scroll=['fTasks','fEvents'].map(id=>$(id)?.scrollTop||0)
   const hist=historyList.length<2?'':'<select id="fHistory" aria-label="查看历次协同">'+historyList.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===f.id?'selected':'')+'>'+esc(dateLabel(x.created*1000)+' · '+brief(x.goal,15))+'</option>').join('')+'</select>'
   let action=''
   if(holding(f)){
     const blocked=f.blocked&&f.status==='accept'
     action='<div class="fGate"><div><h3>'+icon('check')+statusText(f)+'</h3><p>'+esc(human(decision(first&&f.build?f.nodes.pm.answer:doc.answer)))+'</p></div><div class="fButtons">'+btn('revise','退回修改')+(blocked?'':btn('approve',first?'审阅并批准':'审阅并验收','primary'))+'</div></div>'
     if(f.build&&f.status==='accept'&&!f.blocked&&!f.build.verified?.passed)action='<div class="fGate">尚未通过实测'+btn('revise','返回开发')+'</div>'
     if(f.pendingAsk)action='<div class="fGate"><p>'+esc(f.pendingAsk.role+' 向 '+f.pendingAsk.peer+' 询问：'+f.pendingAsk.text)+'</p>'+btn('consult','补发咨询','primary')+'</div>'
   }else if(f.status==='failed'){
     action='<div class="fGate"><p>'+esc(f.error)+'</p>'+(f.calls<24?btn('retry','核对并重试','primary'):'<b>已达本轮上限，请停止并重新发起。</b>')+'</div>'
   }else if(f.status==='done')action='<details class="fDoc" data-row="deliver" open><summary>已验收 · 主 Agent 交付稿</summary><p>'+esc(human(doc.answer))+'</p></details>'
   const extra=!current()?btn('latest','回到最新任务'):active(f)?btn('stop',holding(f)?'终止任务':'停止分派'):btn('create','新建协同','primary')
   pane.innerHTML='<section class="paper fOverview"><div class="flowHead"><h2>'+icon('compass')+'协同任务 <span class="fState">'+statusText(f)+'</span></h2><div class="fButtons">'+hist+extra+'</div></div>'+
     '<details class="fDoc fGoal" data-row="goal"><summary>'+esc(brief(f.goal.split('\n')[0],75))+'</summary><p>'+esc(f.goal)+'</p></details>'+
     buildPanel(f)+(f.reference||holding(f)?referenceRow(f.reference,holding(f)):'')+
     '<div class="fPath">'+['主 Agent 分工','方案审批','开发与测试','最终验收'].map((s,i)=>{
      const stage=f.status==='done'?4:f.status==='accept'?3:f.approved?2:first?1:0
      return '<span class="'+(i<stage?'passed':i===stage?'here':'')+'">'+(i<stage?'✓ ':i+1+' ')+s+'</span>'
     }).join('')+'<small>调用 '+f.calls+' / '+f.budget+' 次</small></div>'+action+'</section>'+
     '<section class="paper fColumn"><h3>'+icon('layers')+'岗位分工 <small>展开看成果</small><button class="fLink" data-flow="rows">'+(pane.classList.contains('allRows')?'收起':'全部 '+Object.keys(f.nodes).length+' 项')+'</button></h3><div id="fTasks">'+Object.entries(f.nodes).map(([k,n])=>task(k,n)).join('')+'</div></section>'+
     '<section class="paper fColumn logColumn"><h3>'+icon('chat')+'沟通与交接 <small>'+(alive?'实时同步':'正在重连')+' · 最新在上</small></h3>'+
     eventToolbar()+'<div id="fEvents">'+eventList(f.events)+'</div></section>'
   for(const e of pane.querySelectorAll('details'))if(open.has(e.dataset.row))e.open=true
   ;['fTasks','fEvents'].forEach((id,i)=>$(id).scrollTop=scroll[i])
   if(focusedView!==undefined)$('eventFilter').children[+focusedView]?.focus({preventScroll:true})
   if($('fHistory'))$('fHistory').onchange=e=>{selected=e.target.value;sync()}
   pane.dataset.state=f.blocked?'blocked':f.status
   $('flowLive').textContent=statusText(f)+'，'+f.events.at(-1).src+'，'+kind[f.events.at(-1).kind]
 }
 pane.onclick=e=>{
   const view=e.target.closest('#eventFilter button')
   if(view){
     eventView=Number(view.dataset.view)
     for(const b of view.parentElement.children)b.setAttribute('aria-pressed',b===view)
     $('fEvents').innerHTML=eventList(flow.events)
     $('fEvents').scrollTop=0
     return
   }
   const action=e.target.closest('button')?.dataset.flow
   if(!action||mutating)return
   if(['evidence','package','resumeBuild'].includes(action)){
     return api('buildOpen',{project:project,id:flow.id,rev:flow.rev,action}).then(r=>show(r.message)).catch(e=>show(e.message))
   }
   if(action==='reload'||action==='latest'){selected='';editing=false;return sync()}
   if(['chooseRef','viewRef','clearRef'].includes(action))return referencePicker(action)
   if(action==='rows'){pane.classList.toggle('allRows');return draw()}
   if(action==='new')return start()
   if(action==='create'){editing=true;return draw()}
   act(action)
 }
 $('openRuns').onclick=()=>{
   mode(true,true)
   if($('flowGoal'))jump('flowGoal')
   else pane.scrollIntoView({block:'start'})
 }
 $('openEvents').onclick=()=>{
   mode(true,true)
   if($('fEvents'))jump('eventFilter')
   else jump('flowGoal')
 }
 $('teamMode').onclick=()=>mode(true,true)
 $('manualMode').onclick=()=>{mode(false,true);window.scrollTo(0,0)}
 window.addEventListener('hashchange',()=>{
   if(location.hash==='#coop')mode(true)
   if(location.hash==='#manual')mode(false)
 })
 window.addEventListener('pageshow',()=>sync())
 mode(enabled);sync()
 return {sync,meter}
})()
