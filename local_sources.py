"""Read-only adapters for this Mac's Antigravity conversation index and Grok Bot roster."""
from contextlib import closing
from pathlib import Path
import json,re,sqlite3
from weekly import GROK_ROOT
from codex_bridge import UUID

AG_ROOT=Path.home()/".gemini"
EDITION={"app":("antigravity","Antigravity"),"ide":("antigravity-ide","Antigravity IDE"),
         "cli":("antigravity-cli","Antigravity CLI")}

def bots(root=GROK_ROOT):
    # A primary Bot is resolved by Grok itself. A pin is not proof of primary status.
    if json.loads((root/"desktop-status.json").read_bytes()).get("signedIn") is not True:
        raise ValueError("Grok Bot 未登录")
    rosters=[]
    for file in (root/"sand-client-persistence").glob("*.blob"):
        try:
            if file.is_symlink() or not file.is_file() or file.stat().st_size>2000000: continue
            with file.open("rb") as f:
                first=f.read(160)
                if b'"rows":' not in first: continue
                rows=json.loads(first+f.read()).get("value",{}).get("rows")
            if not isinstance(rows,list): continue
            visible=[]
            for row in rows:
                if (row.get("viewerIsOwner") is not True or row.get("isGroup") is not False or
                    row.get("isRemovedFromSidebar") or row.get("isHiddenFromSidebar")): continue
                name=str(row.get("name") or "").strip()
                if name and re.fullmatch(UUID,row.get("id","")):
                    visible.append({"id":row["id"],"name":name[:120]})
            if visible: rosters.append(visible)
        except (OSError,ValueError,TypeError,AttributeError): continue
    if len(rosters)>1: raise ValueError("发现多个 Bot 列表，请在客户端核对当前账号。")
    return rosters[0] if rosters else []

def database(path):
    if path.is_symlink() or not path.is_file(): raise ValueError("对话文件不可用")
    # With WAL but no sidecars, macOS SQLite may otherwise need to create files.
    uri=path.as_uri()+"?mode=ro"
    if not Path(str(path)+"-wal").exists(): uri+="&immutable=1"
    return sqlite3.connect(uri,uri=True,timeout=1)

def conversations(root=AG_ROOT):
    rows=[]
    for edition,(folder,label) in EDITION.items():
        base=root/folder
        try:
            with closing(database(base/"conversation_summaries.db")) as db:
                q="""SELECT conversation_id,title,substr(preview,1,64),strftime('%s',last_modified_time)
                     FROM conversation_summaries WHERE coalesce(parent_conversation_id,'')=''
                     AND step_count>0 AND workspace_uris NOT LIKE '%ima-review-%'"""
                for uid,title,snippet,updated in db.execute(q):
                    if not re.fullmatch(UUID,uid) or not (base/"conversations"/(uid+".db")).is_file(): continue
                    text=title.strip() or " ".join(snippet.split()) or "对话 "+uid[:8]
                    rows.append(dict(id="agy:"+edition+":"+uid,origin="Antigravity",group=label,
                                     title=text,updated=int(updated or 0)))
        except (sqlite3.Error,ValueError,TypeError,OSError): continue
    return sorted(rows,key=lambda x:-x["updated"])

def fields(data):
    """Iterate length-delimited protobuf fields. Do not interpret unknown fields."""
    pos=0
    def number():
        nonlocal pos
        value=0
        for shift in range(0,64,7):
            if pos>=len(data): break
            byte=data[pos];pos+=1
            value|=(byte&127)<<shift
            if byte<128: return value
        raise ValueError("数据格式不支持")
    while pos<len(data):
        tag=number()
        wire=tag&7
        if not tag>>3: raise ValueError("格式未知")
        if wire==0: number();continue
        if wire in (1,5): pos+=8 if wire==1 else 4;continue
        if wire!=2: raise ValueError("数据格式不支持")
        size=number()
        if pos+size>len(data): raise ValueError("记录不完整")
        yield tag>>3,data[pos:pos+size]
        pos+=size

def visible_text(kind,data):
    # Only user input and the rendered response, never agent traces, tool data or attachments.
    if kind not in (14,15) or not data: return
    outer,inner=(19,2) if kind==14 else (20,8)
    try:
        contents=next(v for key,v in fields(data) if key==outer)
        text=next(v for key,v in fields(contents) if key==inner).decode("utf-8").strip()
        if text and all(ord(c)>=32 or c in "\r\n\t" for c in text):
            return dict(role="user" if kind==14 else "assistant",text=text)
    except (StopIteration,ValueError): return

def preview(ref,root=AG_ROOT):
    entry=next((x for x in conversations(root) if x["id"]==ref),None)
    if not entry: raise ValueError("该 Antigravity 对话已不可用，请重新选择。")
    _,edition,uid=ref.split(":")
    file=root/EDITION[edition][0]/"conversations"/(uid+".db")
    remain=160000
    items=[]
    truncated=False
    with closing(database(file)) as db:
        sql="""SELECT step_type,step_payload FROM steps WHERE status=3 AND step_format=0
               AND step_type IN (14,15) AND length(step_payload)<=4000000 ORDER BY idx DESC"""
        for kind,data in db.execute(sql):
            item=visible_text(kind,data)
            if not item: continue
            if len(item["text"])>remain:
                truncated=True
                if remain>0: items.append({**item,"text":item["text"][-remain:]})
                break
            items.append(item)
            remain-=len(item["text"])
    if not items: raise ValueError("当前对话没有可读取的可见文字，请手动粘贴。")
    return {"source":entry,"items":items[::-1],"total":len(items),"truncated":truncated}
