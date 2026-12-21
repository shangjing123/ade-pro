'use strict'
// The same parser handles the official weekly row in the extension and a Safari paste.
// Resolve the missing year only when a single valid next reset falls within a week.
function parseGeminiWeek(text,now=new Date()){
 const line=String(text).normalize('NFKC').replace(/\s+/g,' ').trim()
 const headings=line.match(/每周限额|每週上限|每週限額|weekly (?:usage )?limit\b/gi)
 if(headings?.length!==1)return null
 const body=line.slice(line.indexOf(headings[0])+headings[0].length).trim()
 const used=body.match(/^(?:已使用\s*(\d+(?:\.\d+)?)\s*%\s*)?(?:重置时间|重置時間|重設時間)\s*:?\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日\s*(上午|下午)?\s*(\d{1,2}):(\d{2})(?:\s*已使用\s*(\d+(?:\.\d+)?)\s*%)?$/)
 const en=body.match(/^(?:(\d+(?:\.\d+)?)\s*%\s*used\s+)?resets?(?: on)?\s*:?\s*([a-z]+)\s+(\d{1,2}),?\s+(?:at\s+)?(\d{1,2}):(\d{2})\s*(am|pm)?(?:\s+(\d+(?:\.\d+)?)\s*%\s*used)?$/i)
 const m=used||en
 if(!m||Boolean(m[1])===Boolean(m[m.length-1]))return null
 const percent=Number(m[1]||m[m.length-1])
 const month=used?Number(m[2])-1:'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(m[2].slice(0,3).toLowerCase())
 const day=Number(m[3]),min=Number(used?used[6]:en[5])
 const period=used?used[4]:en[6]
 let hour=Number(used?used[5]:en[4])
 if(period){
  if(hour<1||hour>12)return null
  hour=hour%12+(/^(下午|pm)$/i.test(period)?12:0)
 }
 if(percent>100||month<0||month>11||hour>23||min>59)return null
 for(const year of [now.getFullYear(),now.getFullYear()+1]){
  const reset=new Date(year,month,day,hour,min)
  if(reset.getMonth()===month&&reset.getDate()===day&&reset.getHours()===hour&&reset>now&&reset-now<=169*3600000)
   return {window:'weekly',used:percent,reset:reset.getTime()/1000}
 }
 return null
}

// Runs in an isolated world only on the usage page. Return no account name or email.
async function readGeminiUsage(){
 const at=location.href
 if(location.origin!=='https://gemini.google.com'||!/^\/(?:u\/\d+\/)?usage\/?$/.test(location.pathname))return null
 const deadline=Date.now()+9000
 while(Date.now()<deadline&&location.href===at){
  const accounts=new Set([...document.querySelectorAll('a[href^="https://accounts.google.com/SignOutOptions"]')]
   .map(a=>a.getAttribute('aria-label')?.match(/[\w.+%-]+@[\w.-]+/)?.[0].toLowerCase()).filter(Boolean))
  const rows=[...document.querySelectorAll('li,[role="listitem"]')].filter(el=>el.getClientRects().length&&
   /^(每周限额|每週限額|每週上限|weekly (?:usage )?limit\b)/i.test(el.innerText.trim()))
  if(accounts.size===1&&rows.length===1&&/[%％]/.test(rows[0].innerText)){
   const label=rows[0].innerText.trim()
   if(label.length>180)return null
   const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode([...accounts][0]))
   if(at!==location.href)return null
   const accountHash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
   return {accountHash,label,at:Date.now()/1000}
  }
  await new Promise(resolve=>setTimeout(resolve,300))
 }
 return null
}
