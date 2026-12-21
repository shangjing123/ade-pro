"""Per-module routing through Alma's bundled CLI. Only the project model is selected."""
import json, re, secrets
from pathlib import Path
import subprocess
import threading
import contextvars
active_turn=contextvars.ContextVar("ade_turn",default=None)

def report_error(error):
    tag=active_turn.get()
    if tag:
        with _pending_lock:
            if tag in _pending:_pending[tag][4]=str(error)[:230]


R = Path("/Applications/Alma.app/Contents/Resources/alma-server/resources")
STORE = Path.home() / "Library/Application Support/ima-AI-Desktop-Pro"
CONFIG = STORE / "alma.json"
LOCKS = {}
BEGIN = "〔ima 本次输入〕"
END = "〔本次输入结束〕"
LINK = "〔ADE 交接 "
_pending = {}
_pending_lock = threading.Lock()

def resolve_turn(value):
    """Only a currently running, matching ADE turn can receive its approved memory."""
    model,body = split_route(value)
    if not body.startswith(LINK): return model,body
    tag,_,body = body.partition("\n")
    with _pending_lock:
        entry = _pending.get(tag)
        if not entry or entry[:2]!=[model,body]:
            raise ValueError("本轮记忆交接已过期或输入发生变化。请从 ADE 重新提交。")
        entry[3]=True
        active_turn.set(tag)
        return model,entry[2]+body

def split_route(message):
    tag, sep, rest = message.partition("\n")
    match = re.fullmatch(r"〔ADE 模型 ([a-z0-9][-a-zA-Z0-9_.]{1,100})〕",tag)
    if match and sep: return match[1],rest
    return None,message

def alma(*args, text=None, timeout=15):
    try:
        proc = subprocess.run([R/"bun/bun", R/"cli/alma", *args], input=text,
                             stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=timeout)
        if proc.returncode:
            raise RuntimeError({"info":"Alma 会话状态读取失败。","send":"Alma 未能提交任务，请检查本机连接。","wait":"Alma 未取得回复，任务已暂停，未自动重发。"}.get(args[1] if len(args)>1 else "", "Alma 连接失败。请检查本机服务。"))
        return proc.stdout
    except OSError:
        raise RuntimeError("无法启动 Alma 命令行。请核对 Alma 安装路径。") from None

def binding(module):
    if not CONFIG.is_file():
        raise RuntimeError("本机缺少 Alma 项目绑定。请检查安装记录。")
    cfg = json.loads(CONFIG.read_text())
    thread = cfg["threads"][module]
    meta = json.loads(alma("thread","info",thread,"--json"))
    if meta.get("workspaceId") != cfg["project"] or meta.get("archived") or meta.get("id") != thread:
        raise RuntimeError("该会话不在已绑定的 Alma 项目中。请检查会话是否已被移动或归档。")
    return thread,cfg["model"],meta.get("isGenerating",False)

def open_module(module):
    thread,_,_=binding(module)
    alma("ref","open","alma://thread/"+thread)
    subprocess.run(["/usr/bin/open","/Applications/Alma.app"],check=True)
    return {"answer":"已请求打开 Alma 会话"}

def submit(module,message,selection=None,extra=""):
    guard=LOCKS.setdefault(module,threading.Lock())
    if not guard.acquire(False):
        raise RuntimeError("本模块正在生成，请等上一轮结束。")
    tag=None
    try:
        thread,model,busy=binding(module)
        if selection:
            model=model.split(":",1)[0]+":"+selection
        if busy: raise RuntimeError("此会话还在生成，请稍后再试。")
        if len(message)>64000: raise ValueError("单次资料过长，请按章节分段提交。")
        if BEGIN in message or END in message: raise ValueError("材料中含有本机请求标记，请去掉后再试。")
        # Alma can substitute its saved provider default even with --model.
        # Preserve the explicit route within this turn, independent of the saved default.
        selected=model.split(":",1)[-1]
        body=message
        if extra:
            tag=LINK+secrets.token_hex(20)+"〕"
            with _pending_lock:
                _pending[tag]=[selected,message.rstrip(),extra,False,""]
            body=tag+"\n"+message
        outbound=BEGIN+"\n〔ADE 模型 "+selected+"〕\n"+body+"\n"+END
        alma("thread","send",thread,"--model",model,"--file","-",text=outbound,timeout=25)
        result=json.loads(alma("thread","wait",thread,"--timeout","510s","--interval","1s","--json",timeout=525))[0]
        answer=(result.get("reply") or {}).get("text","").strip()
        if result.get("id")!=thread or result.get("state")!="done" or not answer:
            raise RuntimeError("未取得对应回复。请先在 Alma 中查本轮状态，避免重复提交。")
        if tag and not _pending[tag][3]:
            raise RuntimeError("本轮没有确认记忆已交接，请在 Alma 核对回复。")
        return {"answer":answer,"engine":"Alma","model":model.split(":")[-1]}
    except (RuntimeError,subprocess.TimeoutExpired) as exc:
        with _pending_lock: reason=_pending.get(tag,[None]*5)[4]
        if reason:raise RuntimeError(reason) from None
        if isinstance(exc,subprocess.TimeoutExpired):raise RuntimeError('Alma 等待超时，尚未确认结果。请先核对，避免重复提交。') from None
        raise
    finally:
        if tag:
            with _pending_lock:_pending.pop(tag,None)
        guard.release()


def conversations():
    cfg=json.loads(CONFIG.read_text())
    bound={v:k for k,v in cfg["threads"].items()}
    rows=json.loads(alma("threads","--all","--json"))
    return [{"id":r["id"],"title":r.get("title") or "未命名会话","group":(r.get("group") or {}).get("name") or "本机 Alma",
             "updated":r.get("updatedAt",""),"module":bound.get(r["id"]),"archived":bool(r.get("archived"))}
            for r in rows if r.get("id") and not r.get("parentThreadId")]

def context_for(uid):
    # Only fetch a selected thread, never index or pre-read all chat histories.
    record=next((r for r in conversations() if uid==r["id"]),None)
    if not record: raise ValueError("未找到该本机会话，请重新选择。")
    def page(offset):
        return json.loads(alma("thread","messages",uid,"12","--offset",str(offset),"--full","--json"))
    data=page(0)
    if data["total"]>12: data=page(data["total"]-12)
    items=[]
    for row in data["messages"]:
        m=row.get("message",{})
        if m.get("role") not in ("user","assistant"): continue
        value="\n".join(t["text"] for t in m.get("parts",[]) if t.get("type")=="text" and t.get("text")).strip()
        if BEGIN in value and END in value:
            value=value.rsplit(BEGIN,1)[1].split(END,1)[0].strip()
            _,value=split_route(value)
            if value.startswith(LINK):value=value.partition("\n")[2]
            value=value.split("〔引用结束〕")[-1].strip()
            if value.startswith("当前职责或模块为「") and "\n我的要求\n" in value:
                value=value.partition("\n我的要求\n")[2].removesuffix("\n资料与草稿").strip()
        if value: items.append({"role":m["role"],"text":value,"id":row["id"]})
    remaining=12000
    clipped=[]
    for x in reversed(items):
        if remaining<=0: break
        clipped.append({**x,"text":x["text"][-remaining:]})
        remaining-=len(x["text"])
    return {"source":record,"items":list(reversed(clipped)),"total":data["total"],"truncated":remaining<0 or data["total"]>12}
