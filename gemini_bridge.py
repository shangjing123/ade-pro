"""Gemini for Mac metadata plus a per-install, read-only Chrome companion."""
from pathlib import Path
import hashlib,hmac,json,os,re,secrets,sqlite3,subprocess,threading,time
from contextlib import closing
from alma_bridge import STORE
from local_vault import protect
from gemini_usage import usage as gemini_usage

ROOT=Path.home()/"Library/Caches/com.google.GeminiMacOS/Gemini"
PACKAGE=Path(__file__).resolve().parent/"gemini_reader"
INSTALL=STORE/"ADE Gemini"
ID=re.compile('[0-9a-f]{16}')
PREFIX='gemini:'
ERRORS={
 'offline':'请先在 Chrome 启用 ADE Gemini 连接，并打开已登录的 Gemini 网页。',
 'login':'请在 Chrome 中登录与 Mac 客户端相同的 Google 账号，再重试。',
 'empty':'暂未读到网页侧栏中的对话。请展开 Gemini 的近期对话后重试。',
 'mismatch':'网页与所选对话不匹配。请核对 Chrome 中的 Gemini 账号。',
 'missing':'没有读到这条对话的可见文字。请在 Chrome 打开原对话后重试。',
 'timeout':'等待 Gemini 网页超时，请检查网络和登录状态。',
 'multiple':'检测到多个 Gemini 账号，请在 Chrome 选定需要的账号，只保留该账号的 Gemini 标签页。'
}

def local_rows():
    results={}
    for user in ROOT.glob("user[0-9]*"):
        dbfile=user/"ChatInfo2.store"
        if user.is_symlink() or dbfile.is_symlink() or not dbfile.is_file():continue
        try:
            with closing(sqlite3.connect(dbfile.as_uri()+"?mode=ro",uri=True,timeout=1)) as db:
                # Explicit metadata allow-list. Do not read any encrypted field.
                rows=db.execute("""SELECT c.ZROBINCONVERSATIONID,c.ZLASTUPDATEDTIME,
                    (SELECT count(*) FROM ZCHATMESSAGESTOREDMODEL m WHERE m.ZCHATUUID=c.ZCHATUUID)
                    FROM ZCHATINFOSTOREDMODEL c WHERE length(c.ZROBINCONVERSATIONID)=18""")
                for ref,stamp,count in rows:
                    if not ref.startswith("c_") or not ID.fullmatch(ref[2:]) or not count:continue
                    uid=ref[2:]
                    updated=int(stamp or 0)+978307200
                    when=time.strftime('%Y/%m/%d %H:%M',time.localtime(updated))
                    results[uid]=dict(id=PREFIX+uid,group="Mac 客户端",origin="Gemini",messages=count,
                                      title=when+" · "+str(count)+" 条消息",updated=updated)
        except (OSError,ValueError,TypeError,sqlite3.Error): continue
    return results

def install():
    # Install the unpacked files in the private local application folder, never in a browser profile.
    INSTALL.mkdir(parents=True,exist_ok=True,mode=0o700)
    keyfile=STORE/"gemini.pair"
    if not keyfile.exists():
        with keyfile.open('x') as f:f.write(secrets.token_hex(32))
    key=keyfile.read_text().strip()
    for name in ('manifest.json','worker.js','reader.js','usage.js'):
        data=(PACKAGE/name).read_text().replace('__LOCAL_PAIR__',key)
        target=INSTALL/name
        if not target.exists() or target.read_text()!=data:target.write_text(data)
    return key

def signed(key,nonce,body):
    return hmac.new(key.encode(),(nonce+'\n'+body).encode(),hashlib.sha256).hexdigest()

def open_setup():
    install()
    subprocess.run(['/usr/bin/open',str(INSTALL)],timeout=6,check=True)
    return {'ready':True}

def open_web(ref=None):
    suffix=''
    if ref:
        if not isinstance(ref,str) or not ref.startswith(PREFIX) or not ID.fullmatch(ref[len(PREFIX):]):
            raise ValueError('请选择有效的 Gemini 对话。')
        suffix='/'+ref[len(PREFIX):]
    subprocess.run(['/usr/bin/open','-a','Google Chrome','https://gemini.google.com/app'+suffix],timeout=6,check=True)
    return {'opened':True}

def _protect(mode,data):
    return protect(mode, data, STORE/'gemini-local.key')

def _screen_records(rows):
    if not isinstance(rows,list) or not 0<len(rows)<=500:raise ValueError("未找到可用的对话。")
    result={}
    for row in rows:
        if not isinstance(row,dict):raise ValueError("对话格式无效。")
        uid=row.get('id')
        title=row.get('title')
        turns=row.get('items')
        if (not isinstance(uid,str) or not ID.fullmatch(uid) or uid in result or
            not isinstance(title,str) or not title.strip() or not isinstance(turns,list) or not turns):
            raise ValueError("对话缺少标题、唯一编号或正文。")
        items=[]
        for m in turns:
            if (not isinstance(m,dict) or m.get('role') not in ('user','assistant') or
                not isinstance(m.get('text'),str) or not m['text'].strip()):
                raise ValueError('仅接受网页中可见的用户输入和 Gemini 回答。')
            items.append(dict(role=m['role'],text=m['text'].strip()))
        result[uid]=dict(id=uid,title=title.strip()[:180],items=items,truncated=bool(row.get('truncated')))
    return result

class Bridge:
    def __init__(self):
        self.cond=threading.Condition()
        self.seen=0
        self.pending={}
        self.titles={}
        self.status=''
        self.last_sync=float("-inf")
        self.sync_guard=threading.Lock()
        self.saved={}
        self.saved_at=0
        self.restore_error=False
    def restore_browser(self):
        path=STORE/'gemini-local.gcm'
        if not path.is_file():return
        try:
            record=json.loads(_protect('load',path.read_bytes()))
            with self.cond:
                self.saved=_screen_records(record['rows'])
                self.saved_at=int(record['at'])
                self.restore_error=False
        except (OSError,subprocess.SubprocessError,ValueError,KeyError,TypeError):
            self.restore_error=True

    def save_browser(self,rows):
        incoming=_screen_records(rows)
        stamp=int(time.time())
        raw=json.dumps(dict(rows=list(incoming.values()),at=stamp),ensure_ascii=False).encode()
        with self.cond:
            encrypted=_protect('save',raw)
            tmp=STORE/('gemini-'+secrets.token_hex(8)+'.tmp')
            with open(tmp,'xb',opener=lambda n,f:os.open(n,f,0o600)) as out:
                out.write(encrypted)
            os.replace(tmp,STORE/'gemini-local.gcm')
            self.saved=incoming
            self.saved_at=stamp
            self.restore_error=False
        return dict(count=len(incoming),messages=sum(len(r["items"]) for r in incoming.values()))

    def online(self):
        return time.monotonic()-self.seen<32 and self.seen>0
    def listing(self):
        rows=local_rows()
        with self.cond:
            online=self.online()
            if not online:self.titles.clear()
            for n,(uid,title) in enumerate(self.titles.items()):
                if uid not in rows:
                    rows[uid]=dict(id=PREFIX+uid,origin='Gemini',group='Gemini 网页',updated=-n,messages=0)
                rows[uid].update(title=title,named=True)
            for i,(uid,item) in enumerate(self.saved.items()):
                if uid not in rows:rows[uid]=dict(id=PREFIX+uid,origin="Gemini",updated=-i)
                rows[uid].update(title=item['title'],named=True,saved=True,group="Gemini 网页",
                                 savedAt=self.saved_at,messages=len(item["items"]))
            return dict(threads=sorted(rows.values(),key=lambda r:(not r.get("saved"),-r["updated"])),online=online,
                        savedCount=len(self.saved),savedAt=self.saved_at,restoreError=self.restore_error,
                        named=len(self.titles),note=ERRORS.get(self.status,'') if online else ERRORS['offline'])
    def pull(self,seconds=14):
        with self.cond:
            self.seen=time.monotonic()
            self.cond.wait_for(lambda:any(not r['taken'] for r in self.pending.values()),timeout=seconds)
            self.seen=time.monotonic()
            for r in self.pending.values():
                if not r['taken']:
                    r['taken']=True
                    return r['task']
            return {}
    def finish(self,data):
        with self.cond:
            r=self.pending.get(data.get('request'))
            if r and r['taken'] and not r.get('result'):
                self.seen=time.monotonic()
                r['result']=data
                self.cond.notify_all()
    def ask(self,op,uid=None):
        with self.cond:
            if not self.online():raise ValueError(ERRORS['offline'])
            if len(self.pending)>=4:raise ValueError("Gemini 正在读取其他会话，请稍后重试。")
            key=secrets.token_hex(16)
            entry=dict(task=dict(request=key,op=op,id=uid),taken=False)
            self.pending[key]=entry
            self.cond.notify_all()
            try:
                if not self.cond.wait_for(lambda:'result' in entry,timeout=24):raise ValueError(ERRORS['timeout'])
                return entry['result']
            finally:self.pending.pop(key,None)
    def sync(self):
        with self.sync_guard:
            if self.online() and time.monotonic()-self.last_sync>=3:
                data=self.ask('list')
                titles={}
                for row in data.get('rows',[])[:500]:
                    uid=row.get('id','')
                    title=' '.join(str(row.get('title') or '').split())[:180]
                    if ID.fullmatch(uid) and title:titles[uid]=title
                with self.cond:
                    self.titles=titles
                    self.last_sync=time.monotonic()
                    self.status=data.get('error') or ('' if titles else 'empty')
        return self.listing()
    def preview(self,ref):
        source=next((t for t in self.listing()['threads'] if t['id']==ref),None)
        if not source:raise ValueError("所选 Gemini 对话已不在列表，请重新选择。")
        uid=ref[len(PREFIX):]
        with self.cond:
            if uid in self.saved and not (self.online() and uid in self.titles):
                item=self.saved[uid]
                return dict(source=source,items=item["items"],total=len(item['items']),truncated=item['truncated'],savedAt=self.saved_at)
        data=self.ask('preview',uid)
        if data.get('error'):raise ValueError(ERRORS.get(data['error'],ERRORS['missing']))
        if data.get('id')!=uid:raise ValueError(ERRORS['mismatch'])
        items=[]
        remain=160000
        truncated=bool(data.get('truncated'))
        for message in reversed(data.get('items',[])):
            role=message.get('role')
            text=message.get('text')
            if role not in ('user','assistant') or not isinstance(text,str) or not text.strip():continue
            if remain<=0:truncated=True;break
            text=text.strip()
            if len(text)>remain:truncated=True
            items.append(dict(role=role,text=text[-remain:]))
            remain-=len(text)
        if not items:raise ValueError(ERRORS['missing'])
        if data.get('title'):
            with self.cond:
                self.titles[uid]=source['title']=str(data['title'])[:180]
        return dict(source=source,items=items[::-1],total=len(items),truncated=truncated)
bridge=Bridge()
bridge.restore_browser()

# Validate both directions on loopback. The pairing key is unique per local install
# and is not a Google credential. The service never asks the browser for cookies.
_seen={}
_guard=threading.Lock()
def exchange(key,nonce,body,signature):
    if not re.fullmatch('[a-f0-9-]{36}',nonce) or not hmac.compare_digest(signed(key,nonce,body),signature):
        raise ValueError("未配对")
    now=time.monotonic()
    with _guard:
        for n in list(_seen):
            if now-_seen[n]>90:del _seen[n]
        if nonce in _seen:raise ValueError("重复请求")
        _seen[nonce]=now
    packet=json.loads(body)
    if packet.get("op")=="poll":result=bridge.pull()
    elif packet.get("op")=="usage":
        gemini_usage.save(packet,web=True)
        result={}
    elif packet.get("op")=="reply":
        bridge.finish(packet)
        result={}
    else:raise ValueError("不支持的操作")
    raw=json.dumps(result,separators=(',',':'))
    return raw,signed(key,'reply:'+nonce,raw)
