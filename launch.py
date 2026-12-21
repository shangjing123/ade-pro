"""Start the local adapter on demand, without installing a login service."""
import json,os,sys,time,subprocess,webbrowser,urllib.request
from pathlib import Path

ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
from app import BASE,STORE,KEY,CLI,MODEL
from alma_bridge import alma

def healthy():
    try:
        opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
        req=urllib.request.Request(BASE+"/v1/models", headers={"Authorization":"Bearer "+KEY})
        with opener.open(req,timeout=1) as r:
            return any(m.get("owned_by")=="ima-local" for m in json.load(r)["data"])
    except Exception: return False

def main():
    pidfile=STORE/"run.pid"
    if "--stop" in sys.argv:
        if pidfile.is_file() and healthy():
            pid=int(pidfile.read_text())
            cmd=subprocess.run(["/bin/ps","-p",str(pid),"-o","args="],capture_output=True,text=True).stdout.strip()
            if cmd.endswith(" -IB "+str(ROOT/"app.py")):
                os.kill(pid,15)
                pidfile.unlink()
                print("已停止本机模型连接，Alma 保持打开。")
                return
        print("没有找到可停止的本机连接。")
        return
    if not Path(CLI).is_file(): raise SystemExit("请检查 Gemini 安装路径。")
    if not healthy():
        env={**os.environ,"IMA_NO_OPEN":"1"}
        with open(STORE/"service.log","w") as log:
            child=subprocess.Popen(["/usr/bin/python3","-IB",str(ROOT/"app.py")],cwd=ROOT,env=env,
                start_new_session=True,stdin=subprocess.DEVNULL,stdout=log,stderr=log)
        for _ in range(50):
            if child.poll() is not None: raise SystemExit("启动失败。请检查端口和本机连接日志。")
            if healthy(): break
            time.sleep(.16)
        else: raise SystemExit("模型连接尚未就绪，请稍后重试。")
        pidfile.write_text(str(child.pid))
    subprocess.run(["/usr/bin/open","-g","/Applications/Alma.app"],check=True)
    for _ in range(50):
        try:
            if "running at" in alma("status",timeout=3): break
        except (RuntimeError,subprocess.TimeoutExpired): pass
        time.sleep(.35)
    else: raise SystemExit("请检查 Alma 是否已完成启动。")
    if "--check" not in sys.argv: webbrowser.open(BASE)
    print("ima AI Desktop Pro · Alma 服务已就绪",BASE)
if __name__=="__main__": main()
