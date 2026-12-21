// Executed in an isolated world on gemini.google.com, only after an ADE request.
// No storage, cookies, network requests, page globals, clicks or form access.
async function readGemini(op,expected){
 const at=location.href
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const chatId=url=>{
  const u=new URL(url,location.origin)
  return u.origin==='https://gemini.google.com'?u.pathname.match(/^\/(?:u\/\d+\/)?app\/([a-f0-9]{16})\/?$/)?.[1]:null
 }
 if(location.origin!=='https://gemini.google.com')return {error:'login'}
 const index=()=>{
  const rows=new Map()
  for(const a of document.querySelectorAll('a[href*="/app/"]')){
   if(a.closest('article section[aria-label],model-response,user-query,message-content,.markdown,[role="article"],.query-text'))continue
   const id=chatId(a.href)
   if(!id||rows.has(id))continue
   const title=(a.querySelector('.conversation-title,[data-test-id="conversation-title"],[class*="conversation-title"]')?.innerText||a.innerText||a.getAttribute('aria-label')||a.title||a.textContent||'').trim().replace(/\s+/g,' ')
   if(title)rows.set(id,title.slice(0,180))
   if(rows.size>=500)break
  }
  return Array.from(rows,([id,title])=>({id,title}))
 }
 const transcript=()=>{
  const items=[]
  const question='user-query,[data-test-id="user-query"],[data-message-author-role="user"]'
  const answer='model-response,[data-test-id="model-response"],[data-message-author-role="assistant"]'
  const both=question+','+answer
  const skip='button,svg,script,style,noscript,[hidden],[aria-hidden="true"],[role="button"],[role="toolbar"],model-thoughts,.thoughts,.thinking-panel,thinking-panel,thoughts-container,source-footnote,mat-icon'
  // The current site labels each side of a turn as a section, incl. subsequent turn numbers.
  const turns=Array.from(document.querySelectorAll('article section[aria-label]')).filter(el=>
    /^(?:你|您|You|Gemini)(?:$|（第 \d+ 轮）| \(turn \d+\))/i.test(el.getAttribute('aria-label')))
  const blocks=turns.length?turns:document.querySelectorAll(both)
  for(const row of blocks){
   if(row.parentElement?.closest(both)||row.closest('aside,nav,[aria-hidden="true"],[hidden]'))continue
   const user=turns.length?!/^Gemini/i.test(row.getAttribute('aria-label')):row.matches(question)
   const options=user?['.query-text','[data-test-id="user-query-text"]','user-query-content']:
    ['message-content','.model-response-text','.markdown','.response-content']
   let parts=[]
   for(const selector of options){
    parts=Array.from(row.querySelectorAll(selector)).filter(el=>!el.closest(skip)&&!el.parentElement.closest(selector))
    if(parts.length)break
   }
   if(!parts.length&&(turns.length||user||row.hasAttribute('data-message-author-role')))parts=[row]
   const text=parts.map(el=>{
    const copy=el.cloneNode(true)
    for(const bad of copy.querySelectorAll(skip))bad.remove()
    for(const tag of copy.querySelectorAll('br,p,pre,li,tr,h1,h2,h3,h4,div.query-text-line'))tag.append('\n')
    return copy.textContent.replace(/\n{3,}/g,'\n\n').trim()
   }).filter(Boolean).join('\n')
   if(text)items.push({role:user?'user':'assistant',text})
  }
  return items
 }
 let last='',stable=0
 const deadline=Date.now()+12500
 do{
  if(at!==location.href)return {error:'mismatch'}
  if(op==='preview'&&chatId(at)!==expected)return {error:'mismatch'}
  const rows=index()
  if(op==='list'&&rows.length)return {rows}
  if(op==='preview'){
   const items=transcript()
   if(items.length){
    const snap=JSON.stringify(items)
    if(last===snap)stable++
    else{last=snap;stable=0}
    if(stable>=3){
     const title=rows.find(row=>row.id===expected)?.title||''
     let room=160000,kept=[]
     for(let i=items.length-1;i>=0&&room>0;i--){
      kept.unshift({role:items[i].role,text:items[i].text.slice(-room)})
      room-=items[i].text.length
     }
     return {id:expected,title,items:kept,truncated:room<0||kept.length!==items.length}
    }
   }
  }
  if(!rows.length&&document.querySelector('a[href^="https://accounts.google.com/ServiceLogin"]'))return {error:'login'}
  await pause(320)
 }while(Date.now()<deadline)
 return {error:op==='list'?'empty':'missing'}
}
