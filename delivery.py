"""Local runners for the versioned ADE workspaces. No shell supplied by the model."""
from pathlib import Path
import functools, http.server, json, re, shutil, socket, subprocess, tempfile, threading, time, urllib.request, urllib.parse, zipfile
import forge, urllib.error

import os
STUDIO=Path(os.getenv('ADE_STUDIO', str(Path.home()/'ADE-Studio'))).expanduser()
DEPS=Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies'
NODE=DEPS/'node/bin/node'
if not NODE.is_file() and shutil.which('node'): NODE=Path(shutil.which('node'))
PYTHON=STUDIO/'.venv/bin/python'
MODULES=STUDIO/'frontend/node_modules'
PLAY=Path(__file__).resolve().parent/'node_modules/playwright-core/package.json'
if not PLAY.exists(): PLAY=STUDIO/'.tools/node_modules/@playwright/cli/package.json'
TEST=Path(__file__).with_name('verify_project.cjs')
HTTP=urllib.request.build_opener(urllib.request.ProxyHandler({}))
LOCK=threading.RLock()
SERVERS={}

def preflight(kind):
    required=[NODE,PLAY,Path('/Applications/Google Chrome.app')]
    if kind=='soul':required+=[PYTHON,MODULES/'next/dist/bin/next',Path('/usr/bin/sandbox-exec')]
    for p in required:
        if not p.exists():raise ValueError('本机缺少运行依赖 '+p.name+'，尚未派发。')

def port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        return sock.getsockname()[1]

def fetch(url,data=None,timeout=12):
    with HTTP.open(url,data=data,timeout=timeout) as r:return json.load(r)

def loop(p):return 'http://127.0.0.1:'+str(p)

def respond(url,seconds,proc):
    until=time.monotonic()+seconds
    while time.monotonic()<until:
        if proc.poll() is not None:break
        try:
            with HTTP.open(url,timeout=2) as r:
                if r.status==200:return
        except OSError:pass
        time.sleep(.35)
    raise RuntimeError('本机服务没有正常启动。')

def available(f):
    if not forge.passed(f):return False
    proof=f['build']['verified']
    try:
        if not re.fullmatch(r'http://127\.0\.0\.1:\d+(/.*)?',proof['url']):return False
        with HTTP.open(proof['url'],timeout=2) as res:
            if res.status!=200:return False
        if proof.get('api') and not fetch(proof['api']+'/api/v1/health',timeout=2).get('mock_mode'):return False
        return True
    except Exception:return False

class Preview(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def list_directory(self,path):self.send_error(404)
    def end_headers(self):
        self.send_header('Content-Security-Policy',"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-src 'none'; frame-ancestors 'none'; object-src 'none'")
        self.send_header('Cache-Control','no-store')
        super().end_headers()

def environment(folder):
    return dict(HOME=str(folder),TMPDIR=str(folder/'tmp'),PATH=str(NODE.parent)+':/usr/bin:/bin:/usr/sbin:/sbin',
        LANG='en_US.UTF-8',NEXT_TELEMETRY_DISABLED='1',MOCK_MODE='true',LOCAL_MUSIC_ENGINE='sample',TASK_BACKEND='local',
        PYTHONDONTWRITEBYTECODE='1',OPENBLAS_NUM_THREADS='1',NUMBA_CACHE_DIR=str(folder/'tmp'),MPLCONFIGDIR=str(folder/'tmp'))

def sandbox(folder,ports,log=None):
    local=' '.join('(local ip "localhost:%d") (remote ip "localhost:%d")'%(p,p) for p in ports)
    profile='''(version 1)
(allow default)
(deny file-write*)
(allow file-write* (subpath "%s") (literal "/dev/null"))
(deny file-read* (subpath "/Users"))
(allow file-read* (subpath "%s") (subpath "%s") (subpath "%s"))
(deny network*)
(allow network* %s)
'''%(folder,folder,DEPS,STUDIO/'.venv',local)
    # SQLite resolves every ancestor before opening its db. Permit stat only on
    # these specific directories, never listing or reading the enclosing home.
    if not ports:profile=profile.replace('(allow network* )','')
    profile+='(allow file-read-metadata '+' '.join('(literal '+json.dumps(str(p),ensure_ascii=False)+')' for p in folder.parents)+')'
    # Node inspects inherited stdout at startup. Only stat this run's log.
    if log is not None:
        profile+='\n(allow file-read-metadata (literal '+json.dumps(str(log),ensure_ascii=False)+'))'
    return ['/usr/bin/sandbox-exec','-p',profile]

def start_soul(folder,args,out,processes,existing=False):
    web,api=args['ports']
    url,backend=loop(web),loop(api)
    env=environment(folder)
    env['API_INTERNAL_URL']=backend
    env['CORS_ORIGINS']=json.dumps([url])
    front=folder/'frontend'
    if not existing:
        subprocess.run(['/bin/cp','-cR',MODULES,front/'node_modules'],check=True,timeout=90,stdout=out,stderr=out)
    prefix=sandbox(folder,[web,api],out.name)
    common=dict(env=env,stdin=subprocess.DEVNULL,stdout=out,stderr=out,start_new_session=True)
    def run(cmd,where,seconds):
        subprocess.run(prefix+cmd,cwd=where,check=True,timeout=seconds,**common)
    def start(cmd,where):
        p=subprocess.Popen(prefix+cmd,cwd=where,**common)
        processes.append(p)
        return p
    proc=start([PYTHON,'-B','-m','uvicorn','app.main:app','--app-dir','backend','--host','127.0.0.1','--port',str(api)],folder)
    respond(backend+'/api/v1/health',60,proc)
    info=fetch(backend+'/api/v1/health')
    if not info.get('mock_mode') or info.get('creation_mode')!='mock':raise RuntimeError('本地采样模式未启用，已停止。')
    args['checks'].append('本地后端启动正常')
    args['target']='fe'
    if not existing:
        run([NODE,'scripts/prepare-audio.cjs'],front,20)
        run([NODE,'node_modules/next/dist/bin/next','build'],front,220)
    args['checks'].append('前端生产构建成功')
    server=start([NODE,'node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',str(web)],front)
    respond(url,45,server)
    args.update(url=url+'/',api=backend)
    if existing:return
    args['target']='be'
    apiurl=backend+'/api/v1'
    data=urllib.parse.urlencode(dict(genre='城市民谣',text_fragments='傍晚渡口的风吹过白衬衫，最后一班船带走了我的夏天',expression_artist='李宗盛',timbre_artist='莫文蔚')).encode()
    pid=fetch(apiurl+'/inspiration/synthesize',data,40)['project_id']
    if not re.fullmatch('proj_[a-f0-9]{32}',pid):raise RuntimeError('无效作品编号')
    req=urllib.request.Request(apiurl+'/studio/generate-hook-demos',data=json.dumps(dict(project_id=pid)).encode(),headers={'Content-Type':'application/json'})
    task=fetch(req,timeout=40)['task_id']
    end=time.monotonic()+240
    while time.monotonic()<end:
        result=fetch(apiurl+'/tasks/'+task)
        if result['status']=='COMPLETED':break
        if result['status']=='FAILED':raise RuntimeError('本地编曲任务失败')
        time.sleep(.6)
    else:raise RuntimeError('生成试听超时')
    record=fetch(apiurl+'/projects/'+pid)
    versions=record['hook_versions']
    if sorted(t['version_id'] for t in versions)!=['ver_a','ver_b']:raise RuntimeError('双轨未生成')
    import wave,hashlib
    audio=[]
    for version in versions:
        path=version['hook_audio_url']
        if not re.fullmatch('/media/'+pid+'/task_[0-9a-f]+/hook_ver_[ab].wav',path):raise RuntimeError('无效音轨')
        wavefile=folder/'.data'/path.lstrip('/')
        with wave.open(str(wavefile),'rb') as w:
            samples=w.readframes(w.getnframes())
            if w.getnframes()/w.getframerate()<29 or len(set(samples))<8:raise RuntimeError('音轨长度不足或静音')
            audio.append(hashlib.sha256(samples).hexdigest())
    if len(set(audio))!=2:raise RuntimeError('双轨音频没有区别')
    args['checks'].append('两段独立的 30 秒音频')
    args.update(pid=pid,listen=url+'/listen/'+pid,home=url+'/',url=url+'/?audition='+pid)

def stop_all(items):
    for p in items:
        if isinstance(p,http.server.ThreadingHTTPServer):p.shutdown();p.server_close()
        elif p.poll() is None:
            p.terminate()
            try:p.wait(4)
            except subprocess.TimeoutExpired:p.kill()

def verify(f):
    b=f['build']
    if not f['approved'] or not b['version'] or forge.fingerprint(forge.source(f))!=b['digest']:
        raise ValueError('需要已审批且未被改写的代码版本。')
    parent=forge.root(f)
    folder=Path(tempfile.mkdtemp(dir=parent,prefix='run-%02d-'%b['version'])).resolve()
    folder.rmdir()
    shutil.copytree(forge.source(f),folder)
    (folder/'tmp').mkdir(exist_ok=True)
    proof=dict(hash=b['digest'],version=b['version'],checks=[],target='be' if b['kind']=='soul' else 'fe',
               passed=False,work=folder.name,ports=[port(),port()],at=int(time.time()))
    while proof['ports'][0]==proof['ports'][1]:proof['ports'][1]=port()
    procs=[]
    try:
        with open(parent/(folder.name+'.log'),'wb') as out:
            if b['kind']=='soul':start_soul(folder,proof,out,procs)
            else:
                server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Preview,directory=str(folder)))
                threading.Thread(target=server.serve_forever,daemon=True).start()
                procs.append(server)
                proof['url']=loop(server.server_port)+'/'
                proof['checks'].append('本机预览已启动')
            proof['target']='fe'
            evidence=parent/(folder.name+'-proof')
            evidence.mkdir()
            params=dict(play=str(PLAY),kind=b['kind'],url=proof['url'],listen=proof.get('listen'),checks=b['checks'],dir=str(evidence))
            test=subprocess.run([NODE,TEST],input=json.dumps(params).encode(),stdout=subprocess.PIPE,stderr=out,timeout=135)
            result=json.loads(test.stdout)
            proof['checks']+=result['checks']
            if not result.get('passed'):
                if result.get('target')=='be' and b['kind']=='soul':proof['target']='be'
                raise RuntimeError(result['reason'])
            proof.update(passed=True,images=result['images'])
            with zipfile.ZipFile(parent/(folder.name+'.zip'),'w',compression=zipfile.ZIP_DEFLATED) as z:
                for p in forge.source(f).rglob('*'):
                    if p.is_file():z.write(p,'project/'+p.relative_to(forge.source(f)).as_posix())
                for p in evidence.glob('*.png'):z.write(p,'verification/'+p.name)
                z.writestr('verification/result.json',json.dumps(proof,ensure_ascii=False,indent=2))
        with LOCK:SERVERS[folder.name]=procs
    except Exception as exc:
        stop_all(procs)
        if isinstance(exc,RuntimeError):msg=str(exc)[:140]
        elif isinstance(exc,subprocess.TimeoutExpired):msg='运行超过等待时间，请检查构建和启动日志'
        elif isinstance(exc,subprocess.CalledProcessError):msg='项目构建失败，需修正当前版本'
        elif isinstance(exc,urllib.error.HTTPError):msg='本机接口未正常响应（%d）'%exc.code
        else:msg='运行环境异常，请查看本次验证日志'
        log=(parent/(folder.name+'.log'))
        if log.exists():
            output=log.read_text(errors='replace').replace(str(folder),'项目')
            actionable=re.search(r'(?:Type error:|SyntaxError:|Error:|Failed to compile|Module not found:).{0,170}',output)
            if actionable:proof['detail']=actionable[0][:180]
            if 'unable to open database file' in output:
                proof.update(target='runtime',reason='本机运行目录无法打开数据库，请检查工作副本权限后重新验证。')
            elif 'address already in use' in output.lower():
                proof.update(target='runtime',reason='本机预览端口被占用，可重新验证。')
            elif 'node::InitializeOncePerProcessInternal' in output:
                proof.update(target='runtime',reason='本机 Node 进程初始化失败，请检查运行权限后重试。')
        proof.setdefault('reason','本机验证未通过 · '+msg)
        proof.pop('url',None)
    return proof


def open_result(f,action):
    b=f.get('build')
    if not b or not b.get('verified') or not b['verified'].get('passed'):
        raise ValueError('请先完成项目实测。')
    v=b['verified']
    name=v['work']
    if not re.fullmatch('run-[0-9]+-[a-z0-9_]+',name):raise ValueError('交付记录无效。')
    parent=forge.root(f)
    if action in ('package','evidence'):
        p=parent/(name+'.zip' if action=='package' else name+'-proof')
        if not p.exists():raise ValueError('本机交付文件不存在。')
        subprocess.run(['/usr/bin/open','-R',str(p)] if action=='package' else ['/usr/bin/open',str(p)],check=True)
        return {'message':'已定位至本次交付。'}
    if action!='resumeBuild':raise ValueError('未知交付操作。')
    if not forge.passed(f) or forge.fingerprint(forge.source(f))!=b['digest']:raise ValueError('缺少与当前版本匹配的通过记录。')
    if available(f):return {'message':'成品已在本机运行。'}
    folder=parent/name
    processes=[]
    with LOCK:
        stop_all(SERVERS.pop(name,[]))
        try:
            if b['kind']=='web':
                server=http.server.ThreadingHTTPServer(('127.0.0.1',urllib.parse.urlsplit(v['url']).port),functools.partial(Preview,directory=str(forge.source(f))))
                threading.Thread(target=server.serve_forever,daemon=True).start()
                processes.append(server)
            else:
                args=dict(ports=v['ports'],checks=[])
                with open(parent/(name+'.log'),'ab') as out:
                    start_soul(folder,args,out,processes,existing=True)
            if not available(f):raise ValueError('服务未就绪。')
            SERVERS[name]=processes
            return {'message':'已恢复当前版本，原链接可继续使用。'}
        except Exception:
            stop_all(processes)
            raise ValueError('原端口被占用或工作副本已移动，未覆盖已有服务。') from None
