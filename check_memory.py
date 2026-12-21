"""Run with /usr/bin/python3 -IB check_memory.py. No real agent or browser records."""
import json, sys, tempfile, time, unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parent))
import app, team, alma_bridge

PM = "产品经理"
P = dict(project="default", module=PM, model="gemini-4-neon-medium", op="talk",
         instruction="第一版排除批量导出", draft="", context="")
MODELS = {"models":[{"id":P["model"],"provider":"agy"},{"id":"gpt-test","provider":"codex"}]}

class MemoryTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name)
        self.mem = team.Memory(self.path)
        replace = patch.object(team, "memory", self.mem)
        replace.start()
        self.addCleanup(replace.stop)
        self.boot = self.api("memoryBoot", title="项目示例", legacy={PM:"逐项给出验收标准"})

    def api(self, cmd, **kwargs):
        return team.handle({**P, **kwargs, "cmd":cmd})

    def turn(self, reply, **kwargs):
        data = {**P, **kwargs}
        preview = self.api("memoryPreview", **data)
        plan = self.mem.plan({**data, "memoryVersion":preview["version"]})
        self.mem.complete(plan, reply)
        return preview

    def test_switch_models_and_restart(self):
        self.turn("按约定，只做单条导出。", context="只引用一次的原文", draft="本轮私有附件")
        team.memory = team.Memory(self.path)
        text = self.api("memoryPreview", model="gpt-test", instruction="继续")["text"]
        for phrase in ["第一版排除批量导出","只做单条导出","逐项给出验收标准"]:
            self.assertIn(phrase,text)
        for phrase in ["只引用一次的原文","本轮私有附件"]:
            self.assertNotIn(phrase,text)
        vault=self.path/"memory.gcm"
        self.assertNotIn("排除".encode(),vault.read_bytes())
        self.assertEqual(vault.stat().st_mode & 0o777, 0o600)
        vault.write_bytes(b"broken")
        with self.assertRaises(RuntimeError): self.api("memoryPreview")
        self.assertEqual(vault.read_bytes(),b"broken")

    def test_scope_matrix_and_rename(self):
        x=self.api("memoryRead")
        notes=dict(role="产品视角", project="只做单条", global_="简体中文")
        notes["global"]=notes.pop("global_")
        self.api("memorySave", notes=notes, version=x["version"])
        self.turn("测试岗位不能看到这一句")
        self.api("memoryProject",title="副驾更名")
        new=self.api("memoryProject",create=True,title="音乐项目")["project"]
        for project, module, allowed in [
            ("default",PM,[True,True,True]),("default","测试工程",[False,True,False]),
            (new,PM,[True,False,False]),(new,"测试工程",[False,False,False])]:
            t=self.api("memoryPreview",project=project,module=module)["text"]
            self.assertIn("简体中文",t)
            self.assertEqual([s in t for s in ("产品视角","只做单条","不能看到")],allowed)
        self.api("memoryBoot",legacy={PM:"旧规则"})
        self.assertNotIn("旧规则",self.api("memoryPreview")["text"])
        with self.assertRaises(ValueError): self.api("memoryRead",project="missing")

    def test_explicit_training_and_no_implicit_promotions(self):
        self.turn("全局记忆：错误答案", instruction="记住：列出风险",context="项目记忆：无关资料")
        self.turn("好",instruction="项目记忆：手机优先")
        self.turn("好",instruction="全局记忆：用中文")
        self.turn("好",instruction="记住：列出风险")
        x=self.api("memoryRead")
        self.assertEqual(x["notes"],{"role":"逐项给出验收标准\n列出风险","project":"手机优先","global":"用中文"})
        self.assertNotIn("错误答案",self.api("memoryPreview")["text"])
        self.assertEqual(self.api("memoryRead",module="测试工程")["notes"]["role"],"")

    def test_memory_modes_and_forgetting(self):
        self.turn("上个模型的结论")
        blind=self.turn("独立答案",memoryMode="review")
        self.assertNotIn("上个模型",blind["text"])
        self.assertIn("验收标准",blind["text"])
        off=self.turn("只看本轮",instruction="记住：不该存",memoryMode="off")
        self.assertEqual(off["text"],"")
        x=self.api("memoryRead")
        self.assertEqual(len(x["history"]),1)
        self.assertNotIn("不该存",x["notes"]["role"])
        self.api("memoryClear",version=x["version"])
        self.assertNotIn("上个模型",self.api("memoryPreview")["text"])
        self.assertIn("验收标准",self.api("memoryPreview")["text"])

    def test_no_stale_edit_or_unpreviewed_handoff(self):
        old = self.api("memoryRead")
        preview = self.api("memoryPreview")
        self.turn("新内容")
        with self.assertRaises(ValueError): self.api("memorySave",version=old["version"],notes=old["notes"])
        with self.assertRaises(ValueError): self.mem.plan({**P,"memoryVersion":preview["version"]})
        with self.assertRaises(ValueError): self.mem.plan(P)
        with self.assertRaises(ValueError): self.api("memoryPreview",memoryMode="bad")

    def test_bounded_recall_and_grok(self):
        self.turn("门票兑换码需要核销",instruction="门票兑换码")
        for i in range(8):
            self.turn("文案"*3400+str(i),instruction="讨论配色"+str(i))
        q={"model":"grok","instruction":"继续讨论门票兑换码"}
        data=self.api("memoryPreview",**q)
        self.assertIn("需要核销",data["text"])
        self.assertLessEqual(len(data["text"]),15000)
        self.assertIn("讨论配色7",data["text"])
        draft=self.api("grokDraft",**q,memoryVersion=data["version"])
        self.assertIn("需要核销",draft["text"])
        self.assertEqual(len(self.api("memoryRead")["history"]),9)

    def test_middle_of_long_reply_and_older_match(self):
        self.turn("背景"*800+"门票核销码有效期为两天"+"注释"*600,instruction="写完整需求文档")
        self.assertIn("有效期为两天",self.api("memoryPreview",instruction="继续")["text"])
        for i in range(5):
            self.turn("待定",instruction="页面主题")
        text=self.api("memoryPreview",instruction="门票核销码有效期")["text"]
        self.assertIn("有效期为两天",text)

    def test_spoken_correction_and_scope(self):
        self.turn("好",instruction="请记住，以后评审先看目标用户。")
        self.assertIn("先看目标用户",self.api("memoryRead")["notes"]["role"])
        self.turn("好",instruction="请记住了吗？")
        self.assertNotIn("了吗",self.api("memoryRead")["notes"]["role"])
        self.turn("好",op="draft",module="立项文档",instruction="项目记忆：本周不发布")
        self.assertIn("本周不发布",self.api("memoryRead")["notes"]["project"])

    def test_repeated_training_does_not_resurface_after_reset(self):
        for _ in range(2):
            self.turn("好的",instruction="记住：只列三项")
        x=self.api("memoryRead")
        self.api("memorySave",version=x["version"],notes={**x["notes"],"role":""})
        self.assertNotIn("只列三项",self.api("memoryPreview")["text"])

    def test_maximum_notes_and_history_fit_and_preview_can_be_declined(self):
        x=self.api("memoryRead")
        notes={"global":"全"*1500,"role":"岗"*5000,"project":"定"*3500}
        self.api("memorySave",notes=notes,version=x["version"])
        for _ in range(6):
            self.turn("答"*4200,instruction="批量导出"+"问"*1300)
        t=self.api("memoryPreview")["text"]
        for note in notes.values():self.assertIn(note,t)
        self.assertLessEqual(len(t),15000)
        self.assertEqual(self.api("memoryPreview",memoryMode="off")["text"],"")

    def test_model_or_mode_switch_invalidates_preview(self):
        v=self.api("memoryPreview")["version"]
        for change in [dict(model="gpt-test"),dict(memoryMode="off")]:
            with self.assertRaises(ValueError):
                self.mem.plan({**P,**change,"memoryVersion":v})

    def test_deleting_one_turn_and_duplicate_project_title(self):
        self.turn("青山")
        self.turn("海边")
        x=self.api("memoryRead")
        self.api("memoryClear",version=x["version"],turn=x["history"][0]["id"])
        next_text=self.api("memoryPreview")["text"]
        self.assertIn("海边",next_text)
        self.assertNotIn("青山",next_text)
        with self.assertRaises(ValueError):self.api("memoryProject",title="项目示例",create=True)

    def test_every_module_inherits_and_is_isolated(self):
        self.assertEqual(len(team.LABELS),11)
        for i,role in enumerate(team.LABELS):
            self.turn("已完成任务 [%d]"%i,module=role)
        for i,role in enumerate(team.LABELS):
            x=self.api("memoryPreview",module=role,model="gpt-test")
            self.assertEqual(x["count"],1)
            self.assertIn("已完成任务 [%d]"%i,x["text"])

    def test_visual_uses_own_context_and_does_not_save_image(self):
        self.turn("导航字体加大",module="UI 设计")
        data=dict(module="UI 设计",op="visual",instruction="审校界面截图（未保存图片）",image="NEVER_STORE_IMAGE")
        def review(payload):
            self.assertIn("导航字体加大",payload["visualMemory"])
            return dict(answer="检查间距")
        with patch("catalog.catalog",return_value=MODELS):
            team.visual({**P,**data,"memoryVersion":self.api("memoryPreview",**data)["version"]},review)
        record=json.dumps(self.api("memoryRead",module="UI 设计"),ensure_ascii=False)
        self.assertIn("检查间距",record)
        self.assertNotIn("NEVER_STORE_IMAGE",record)

    def test_concurrent_completions_preserve_both_roles(self):
        def plan(module):
            payload={**P,"module":module}
            return self.mem.plan({**payload,"memoryVersion":self.api("memoryPreview",**payload)["version"]})
        one,two = plan(PM),plan("主 Agent")
        self.mem.complete(two,"主的回复")
        self.mem.complete(one,"产品的回复")
        self.assertIn("主的回复",self.api("memoryPreview",module="主 Agent")["text"])
        self.assertNotIn("主的回复",self.api("memoryPreview")["text"])

    def test_alma_receives_only_current_material_and_adapter_adds_history(self):
        self.turn("旧回复甲")
        sent=[]
        def cli(*args,**kwargs):
            if args[:2]==("thread","send"):
                raw=kwargs["text"]
                slug,prompt=app.get_request([{"role":"user","content":raw}])
                sent.append((raw,slug,prompt))
                return ""
            if args[:2]==("thread","wait"):
                return json.dumps([dict(id="bound",state="done",reply=dict(text="新回复乙"))])
            raise AssertionError(args)
        with patch.object(alma_bridge,"binding",return_value=("bound","local:x",False)), \
             patch.object(alma_bridge,"alma",side_effect=cli),patch("catalog.catalog",return_value=MODELS):
            q={**P,"model":"gpt-test","instruction":"接着做"}
            response=self.api("run",**q,memoryVersion=self.api("memoryPreview",**q)["version"])
            for _ in range(300):
                response=team.lookup(PM,response["id"])
                if response["state"] in ("done","failed"):break
                time.sleep(.01)
            self.assertEqual(response["state"],"done",response.get("error"))
        raw,slug,prompt=sent[0]
        self.assertEqual(slug,"gpt-test")
        self.assertNotIn("旧回复甲",raw)
        self.assertNotIn("验收标准",raw)
        self.assertIn("旧回复甲",prompt)
        self.assertIn("验收标准",prompt)
        self.assertIn("接着做",prompt)
        self.assertIn("新回复乙",self.api("memoryPreview")["text"])
        with self.assertRaises(ValueError):app.get_request([{"role":"user","content":raw}])
        self.assertNotIn("新回复乙",json.dumps(team.report(),ensure_ascii=False))

    def test_failure_is_not_learned(self):
        with patch("team.submit",side_effect=RuntimeError("未完成")),patch("catalog.catalog",return_value=MODELS):
            q=dict(instruction="项目记忆：未批准")
            job=self.api("run",**q,memoryVersion=self.api("memoryPreview",**q)["version"])
            for _ in range(100):
                job=team.lookup(PM,job["id"])
                if job["state"]=="failed":break
                time.sleep(.01)
            self.assertEqual(job["state"],"failed")
        self.assertNotIn("未批准",self.api("memoryPreview")["text"])
        self.assertFalse(self.api("memoryRead")["history"])

if __name__=="__main__":unittest.main()
