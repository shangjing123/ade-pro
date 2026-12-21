"""Local Codex discovery, conversation previews and explicit one-shot text requests."""
from contextlib import contextmanager
from pathlib import Path
import hashlib, json, os, re, select, shutil, subprocess, tempfile, time
from alma_bridge import STORE

CODEX = shutil.which("codex") or "/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex"

@contextmanager
def session(cwd):
    # Use only local, read-only app-server requests with the CLI's own sign-in.
    with subprocess.Popen([CODEX,"app-server","--listen","stdio://"],cwd=cwd,stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE,stderr=subprocess.DEVNULL) as proc:
        sequence=1
        def send(method,params,uid=None):
            obj=dict(method=method,params=params)
            if uid is not None: obj["id"]=uid
            proc.stdin.write(json.dumps(obj).encode()+b"\n")
            proc.stdin.flush()
        def wait(uid):
            end=time.monotonic()+24
            buf=bytearray()
            while time.monotonic()<end:
                if not select.select([proc.stdout],[],[],max(0,end-time.monotonic()))[0]: break
                data=os.read(proc.stdout.fileno(),65536)
                if not data: break
                buf.extend(data)
                if b"\n" not in data: continue
                while b"\n" in buf:
                    raw,buf=buf.split(b"\n",1)
                    msg=json.loads(raw)
                    if msg.get("id")==uid and "method" not in msg:
                        if "result" not in msg: raise ValueError("usage not available")
                        return msg["result"]
            raise TimeoutError("codex")
        try:
            send("initialize",{"clientInfo":{"name":"ade_usage","version":"1.0"}},1)
            wait(1)
            send("initialized",{})
            def request(name,params):
                nonlocal sequence
                sequence+=1
                assert name in {"thread/list","thread/read","account/rateLimits/read","model/list"}
                send(name,params,sequence)
                return wait(sequence)
            yield request
        finally:
            proc.stdin.close()
            proc.terminate()
            try: proc.wait(timeout=2)
            except subprocess.TimeoutExpired: proc.kill()

def models():
    choices={}
    with session(STORE) as request:
        args={"includeHidden":False}
        while True:
            page=request("model/list",args)
            for m in page["data"]:
                slug=m["model"]
                if not m.get("hidden") and re.fullmatch(r"[a-z0-9][-a-zA-Z0-9_.]{1,100}",slug):
                    choices[slug]=dict(id=slug,name=m.get("displayName") or slug,provider="codex")
            cursor=page.get("nextCursor")
            if not cursor or cursor==args.get("cursor"): break
            args["cursor"]=cursor
    if not choices: raise ValueError("Codex 暂无可选模型")
    return list(choices.values())

def answer(slug,prompt):
    # The model is allow-listed by catalog. Only the approved turn goes to stdin.
    with tempfile.TemporaryDirectory(prefix="ima-text-") as folder:
        output=Path(folder)/"answer.txt"
        args=[CODEX,"exec","--ignore-user-config","--ephemeral","--skip-git-repo-check",
              "--sandbox","read-only","--color","never","--model",slug,"-c",'web_search="disabled"']
        for option in ("shell_tool","unified_exec","apps","plugins","computer_use","image_generation","multi_agent"):
            args.extend(["-c","features."+option+"=false"])
        env={k:v for k,v in os.environ.items() if k not in ("CODEX_THREAD_ID","CODEX_SESSION_ID","CODEX_API_KEY","OPENAI_API_KEY")}
        proc=subprocess.run([*args,"-o",str(output),"-"],input=prompt,text=True,env=env,
                            cwd=folder,timeout=170,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        if proc.returncode==0 and output.is_file():
            result=output.read_text(encoding="utf-8").strip()
            if result: return dict(answer=result,model=slug,engine="Codex CLI")
        raise RuntimeError("本轮未获得 Codex 回复。请核对登录状态、模型和额度。原稿已保留。")

PREFIX="codex:"
UUID=r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}"

def record(row,archived=False):
    uid=row.get("id","")
    if not re.fullmatch(UUID,uid) or row.get("parentThreadId") or row.get("ephemeral"): return
    root=Path(row.get("cwd") or ".")
    return dict(id=PREFIX+uid,title=row.get("name") or ("未命名对话 · "+uid[:8]),
                group=root.name or "本机",project=hashlib.sha256(str(root).encode()).hexdigest()[:16],origin="Codex",archived=archived,
                updated=row.get("updatedAt",0))

def conversations():
    rows=[]
    with session(STORE) as request:
        for archived in (False,True):
            args=dict(limit=100,currentAccountOnly=True,useStateDbOnly=True,archived=archived,sortKey="updated_at")
            while True:
                page=request("thread/list",args)
                for value in page["data"]:
                    r=record(value,archived)
                    if r: rows.append(r)
                cursor=page.get("nextCursor")
                if not cursor or cursor==args.get('cursor'): break
                args["cursor"]=cursor
    return rows

def checked(request,reference):
    if not isinstance(reference,str) or not re.fullmatch(PREFIX+UUID,reference): raise ValueError("Codex 会话编号无效")
    uid=reference[len(PREFIX):]
    for archive in (False,True):
        page=request("thread/list",dict(includedThreadIds=[uid],currentAccountOnly=True,archived=archive,limit=1))
        for row in page["data"]:
            if row.get("id")==uid and record(row,archive): return record(row,archive)
    raise ValueError("未找到当前账号的本机 Codex 对话")

def public_text(turns):
    # Allow-list normal user text and final answers. Exclude tools, files, traces and intermediate text.
    items=[]
    for turn in turns:
        for item in turn.get("items",[]):
            if item.get("type")=="userMessage":
                text="\n".join(c["text"] for c in item.get("content",[]) if c.get("type")=="text" and c.get("text"))
                role="user"
            elif item.get("type")=="agentMessage" and item.get("phase")=="final_answer":
                text=item.get("text","")
                role="assistant"
            else: continue
            if text and text.strip(): items.append({"role":role,"text":text.strip()})
    return items

def context_for(reference):
    with session(STORE) as request:
        source=checked(request,reference)
        uid=source["id"][len(PREFIX):]
        thread=request("thread/read",dict(threadId=uid,includeTurns=True))["thread"]
        if thread.get("id")!=uid: raise ValueError("对话与选择不一致")
        texts=public_text(thread.get("turns",[]))
    return {"source":source,"items":texts,"total":len(texts),"truncated":False}

def open_chat(reference):
    with session(STORE) as request:
        source=checked(request,reference)
    subprocess.run(["/usr/bin/open","codex://threads/"+source["id"][len(PREFIX):]],check=True,timeout=10)
    return {"opened":True}
