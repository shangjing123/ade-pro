"""Run ADE 1.2 with an isolated local vault and deterministic model doubles."""
import json,sys,tempfile,threading,time,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from memory import Memory
from collab import Board,ROLES

class Cases(unittest.TestCase):
 def setUp(self):
    tmp=tempfile.TemporaryDirectory()
    self.addCleanup(tmp.cleanup)
    self.mem=Memory(Path(tmp.name))
    self.mem.handle(dict(cmd='memoryBoot',legacy={'产品经理':'岗位训练甲'}),list(ROLES.values()))
    self.calls=[]
    self.plan={r:'处理'+r for k,r in ROLES.items() if k not in ('plan','summary')}
    self.models={r:'alpha' for r in ROLES.values()}
    self.gate=threading.Event()
    self.gate.set()
    self.returns={}
    self.board=self.make()
 def make(self):
    return Board(self.mem,self.invoke,lambda model:None,threading.RLock(),threading.BoundedSemaphore(2),lambda role:False)
 def invoke(self,role,prompt,model,rules=''):
    self.calls.append((role,prompt+rules,model))
    assert self.gate.wait(5)
    if role in self.returns and self.returns[role]:
        ans=self.returns[role].pop(0)
        if isinstance(ans,Exception):raise ans
        return ans
    if role=='主 Agent' and '任务拆分' in prompt.splitlines()[0]:return json.dumps(self.plan,ensure_ascii=False)
    return '交付'+role+'，请下游复核'
 def get(self,**args):
    return self.board.handle(dict(cmd='flowRead',project='default',**args))['flow']
 def start(self,**changes):
    return self.board.handle(dict(cmd='flowStart',project='default',**{**dict(goal='测试项目',models=self.models,notes=True,budget=16),'request':'task00000000',**changes}))['flow']
 def action(self,f,action,**args):
    return self.board.handle(dict(cmd='flowAction',project='default',id=f['id'],rev=f['rev'],action=action,**args))['flow']
 def wait(self,status):
    for _ in range(180):
        f=self.get()
        if f['status']==status:return f
        time.sleep(.035)
    self.fail((status,f['status'],f['events'][-2:]))
 def test_two_gates(self):
    self.start()
    f=self.wait('design')
    self.assertEqual(len(self.calls),4)
    self.assertIn('岗位训练甲',next(x[1] for x in self.calls if x[0]=='产品经理'))
    self.assertNotIn('岗位训练甲',self.calls[0][1])
    self.assertIn('交付产品经理',self.calls[-1][1])
    self.assertEqual(f,self.make().handle({'cmd':'flowRead','project':'default'})['flow'])
    self.action(f,'approve',note='保留双重确认')
    with self.assertRaises(ValueError):self.action(f,'approve')
    final=self.wait('accept')
    self.assertEqual(len(self.calls),8)
    self.assertIn('保留双重确认',self.calls[4][1])
    for r in ['前端开发','后端开发']:self.assertIn('交付'+r,self.calls[-2][1])
    self.assertEqual(self.action(final,'approve')['status'],'done')
    with self.assertRaises(ValueError):self.action(final,'approve')
 def test_halt(self):
    self.gate.clear()
    f=self.start()
    with self.assertRaises(ValueError):self.action(f,'approve')
    self.assertEqual(self.start()['id'],f['id'])
    with self.assertRaises(ValueError):self.start(request='task00000001')
    with self.assertRaises(ValueError):self.get(id='wrong')
    self.action(self.get(),'stop')
    self.gate.set()
    time.sleep(.15)
    self.assertEqual(self.get()['status'],'stopped')
    self.assertLessEqual(len(self.calls),1)
 def test_retry(self):
    self.returns['主 Agent']=['不是分工']
    self.start()
    f=self.wait('failed')
    self.assertEqual(len(self.calls),1)
    self.action(f,'retry',model='beta')
    self.wait('design')
    self.assertEqual(self.calls[1][2],'beta')
 def test_rollback(self):
    self.start()
    f=self.wait('design')
    self.action(f,'revise',key='ui',note='修改按钮')
    f=self.wait('design')
    self.assertEqual(len(self.calls),5)
    self.assertIn('修改按钮',self.calls[-1][1])
    self.returns['测试工程']=['退回|前端开发|缺少空态','通过，已核对']
    self.action(f,'approve')
    f=self.wait('accept')
    self.assertEqual([x[0] for x in self.calls].count('前端开发'),2)
    self.assertIn('缺少空态',self.calls[-3][1])
    self.action(f,'revise',key='pm',note='重新确认范围')
    self.wait('design')
 def test_question(self):
    self.returns['产品经理']=['草案待确认\n\n请教|模型选型|如何去重？\n交接等待中','已按建议修订']
    self.start()
    self.wait('design')
    replies=[x[1] for x in self.calls if x[0]=='产品经理']
    self.assertEqual(len(replies),2)
    self.assertIn('交付模型选型',replies[-1])
    self.assertIn('已按建议修订',self.calls[-1][1])
 def test_recovery(self):
    self.start()
    self.wait('design')
    with self.mem.transaction() as data:
        f=data['projects']['default']['flows'][-1]
        f['status']='running'
        f['nodes']['ui']['state']='running'
    self.board=self.make()
    self.assertEqual(self.get()['status'],'failed')
    self.assertEqual(len(self.calls),4)
 def test_project(self):
    self.start(notes=False)
    self.wait('design')
    self.assertFalse(any('岗位训练甲' in x[1] for x in self.calls))
    pid=self.mem.handle(dict(cmd='memoryProject',project='default',title='第二组',create=True),[])['project']
    self.assertIsNone(self.board.handle(dict(cmd='flowRead',project=pid))['flow'])
    with self.assertRaises(ValueError):
        self.board.handle(dict(cmd='flowRead',project=pid,id=self.get()['id']))
 def test_reservation_and_limits(self):
    self.board.occupied=lambda r:r=='主 Agent'
    self.start()
    f=self.wait('failed')
    self.assertEqual(self.calls,[])
    self.assertEqual(f['calls'],0)
    self.board.occupied=lambda r:False
    self.action(f,'retry')
    self.wait('design')
 def test_no_early_dev(self):
    self.returns['产品经理']=['请教|后端开发|请提前做接口']
    self.start()
    self.wait('design')
    self.assertFalse(any(x[0] in ('前端开发','后端开发') for x in self.calls))
 def test_single_budget_extension(self):
    self.returns['产品经理']=['请教|模型选型|需要选型建议']
    self.start(budget=8)
    self.action(self.wait('design'),'approve')
    f=self.wait('failed')
    self.assertEqual(f['calls'],8)
    with self.assertRaises(ValueError):self.action(f,'retry')
    self.action(f,'retry',extend=True)
    self.assertEqual(self.wait('accept')['budget'],12)
    self.assertEqual(len(self.calls),10)
 def test_repeated_failure_not_accepted(self):
    self.returns['测试工程']=['退回|后端开发|缺少防重']*2
    self.start()
    self.action(self.wait('design'),'approve')
    f=self.wait('accept')
    self.assertTrue(f['blocked'])
    with self.assertRaises(ValueError):self.action(f,'approve')
    self.action(f,'revise',key='be',note='修复防重策略')
    f=self.wait('accept')
    self.assertFalse(f['blocked'])
    self.assertEqual(self.action(f,'approve')['status'],'done')
 def test_missed_consultation(self):
    self.start()
    self.wait('design')
    with self.mem.transaction() as data:
        data['projects']['default']['flows'][-1]['nodes']['pm']['answer']='草案\n请教｜模型选型｜如何排序？'
    f=self.get()
    self.assertEqual(f['pendingAsk']['peer'],'模型选型')
    self.action(f,'consult',key='pm')
    f=self.wait('design')
    self.assertEqual(f['calls'],7)
    self.assertIn('交付模型选型',self.calls[-2][1])
    self.assertEqual(self.calls[-1][0],'UI 设计')
    with self.assertRaises(ValueError):self.action(f,'consult',key='pm')
 def test_optional_roles(self):
    self.plan.pop('前端开发');self.plan.pop('UI 设计');self.plan.pop('模型选型')
    self.start()
    self.action(self.wait('design'),'approve')
    f=self.wait('accept')
    self.assertEqual(f['calls'],5)
    self.assertNotIn('ui',f['nodes'])
 def test_notes_use_side_channel(self):
    seen=[]
    def probe(role,message,model,rules=''):
        if role=='产品经理':seen.append((message,rules))
        return self.invoke(role,message,model)
    self.board.invoke=probe
    self.start()
    self.wait('design')
    self.assertNotIn('岗位训练甲',seen[0][0])
    self.assertIn('岗位训练甲',seen[0][1])
    self.assertNotIn('rules',self.get())
 def ref(self,text='续做内容甲'):
    return {'title':'Codex · 范例 / 需求','text':text}
 def quote(self,f):
    return self.board.handle(dict(cmd='flowQuote',project='default',id=f['id'],rev=f['rev']))
 def test_leader_snapshot(self):
    self.start(reference=self.ref(),notes=False)
    f=self.wait('design')
    self.assertIn('续做内容甲',self.calls[0][1])
    self.assertEqual(self.quote(f)['text'],'续做内容甲')
    self.assertEqual(f['reference']['size'],5)
    self.assertNotIn('续做内容甲',json.dumps(f,ensure_ascii=False))
    self.board=self.make()
    self.action(f,'approve')
    final=self.wait('accept')
    self.assertEqual([role for role,p,m in self.calls if '续做内容甲' in p],['主 Agent','主 Agent'])
    self.assertEqual(self.quote(final)['text'],'续做内容甲')
 def test_invalid_reference(self):
    for ref in [{},'secret',{'title':'a','text':' '},self.ref('字'*24001),{'title':'','text':'a'}]:
        with self.assertRaises(ValueError):self.start(reference=ref)
    self.assertFalse(self.calls)
 def test_add_reference_without_approving(self):
    self.start()
    f=self.wait('design')
    g=self.action(f,'context',use='next',reference=self.ref())
    self.assertEqual(g['status'],'design')
    self.assertFalse(g['approved'])
    self.assertEqual(g['calls'],f['calls'])
    self.assertEqual(g['nodes'],f['nodes'])
    with self.assertRaises(ValueError):self.action(f,'approve')
    with self.assertRaises(ValueError):self.quote(f)
    with self.assertRaises(ValueError):self.board.handle(dict(cmd='flowQuote',project='wrong',id=g['id'],rev=g['rev']))
    self.action(g,'approve')
    final=self.wait('accept')
    self.assertIn('续做内容甲',self.calls[-1][1])
    self.action(final,'context',use='summary',reference=self.ref('新片段乙'))
    newer=self.wait('accept')
    self.assertEqual(newer['calls'],final['calls']+1)
    self.assertIn('新片段乙',self.calls[-1][1])
    self.assertNotIn('续做内容甲',self.calls[-1][1])
    self.action(newer,'approve')
    with self.assertRaises(ValueError):self.action(self.get(),'context',use='next',reference=self.ref())
 def test_reference_replan_and_detach(self):
    self.start()
    f=self.wait('design')
    self.action(f,'context',use='replan',reference=self.ref())
    g=self.wait('design')
    self.assertEqual(g['calls'],8)
    self.assertIn('续做内容甲',self.calls[4][1])
    self.assertFalse(g['approved'])
    h=self.action(g,'context',use='next',reference=None)
    self.assertFalse(h.get('reference'))
    self.action(h,'approve')
    self.wait('accept')
    self.assertNotIn('续做内容甲',self.calls[-1][1])
if __name__=='__main__':unittest.main()
