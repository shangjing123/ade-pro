"""Bind dedicated document and team conversations to a local Alma workspace."""
import json,os,re,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from alma_bridge import CONFIG,alma
NAMES=["主 Agent","产品经理","UI 设计","前端开发","后端开发","测试工程","知识库"]
DOCUMENTS=["立项文档","模型选型","产品实现 PRD","Agent 评测"]
if __name__=="__main__":
    os.umask(0o077)
    if not CONFIG.exists():
        import argparse
        parser=argparse.ArgumentParser(description="Bind an existing Alma workspace and provider to ADE.")
        parser.add_argument("--workspace",required=True)
        parser.add_argument("--model",required=True,help="Provider ID and model ID separated by a colon")
        args=parser.parse_args()
        if not all(args.model.partition(":")):parser.error("Use provider-id:model-id")
        CONFIG.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
        with CONFIG.open("x") as output:
            json.dump(dict(project=args.workspace,model=args.model,threads={}),output)
    cfg=json.loads(CONFIG.read_text())
    for label in DOCUMENTS + NAMES:
        if label not in cfg["threads"]:
            response=alma("thread","create",label,"--project",cfg["project"],"--model",cfg["model"],"--group","ima · 我的 AI 团队")
            uid=re.search(r"Created thread: (\S+)",response)[1]
            cfg["threads"][label]=uid
            temp=CONFIG.with_suffix(".new")
            temp.write_text(json.dumps(cfg,ensure_ascii=False,indent=2))
            temp.replace(CONFIG)
        print(label,"已绑定")
