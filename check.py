"""Read-only checks for the local desk. Does not send a model prompt or print credentials."""
import json, re, sys, urllib.error, urllib.request
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from alma_bridge import binding, BEGIN, END
from app import BASE, KEY, get_request, invoke
from launch import healthy
from team import DOCS, LABELS, request_text
from catalog import parse_quota, allowed_model
from unittest.mock import patch

assert healthy(), "请先启动本机连接"
ids=set()
for module in LABELS:
    tid,model,busy=binding(module)
    assert tid not in ids and model
    ids.add(tid)
    print(module, "运行中" if busy else "已就绪")
assert len(ids)==11

# A substituted native default must never change an explicit per-turn selection.
for code in ["gemini-4-neon-low","claude-sonnet-5-5-low","claude-opus-5-5-low","gpt-6.3-astra"]:
    marked=BEGIN+"\n〔ADE 模型 "+code+"〕\n本次\n"+END
    assert get_request([dict(role="user",content="旧草稿"),dict(role="assistant",content="旧回复"),
                        dict(role="user",content=[dict(type="text",text=marked)])])==(code,"本次")
assert get_request([dict(role="user",content=BEGIN+"本次"+END)])==(None,"本次")
assert get_request([dict(role="user",content="普通文字")])==(None,"用户\n普通文字")
p=dict(module="主 Agent",op="talk",instruction="本轮请求",context="仅此片段")
assert request_text(p).count("仅此片段")==1
assert "仅此片段" not in request_text({**p,"context":""})
with patch('catalog.catalog',return_value={"models":[{"id":"model-ok"}]}):
    try: allowed_model("no-such-model")
    except ValueError: pass
    else: raise AssertionError("不应回退到默认模型")
    assert allowed_model("model-ok")=="model-ok"
# A Codex choice must reach Codex. A Grok draft or a screenshot must not.
from team import handle
from local_sources import visible_text
from codex_bridge import record
with patch("catalog.catalog",return_value={"models":[{"id":"gpt-test","provider":"codex"}]}), patch("codex_bridge.answer") as run:
    invoke(dict(model="gpt-test",message="测试"))
    assert run.call_args.args[0]=="gpt-test" and run.call_args.args[1].endswith("测试")
    for req in [dict(model="gpt-test",op="visual"),dict(model="grok",message="测试")]:
        try: invoke(req)
        except ValueError: pass
        else: raise AssertionError("不得自动替换调用目标")
    assert handle({**p,"cmd":"grokDraft"})["text"]==request_text(p)
    assert run.call_count==1
# Parse display fields only, even if non-display fields are present alongside them.
assert visible_text(14,bytes.fromhex("9a010412026869"))==dict(role="user",text="hi")
assert visible_text(15,bytes.fromhex("a201081a026e6f42026f6b"))==dict(role="assistant",text="ok")
assert not visible_text(15,bytes.fromhex("a201041a026e6f"))
assert not visible_text(15,b"bad")
assert not visible_text(132,bytes.fromhex("a2010442026f6b"))
a,b=[record(dict(id="a"*8+"-aaaa-aaaa-aaaa-"+"a"*12,cwd=path)) for path in ("/a/desk","/b/desk")]
assert a["project"]!=b["project"] and a["group"]==b["group"]
quick=dict(name="示例",buckets=[dict(window="5h",remaining_fraction=0),dict(window="weekly",remaining_fraction=.758)])
buckets=parse_quota(json.dumps(dict(status="SUCCESS",command={"data":{"groups":[quick]}})))[0]["buckets"]
assert len(buckets)==1 and buckets[0]==dict(window="weekly",left=75.8,reset=None)
from weekly import grok_weekly,codex_weekly
from codex_bridge import public_text
quota=codex_weekly({"rateLimitsByLimitId":{"codex":{"primary":{"windowDurationMins":300,"usedPercent":4},
                                                        "secondary":{"windowDurationMins":10080,"usedPercent":21}}}})
assert quota["left"]==79 and quota["reset"] is None
grok={"value":{"kind":"present","expiresAtMs":900000,"reading":{"readAtMs":100000,
 "usage":{"isSandTrial":False,"isTeamSeat":False,"hasNonZeroIncludedLimit":True,"nextResetMs":700000,"percentUsed":0}}}}
assert grok_weekly(grok,150)["left"]==100 and grok_weekly(grok,701) is None
grok["value"]["reading"]["usage"]["isSandTrial"]=True
assert grok_weekly(grok,150) is None
items=[{"type":"userMessage","content":[{"type":"text","text":"可读问题"},{"type":"image","url":"忽略"}]},
       {"type":"agentMessage","phase":"commentary","text":"忽略"},
       {"type":"commandExecution","text":"忽略"},{"type":"agentMessage","phase":"final_answer","text":"可读答案"}]
assert [i['text'] for i in public_text([dict(items=items)])]==["可读问题","可读答案"]
review=request_text(dict(module="产品经理",op="talk",instruction="审阅",context="材料"*12000,guidance="产品标准"))
assert "产品标准" in review and review.count("材料")==12000

opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
html=opener.open(BASE+"/",timeout=3).read().decode()
assert all(label in html for label in DOCS)
assert KEY not in html and "作业" not in html and "__IMA_TOKEN__" not in html
for path in ["/team.css","/desk.js","/pm.css","/pm.js","/collab.css","/collab.js","/memory.js"]:
    assert opener.open(BASE+path,timeout=3).read()
for suffix in ["/v1/models","/assist","/team","/watch"]:
    try: opener.open(BASE+suffix,data=None if suffix.endswith("models") else b"{}",timeout=2)
    except urllib.error.HTTPError as exc: assert exc.code in [403,404]
    else: raise AssertionError(suffix)
token=re.search(r'name="ima" content="([^"]+)"',html)[1]
def api(cmd):
    req=urllib.request.Request(BASE+"/team",data=json.dumps({"cmd":cmd}).encode(),headers={
        "Origin":BASE,"X-IMA-Token":token,"Content-Type":"application/json"})
    with opener.open(req,timeout=20) as response:
        return json.load(response)
assert ids.issubset({t["id"] for t in api("threads")["threads"]})
sources=api("codexThreads")["threads"]
assert all("items" not in s and "preview" not in s and s["origin"]=="Codex" for s in sources)
print("可选本机 Codex 对话",len(sources))
info=api("catalog")
assert all(b["window"]=="weekly" for g in info["groups"] for b in g["buckets"])
assert info["models"] and all(m["provider"] in ("agy","codex") for m in info["models"])
assert len(set(m["id"] for m in info["models"]))==len(info["models"])
assert all(s.get('project') for s in sources)
gem=api("geminiThreads")
assert all(re.fullmatch('gemini:[a-f0-9]{16}',row['id']) and row['origin']=='Gemini' and
           'items' not in row and 'text' not in row for row in gem['threads'])
print('Gemini 本机对话',sum(1 for row in gem['threads'] if row.get('messages') and not row.get('saved')), '扩展已连接' if gem['online'] else '扩展未连接')
print('Gemini 内置浏览器已保存对话',gem.get('savedCount',0))
assert not gem.get('restoreError')
ag=api("agyThreads")["threads"]
assert all(t["id"].startswith("agy:") and "items" not in t for t in ag)
print("Antigravity 可选对话",len(ag))
assert 'id="modelMenu"' in html
print("11 个独立会话、模型转发、引用范围、额度解析和访问控制核对通过")
print("本机可选模型与档位",len(info["models"]),"共享额度组",len(info['groups']))
