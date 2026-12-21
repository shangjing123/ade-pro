'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const read=f=>fs.readFileSync(require('node:path').join(__dirname,f),'utf8')
const ctx={state:{groups:[{name:'Gemini Models',buckets:[{window:'weekly',left:37}]},
 {name:'Claude and GPT models',buckets:[{window:'weekly',left:18}]}],models:[{id:'gemini-a',provider:'agy',group:'Gemini Models'}]},Date}
vm.createContext(ctx)
const s=read('desk.js')
vm.runInContext(s.slice(s.indexOf('const modelName='),s.indexOf('function activityLine')),ctx)
const row=k=>ctx.rowSources().find(r=>r.key===k)
assert.ok(!row('gem').b,'Gemini Apps must not fall back to Antigravity')
ctx.state.geminiApp={weekly:{left:92,reset:new Date(Date.now()+180000).toISOString()}}
assert.equal(row('gem').b.left,92)
assert.equal(row('agy').b.left,37)
assert.equal(row('claude').b.left,18)
assert.equal(ctx.workRow('gemini-a'),'agy')
assert.equal(ctx.workRow('claude-sonnet-5-5-high'),'claude')
assert.equal(ctx.workRow('gpt-codex'),'codex')
assert.equal(ctx.workRow('grok'),'grok')
// Keep the percentages fixed and move only one reset past the other.
const resetAt=ms=>new Date(Date.now()+ms).toISOString()
const pair=()=>ctx.rowSources().map(r=>r.key).filter(k=>k==='grok'||k==='codex').join(',')
ctx.state.grok={left:80,reset:resetAt(3600000)}
ctx.state.codex={left:20,reset:resetAt(7200000)}
assert.equal(pair(),'grok,codex')
ctx.state.grok.reset=resetAt(10800000)
assert.equal(pair(),'codex,grok')
delete ctx.state.grok
delete ctx.state.codex

assert.equal(vm.runInContext("valid({left:87,reset:'2024-01-01T00:00:00Z'})",ctx),false)
vm.runInContext(read('gemini_reader/usage.js'),ctx)
const test=text=>ctx.parseGeminiWeek(text,new Date(2026,11,30,10,0))
const zh='每周限额\n重置时间：1月2日10:19\n已使用 33%'
const a=test('当前用量 已使用 1% 重置时间：11:00\n'+zh)
assert.equal(a.used,33)
assert.equal(a.reset,new Date(2027,0,2,10,19).getTime()/1000)
assert.equal(test('每周限额 已使用 0% 重置时间：1月2日10:19').used,0)
assert.equal(test('Weekly limit Resets Jan 2 at 6:20 PM 59% used').used,59)
const translated='每周限额 重置时间：12月20日下午6:29 已使用1%'
const parseTranslated=text=>ctx.parseGeminiWeek(text,new Date(2026,11,16,10,0))
assert.equal(parseTranslated(translated)?.reset,new Date(2026,11,20,18,29).getTime()/1000)
assert.equal(parseTranslated(translated).used,1)
for(const [clock,hour] of [['上午12',0],['下午12',12],['上午 6',6],['下午 6',18]]){
 assert.equal(parseTranslated(translated.replace('下午6',clock)).reset,new Date(2026,11,20,hour,29).getTime()/1000)
}
for(const invalid of ['下午0','上午13','下午18'])assert.equal(parseTranslated(translated.replace('下午6',invalid)),null)
for(const bad of ['当前用量 已使用 12% 重置时间：10:19',zh+zh,zh.replace('33%','101%'),zh.replace('1月2日','12月29日'),zh.replace('1月2日','1月9日'),zh.replace('已使用','剩余')])assert.equal(test(bad),null)
console.log('额度来源、任务归属、周限额解析与跨年重置检查通过')
async function verifyUsageReader(){
 const item=(text)=>({getClientRects:()=>[{}],innerText:text})
 const account=email=>({getAttribute:()=> 'Google 账号：示例 ('+email+')'})
 const crypto=require('node:crypto')
 const list=[item('当前用量\n已使用 7%\n重置时间：10:19'),item(zh)]
 const accounts=[account('sample@example.test'),account('sample@example.test')]
 Object.assign(ctx,{location:{origin:'https://gemini.google.com',pathname:'/u/2/usage',href:'https://gemini.google.com/u/2/usage'},
  crypto:crypto.webcrypto, TextEncoder,document:{querySelectorAll:s=>s.startsWith('a[')?accounts:list}})
 const sample=await ctx.readGeminiUsage()
 assert.equal(sample.accountHash,crypto.createHash('sha256').update('sample@example.test').digest('hex'))
 assert.equal(sample.label,zh)
 assert(!JSON.stringify(sample).includes('example.test'))
 ctx.location.pathname='/app'
 assert.equal(await ctx.readGeminiUsage(),null)
 console.log('用量页筛选、账号摘要与非用量页保护检查通过')
}
verifyUsageReader().catch(error=>{console.error(error);process.exitCode=1})
