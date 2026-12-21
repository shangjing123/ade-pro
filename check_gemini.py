"""Offline checks. No account or live chat text is used."""
import importlib.util,sqlite3,tempfile,sys,unittest,time,threading
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from unittest.mock import patch

class GeminiTests(unittest.TestCase):
    def setUp(self):
        self.assertTrue(importlib.util.find_spec('gemini_bridge'), 'Gemini history adapter missing')
        import gemini_bridge as g
        self.g=g
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root=Path(tmp.name)
        folder=root/'user1'
        folder.mkdir()
        with sqlite3.connect(folder/'ChatInfo2.store') as db:
            db.executescript("""CREATE TABLE ZCHATINFOSTOREDMODEL (ZCHATUUID TEXT,ZROBINCONVERSATIONID TEXT,ZLASTUPDATEDTIME REAL);
            CREATE TABLE ZCHATMESSAGESTOREDMODEL (ZCHATUUID TEXT);
            INSERT INTO ZCHATINFOSTOREDMODEL VALUES ('A','c_0123456789abcdef',1001),('B','',1002),('C','NotAChatId',1003);
            INSERT INTO ZCHATMESSAGESTOREDMODEL VALUES ('A'),('A'),('B');""")
        p=patch.object(g,'ROOT',root)
        p.start();self.addCleanup(p.stop)
        self.bridge=g.Bridge()
        self.uid='gemini:0123456789abcdef'
    def test_index(self):
        rows=self.bridge.listing()['threads']
        self.assertEqual([r['id'] for r in rows],[self.uid])
        self.assertEqual(rows[0]['messages'],2)
        self.assertEqual(rows[0]['updated'],978308201)
        self.assertNotIn('items',rows[0])
    def test_no_guessing(self):
        for ref in ['gemini:0000000000000000','gemini:../../other',self.uid]:
            with self.assertRaises(ValueError):self.bridge.preview(ref)
    def test_saved_browser(self):
        with tempfile.TemporaryDirectory() as folder,patch.object(self.g,"STORE",Path(folder)):
            b=self.bridge
            r=dict(id="bb1989aabb0022aa",title="测试",items=[dict(role="user",text="测试问题"),dict(role="assistant",text="测试内容")])
            self.assertEqual(b.save_browser([r]),dict(count=1,messages=2))
            t=b.listing()["threads"][0]
            self.assertTrue(t["saved"])
            self.assertNotIn("items",t)
            self.assertEqual(b.preview(t["id"])["items"],r["items"])
            c=self.g.Bridge()
            c.restore_browser()
            self.assertEqual(c.preview(t["id"])["items"],r["items"])
            for f in Path(folder).glob("*.gcm"):
                self.assertNotIn("测试内容".encode(),f.read_bytes())
                self.assertEqual(f.stat().st_mode&0o077,0)
            for invalid in [[],[r,r],[dict(r,id="wrong")],[dict(r,items=[dict(role="tool",text="skip")])]]:
                with self.assertRaises(ValueError):c.save_browser(invalid)
            self.assertEqual(c.preview(t["id"])["items"],r["items"])
            path=Path(folder)/"gemini-local.gcm"
            path.write_bytes(path.read_bytes()[:-1])
            bad=self.g.Bridge()
            bad.restore_browser()
            self.assertTrue(bad.restore_error)
            self.assertEqual(bad.saved,{})
    def test_bridge_flow(self):
        b=self.bridge
        b.pull(0)
        result={}
        def call(fn):
            try: result.update(fn())
            except ValueError:result.update(failed=True)
        def invoke(fn):
            t=threading.Thread(target=call,args=(fn,))
            t.start()
            req=b.pull(1)
            self.assertIn('request',req)
            return t,req
        t,r=invoke(b.sync)
        self.assertEqual(r["op"],"list")
        b.finish(dict(request=r['request'],rows=[dict(id=self.uid[7:],title="案例",text="忽略"),dict(id='bad',title="bad")]))
        t.join(2)
        self.assertEqual(result["threads"][0]['title'],"案例")
        self.assertEqual(len(result['threads']),1)
        t,r=invoke(lambda:b.preview(self.uid))
        self.assertEqual(r["id"],self.uid[7:])
        b.finish(dict(request=r["request"],id=r["id"],items=[dict(role="user",text="问题"),dict(role="assistant",text="答案"),dict(role="tool",text="不要展示")]))
        t.join(2)
        self.assertEqual([m["text"] for m in result["items"]],["问题","答案"])
        self.assertNotIn('items',b.listing()['threads'][0])
        t,r=invoke(lambda:b.preview(self.uid))
        b.finish(dict(request=r["request"],id='9999999999999999',items=[dict(role="user",text="错误来源")]))
        t.join(2)
        self.assertTrue(result.get('failed'))
if __name__=='__main__':unittest.main()
