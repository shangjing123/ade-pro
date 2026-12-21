'use strict'
importScripts('reader.js','usage.js')
const endpoint='http://127.0.0.1:47635/gemini-link'
const web='https://gemini.google.com'
const encoder=new TextEncoder()
const key=crypto.subtle.importKey('raw',encoder.encode('__LOCAL_PAIR__'),{name:'HMAC',hash:'SHA-256'},false,['sign'])
async function sign(nonce,body){
 const bytes=await crypto.subtle.sign('HMAC',await key,encoder.encode(nonce+'\n'+body))
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
async function exchange(packet){
 const nonce=crypto.randomUUID()
 const body=JSON.stringify(packet)
 const signature=await sign(nonce,body)
 const res=await fetch(endpoint,{method:'POST',cache:'no-store',redirect:'error',credentials:'omit',
  headers:{'Content-Type':'application/json','X-ADE-Nonce':nonce,'X-ADE-Signature':signature},
  body,signal:AbortSignal.timeout(21000)})
 if(!res.ok)throw Error('offline')
 const raw=await res.text()
 if(res.headers.get('X-ADE-Signature')!==await sign('reply:'+nonce,raw))throw Error('unpaired')
 return JSON.parse(raw)
}
async function findTabs(){
 const tabs=await chrome.tabs.query({url:web+'/*'})
 return tabs.filter(tab=>!tab.incognito&&tab.url&&/^\/(?:u\/\d+\/)?app(?:\/|$)/.test(new URL(tab.url).pathname))
}
async function processRequest(task){
 if(task.op==='usage')return requestUsage()
 const listing=task.op==='list'
 if(!listing&&(task.op!=='preview'||!(/^[a-f0-9]{16}$/).test(task.id)))return {error:'mismatch'}
 const tabs=await findTabs()
 const accounts=new Set(tabs.map(tab=>new URL(tab.url).pathname.match(/^\/u\/(\d+)\//)?.[1]||'0'))
 if(accounts.size>1)return {error:'multiple'}
 const home=tabs[0]?.url?new URL(tabs[0].url).pathname.match(/^(\/(?:u\/\d+\/)?app)/)[1]:'/app'
 const path=home+(listing?'':'/'+task.id)
 let tab=listing?tabs[0]:tabs.find(t=>new URL(t.url).pathname.replace(/\/$/,'')===path)
 let transient=false
 if(!tab){
  tab=await chrome.tabs.create({url:web+path,active:false})
  transient=!listing
 }
 try{
  const end=Date.now()+7200
  while(Date.now()<end){
   const current=await chrome.tabs.get(tab.id)
   if(current.status==='complete'&&current.url?.startsWith(web+'/')){
    const [out]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:readGemini,args:[task.op,task.id]})
    return out?.result||{error:'missing'}
   }
   await new Promise(resolve=>setTimeout(resolve,280))
  }
  return {error:'login'}
 }finally{
  if(transient){
   const current=await chrome.tabs.get(tab.id).catch(()=>null)
   if(current&&!current.active&&current.url===web+path)await chrome.tabs.remove(tab.id).catch(()=>{})
  }
 }
}
let running=false
async function listen(){
 if(running)return
 running=true
 try{
  for(;;){
   const task=await exchange({op:'poll'})
   if(!task.request)continue
   const reply=await processRequest(task).catch(()=>({error:'missing'}))
   await exchange({...reply,request:task.request,op:'reply'})
  }
 }catch{/* ADE is closed or restarting. The next alarm reconnects. */}
 finally{running=false}
}
async function start(){
 await chrome.alarms.create('ade',{periodInMinutes:.5})
 listen()
}
chrome.runtime.onInstalled.addListener(start)
chrome.runtime.onStartup.addListener(start)
chrome.alarms.onAlarm.addListener(alarm=>{if(alarm.name==='ade')listen()})
chrome.action.onClicked.addListener(async()=>{
 listen()
 const tabs=await findTabs()
 if(tabs.length)await chrome.tabs.update(tabs[0].id,{active:true})
 else await chrome.tabs.create({url:web+'/app'})
})

// A new page load provides a fresh snapshot. Never refresh an existing user tab,
// scrape the conversation sidebar, or treat cached readings as live measurements.
function usagePage(tab){
 if(!tab?.url||tab.incognito||!tab.url.startsWith(web+'/'))return false
 return /^\/(?:u\/\d+\/)?usage\/?$/.test(new URL(tab.url).pathname)
}
async function fetchUsage(tabId){
 const [out]=await chrome.scripting.executeScript({target:{tabId},func:readGeminiUsage})
 const sample=out?.result
 const week=sample&&parseGeminiWeek(sample.label)
 if(!week)return {error:'missing'}
 return {...week,accountHash:sample.accountHash,at:sample.at}
}
let requestedTab=null
chrome.tabs.onUpdated.addListener(async(id,change,tab)=>{
 if(change.status!=='complete'||id===requestedTab||!usagePage(tab))return
 try{
  const sample=await fetchUsage(id)
  if(!sample.error)await exchange({...sample,op:'usage'})
 }catch{/* Not paired, different account, or ADE closed. No retries with stale data. */}
})
async function requestUsage(){
 const pages=(await chrome.tabs.query({url:web+'/*'})).filter(usagePage)
 if(pages.length>1)return {error:'multiple'}
 const url=pages.length?pages[0].url:web+'/usage'
 const tab=await chrome.tabs.create({url,active:false})
 requestedTab=tab.id
 try{
  const deadline=Date.now()+10500
  while(Date.now()<deadline){
   const fresh=await chrome.tabs.get(tab.id)
   if(fresh.status==='complete'&&usagePage(fresh))return await fetchUsage(tab.id)
   await new Promise(resolve=>setTimeout(resolve,300))
  }
  return {error:'login'}
 }finally{
  const fresh=await chrome.tabs.get(tab.id).catch(()=>null)
  if(fresh&&!fresh.active&&usagePage(fresh))await chrome.tabs.remove(tab.id).catch(()=>{})
  requestedTab=null
 }
}
