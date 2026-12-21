"""Offline ADE 1.3 tests. Model doubles, real workspaces and one localhost Chrome flow."""
import json,sys,tempfile,unittest,zipfile,shutil,time,threading
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from unittest.mock import patch
import forge,collab,delivery,check_collab,app

def patch_text(old,new,path='index.html'):
    return json.dumps(dict(summary='已添加按钮',edits=[dict(path=path,before=old,after=new)]))

class Delivery(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.directory=Path(tmp.name)
        p=patch.object(forge,'BASE',self.directory/'projects')
        p.start()
        self.addCleanup(p.stop)
        self.fx=check_collab.Cases()
        self.fx.setUp()
        self.addCleanup(self.fx.doCleanups)
        self.options={'share':True,'checks':['点击 开始','看到 成功']}
        self.fx.returns={'前端开发':[patch_text('<body></body>',"""<body><button onclick="this.innerText='成功'">开始</button></body>""")]}
    def start(self):
        self.fx.start(build=self.options,reference={'title':'选定对话','text':'一个共享决定'})
        return self.fx.wait('design')
    def make_proof(self,f,ok=True):
        return dict(passed=ok,version=f['build']['version'],hash=f['build']['digest'],checks=['已运行'],url='http://127.0.0.1:1234/',target='fe',reason='未能点击')
    def hold(self,verify):
        p=patch.object(delivery,'verify',side_effect=verify)
        p.start()
        self.addCleanup(p.stop)
    def test_browser_and_gate(self):
        f=self.start()
        self.assertTrue(all('一个共享决定' in t for r,t,m in self.fx.calls))
        self.assertEqual(f['build']['changes'],[])
        self.assertEqual(f['completion'],20)
        self.fx.action(f,'approve')
        out=self.fx.wait('accept')
        self.assertEqual(out['completion'],90)
        self.assertTrue(forge.passed(out))
        proof=out['build']['verified']
        self.addCleanup(delivery.stop_all,delivery.SERVERS.pop(proof['work']))
        self.assertTrue((forge.root(out)/(proof['work']+'.zip')).is_file())
        self.assertIn('开始',forge.source(out).joinpath('index.html').read_text())
        self.assertTrue((forge.root(f)/'v00/index.html').read_text().endswith('</html>'))
        self.assertEqual(self.fx.action(out,'approve')['completion'],100)
    def test_inspection_is_not_final_acceptance(self):
        self.hold(lambda f:{**self.make_proof(f),'work':'run-01-test'})
        self.fx.action(self.start(),'approve')
        f=self.fx.wait('accept')
        with patch.object(delivery,'available',return_value=False),self.assertRaises(ValueError):
            self.fx.action(f,'testPass',note='复核')
        with patch.object(delivery,'available',return_value=True):
            out=self.fx.action(f,'testPass',note='测试复核完成')
            self.assertEqual((out['status'],out['completion']),('accept',90))
            self.assertEqual(out['build']['inspection']['hash'],f['build']['digest'])
            with self.assertRaises(ValueError):self.fx.action(out,'testPass',note='重复复核')
            self.fx.action(out,'revise',key='qa',note='复查')
            self.assertNotIn('inspection',self.fx.wait('accept')['build'])
    def test_review_requires_retest(self):
        self.fx.returns['前端开发'].append(patch_text('开始','再试'))
        self.hold(lambda f:self.make_proof(f,False))
        self.fx.action(self.start(),'approve')
        f=self.fx.wait('accept')
        self.assertTrue(f['blocked'])
        self.assertEqual(f['build']['version'],2)
        self.assertEqual(len(f['build']['evidence']),2)
        self.assertFalse(any('汇总各岗位' in x[1] for x in self.fx.calls))
        with self.assertRaises(ValueError):self.fx.action(f,'approve')
        with self.assertRaises(ValueError):self.fx.action(f,'testPass',note='不能跳过测试')
        with patch.object(delivery,'verify',side_effect=self.make_proof):
            self.fx.action(f,'revise',key='qa',note='仅复测')
            out=self.fx.wait('accept')
            self.assertEqual(out['build']['version'],2)
            self.assertTrue(forge.passed(out))
    def test_digest_changed(self):
        self.hold(self.make_proof)
        self.fx.action(self.start(),'approve')
        out=self.fx.wait('accept')
        (forge.source(out)/'index.html').write_text('修改')
        with patch.object(delivery,'available',return_value=True),self.assertRaises(ValueError):self.fx.action(out,'approve')
    def test_bad_edit_retry(self):
        self.hold(self.make_proof)
        self.fx.returns['前端开发'].insert(0,patch_text('并不存在','没有匹配'))
        self.fx.action(self.start(),'approve')
        failed=self.fx.wait('failed')
        self.assertEqual(failed['build']['version'],0)
        self.fx.action(failed,'retry')
        out=self.fx.wait('accept')
        self.assertTrue(forge.passed(out))
        self.assertEqual(sum(r=='产品经理' for r,_,_ in self.fx.calls),1)
    def test_private_reference(self):
        self.options['share']=False
        self.start()
        self.assertTrue(all('一个共享决定' not in t for r,t,_ in self.fx.calls if r!='主 Agent'))
    def test_scope(self):
        f=self.start()
        for bad in ('../index.html','/tmp/document','x.js'):
            with self.assertRaises(ValueError):forge.apply(f,'fe',patch_text('<body>','<body hidden>',bad))
        with self.assertRaises(ValueError):delivery.verify(f)
    def test_zip_paths(self):
        path=self.directory/'unsafe.zip'
        with zipfile.ZipFile(path,'w') as z:z.writestr('../inject.html','denied')
        with self.assertRaises(ValueError):self.fx.start(build={**self.options,'path':str(path)})
        self.assertEqual(len(self.fx.calls),0)
    def test_bad_source(self):
        with self.assertRaises(ValueError):self.fx.start(build={'path':'/','checks':['看到 好']})
        self.assertEqual(len(self.fx.calls),0)
    def test_error_labels(self):
        for raw,msg in [('timeout','超时'),('connection reset','中断'),('unauthenticated','登录'),('rate limit','限流')]:
            self.assertIn(msg,app.generation_failure(raw,1))
    def test_frontend_can_confirm_after_backend_only_change(self):
        f=self.start()
        f['approved']=True
        old=self.fx.returns['前端开发'][0]
        forge.apply(f,'fe',old)
        review=json.dumps({'summary':'接口兼容','edits':[]})
        with self.assertRaises(ValueError):forge.apply(f,'fe',review)
        f['build']['target']='be'
        f['build']['changes'].append({'role':'be'})
        before=f['build']['digest']
        self.assertIn('保留前端',forge.apply(f,'fe',review))
        self.assertEqual(before,f['build']['digest'])
        with self.assertRaises(ValueError):forge.apply(f,'be',review)
    def test_runtime_repair_does_not_reassign_developers(self):
        self.hold(lambda f:{**self.make_proof(f,False),'reason':'数据库无法打开','target':'runtime'})
        self.fx.action(self.start(),'approve')
        out=self.fx.wait('failed')
        self.assertEqual(out['error'],'数据库无法打开')
        self.assertEqual(out['nodes']['qa']['state'],'failed')
        self.assertEqual(out['nodes']['fe']['state'],'done')
        self.assertEqual(out['build']['repairs'],0)
        self.assertEqual(sum(role=='前端开发' for role,_,_ in self.fx.calls),1)
    @unittest.skipUnless(sys.platform=='darwin','本机运行目录沙箱检查')
    def test_sqlite_folder_scope(self):
        import subprocess
        from alma_bridge import STORE
        with tempfile.TemporaryDirectory(dir=STORE) as tmp:
            folder=Path(tmp)
            (folder/'tmp').mkdir()
            (folder/'.data').mkdir()
            probe='''import sqlite3,os
with sqlite3.connect('.data/probe.db') as db:
    assert db.execute('select 1').fetchone()==(1,)
try:os.listdir('..')
except PermissionError:pass
else:raise AssertionError('不应允许读取上层目录列表')'''
            subprocess.run(delivery.sandbox(folder,[])+[delivery.PYTHON,'-B','-c',probe],
                cwd=folder,check=True,env=delivery.environment(folder))
    @unittest.skipUnless(sys.platform=='darwin','本机 Node 日志权限检查')
    def test_node_log_metadata(self):
        import subprocess
        from alma_bridge import STORE
        with tempfile.TemporaryDirectory(dir=STORE) as tmp:
            folder=Path(tmp)/'work'
            folder.mkdir()
            (folder/'tmp').mkdir()
            with open(Path(tmp)/'work.log','wb') as out:
                js="const fs=require('fs');fs.fstatSync(1);try{fs.readFileSync('../work.log');process.exit(2)}catch(e){if(!['EACCES','EPERM'].includes(e.code))throw e}"
                subprocess.run(delivery.sandbox(folder,[],out.name)+[delivery.NODE,'-e',js],
                    cwd=folder,check=True,env=delivery.environment(folder),stdin=subprocess.DEVNULL,
                    start_new_session=True,stdout=out,stderr=out)
    def test_deps(self):
        n={k:collab.step(r,k) for k,r in collab.ROLES.items()}
        f={'nodes':n,'build':{},'status':'accept'}
        for node in n.values():node['state']='done'
        self.assertIn('be',collab.needed(f,'fe'))
        collab.reset(f,'be','新接口')
        self.assertEqual([k for k,v in n.items() if v['state']=='waiting'],['fe','be','qa','summary'])

if __name__=='__main__':unittest.main()
