"""One local quota scheduler for all browser windows. Only weekly buckets leave this module."""
from datetime import datetime
from pathlib import Path
import json, os, re, shutil, subprocess, threading, time
from alma_bridge import STORE
from codex_bridge import models as codex_models
from weekly import read_codex, read_grok
from gemini_usage import usage as gemini_usage

MODEL = 'gemini-4-neon-medium'
# Prefer the user's standalone install. Its updater is independent of the signed Mac app.
STANDALONE=Path.home()/".gemini/bin/agy"
CLI = shutil.which("agy") or (str(STANDALONE) if os.access(STANDALONE,os.X_OK) else "/Applications/Gemini.app/Contents/Helpers/agy")
CACHE = STORE/"catalog.json"
state_lock=threading.RLock()
state={"codexModels":[],"models":[],"groups":[],"at":0,"modelsAt":0,"codex":None,"grok":None}
pending=set()
due={}
signal=threading.Event()
active=0
intervals={"codexModels":900,"models":900,"groups":45,"codex":45,"grok":2}
try:
    saved=json.loads(CACHE.read_text(encoding="utf-8"))
    state.update({k:saved[k] for k in ("models","groups","at","modelsAt")})
    for g in state["groups"]:
        g["buckets"]=[b for b in g['buckets'] if b.get("window")=="weekly"]
except (OSError,ValueError,KeyError,TypeError):
    pass

def parse_models(raw):
    models=[]
    for line in raw.splitlines():
        code, _, label=line.partition("\t")
        if label.strip() and re.fullmatch(r"[a-z0-9][-a-zA-Z0-9_.]{1,100}",code):
            models.append(dict(id=code,name=label.strip()))
    if not models: raise ValueError("no model list")
    return models

def parse_quota(raw):
    data=json.loads(raw)
    if data.get("status")!="SUCCESS": raise ValueError("no usage")
    result=[]
    for g in data["command"]["data"]["groups"]:
        buckets=[]
        for b in g["buckets"]:
            v=b.get("remaining_fraction")
            if b.get("window")=="weekly" and type(v) in (int,float) and 0<=v<=1:
                buckets.append(dict(window="weekly",left=round(v*100,2),reset=b.get("reset_time")))
        if buckets:
            result.append(dict(name=g["name"],description=g.get("description",""),buckets=buckets))
    if not result: raise ValueError("quota missing")
    return result

def fetch(kind):
    if kind=="codexModels": return codex_models()
    if kind=="codex": return read_codex(STORE)
    if kind=="grok": return read_grok()
    args=["usage","--json"] if kind=="groups" else ["models"]
    s=subprocess.run([CLI,*args],capture_output=True,text=True,timeout=35,cwd=STORE,check=True)
    return (parse_quota if kind=="groups" else parse_models)(s.stdout)

def next_check(kind,now,value):
    period=12 if active and kind in ("groups","codex") else intervals[kind]
    windows=([b for g in value for b in g["buckets"]] if kind=="groups" else
             [value] if kind=="codex" and value else [])
    for window in windows:
        if not window.get("reset"): continue
        try: delta=datetime.fromisoformat(window["reset"].replace("Z","+00:00")).timestamp()-now
        except (TypeError,ValueError,OverflowError,OSError): continue
        period=min(period,delta+.3 if delta>0 else 10)
    return now+period

def update(kind):
    try:
        value=fetch(kind)
        now=time.time()
        with state_lock:
            state[kind]=value
            state.pop(kind+"Error",None)
            due[kind]=min(due.get(kind,float("inf")),next_check(kind,now,value))
            if kind in ("groups","models"):
                state["at" if kind=="groups" else "modelsAt"]=int(now)
                p=CACHE.with_suffix(".tmp")
                p.write_text(json.dumps({k:state[k] for k in ("models","groups","at","modelsAt")}),encoding="utf-8")
                os.replace(p,CACHE)
    except (OSError,subprocess.SubprocessError,ValueError,KeyError,TypeError,AttributeError,OverflowError):
        with state_lock:
            if kind=="grok": state[kind]=None
            if kind=="codexModels": state[kind]=[]
            state[kind+"Error"]=True
            due[kind]=time.time()+min(20,intervals[kind])
    finally:
        with state_lock: pending.discard(kind)
        signal.set()

def schedule():
    while True:
        signal.clear()
        with state_lock:
            now=time.time()
            for kind in intervals:
                if kind in pending or due.get(kind,0)>now: continue
                pending.add(kind)
                due[kind]=float("inf")
                threading.Thread(target=update,args=(kind,),daemon=True).start()
        signal.wait(1)

def start_sync():
    threading.Thread(target=schedule,name="weekly-sync",daemon=True).start()

def activity(change,kind="groups"):
    # Keep a refresh queued if a job finishes during an in-flight fetch.
    global active
    with state_lock:
        active=max(0,active+change)
        due[kind]=0
    signal.set()

def catalog(refresh=False):
    with state_lock:
        if refresh:
            for kind in intervals: due[kind]=0
            signal.set()
        models=[]
        for entry in state["models"] or [{"id":MODEL,"name":"Gemini 4 Neon (Medium)"}]:
            name=entry["name"]
            series=re.sub(r" \((?:Low|Medium|High|XHigh)\)$","",name,flags=re.I)
            group=next((g["name"] for g in state["groups"] if series in g.get("description","").partition(":")[2].strip().split(", ")),None)
            models.append({**entry,"group":group,"provider":"agy"})
        known={m["id"] for m in models}
        models.extend(m for m in state["codexModels"] if m["id"] not in known)
        public={k:v for k,v in state.items() if k!="codexModels"}
        return {**public,"models":models,"refreshing":sorted(pending-{"grok"}),
                "geminiApp":gemini_usage.public()}

def model_provider(code):
    for m in catalog()["models"]:
        if m["id"]==code: return m.get("provider","agy")
    raise ValueError("模型当前不可用，请重新选择。")

def allowed_model(code):
    model_provider(code)
    return code
