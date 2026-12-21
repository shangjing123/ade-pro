"""PM 1.1 contract tests. Isolated vault, no external conversations or requests."""
from pathlib import Path
import tempfile, sys, unittest
sys.path.insert(0,str(Path(__file__).resolve().parent))
import team
from memory import Memory

class ProductManager(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.old=team.memory
        self.addCleanup(setattr,team,'memory',self.old)
        team.memory=Memory(self.root)
        self.pid='default'
        self.task='main'
        self.call('memoryBoot',title='项目示例')
        self.assertTrue(hasattr(team,'pm'),'缺少产品经理任务接口')
        self.refresh()

    def call(self,cmd,**kw):
        return team.handle(dict({'cmd':cmd,'project':self.pid,'module':'产品经理','task':self.task},**kw))

    def refresh(self):
        self.state=self.call('pmState')
        return self.state

    def edit(self,action,**kw):
        self.state=self.call('pmChange',version=self.state['version'],action=action,confirmedScope=True,**kw)
        self.task=self.state['task']['id']
        return self.state

    def plan(self,**kw):
        data=dict(dict(module='产品经理',project=self.pid,task=self.task,model='gemini-4-neon-medium',
                       instruction='设计流程',op='talk'),**kw)
        preview=self.call('pmPreview',**data)
        return team.pm.plan(team.memory,{**data,'pmVersion':preview['version']})

    def finish(self,answer,**kw):
        plan=self.plan(**kw)
        team.pm.complete(team.memory,plan,answer)
        self.refresh()

    def packet(self,**kw):
        p=self.plan(**kw)
        return p['text']+p['message']

    def test_isolation_and_restart(self):
        self.edit('rule',scope='task',text='首次任务限制')
        self.edit('rule',scope='project',text='预览后保存')
        self.edit('rule',scope='role',text='给出验收步骤')
        self.finish('拜访纪要回复')
        self.assertIn('拜访纪要回复',self.packet(model='gpt-test'))
        self.edit('new',title='商家准入')
        current=self.packet()
        self.assertIn('预览后保存',current)
        self.assertNotIn('拜访纪要回复',current)
        self.assertNotIn('首次任务限制',current)
        self.pid=self.call('memoryProject',create=True,title='音乐项目')['project']
        self.task='main'
        self.refresh()
        text=self.packet()
        self.assertNotIn('预览后保存',text)
        self.assertIn('给出验收步骤',text)
        self.pid='default'
        team.memory=Memory(self.root)
        self.refresh()
        self.assertIn('拜访纪要回复',self.packet())
        self.assertNotIn('拜访纪要'.encode(),(self.root/'memory.gcm').read_bytes())

    def test_review_branch_exclusions_and_own_follow_up(self):
        self.edit('original',text='原始纪要需求')
        self.edit('rule',scope='task',text='保留任务要求')
        self.edit('rule',scope='project',text='保持已确认决定')
        self.edit('rule',scope='role',text='旧模型摘录',source='excerpt')
        self.finish('旧答秘密',instruction='未发送草稿之外的旧问题')
        self.edit('branch')
        self.assertEqual(self.state['task']['parent'],'main')
        self.assertEqual(self.state['log'],[])
        body=self.packet(draft='未发送草稿',context='外部引用旧答',model='gpt-test')
        for x in ('旧答','未发送草稿','旧模型摘录','旧问题'):self.assertNotIn(x,body)
        for x in ('原始纪要需求','保留任务要求','保持已确认决定'):self.assertIn(x,body)
        self.finish('独立结论')
        self.assertIn('独立结论',self.packet())
        self.task='main'
        self.assertNotIn('独立结论',self.packet())
        self.assertIn('旧答秘密',self.packet())

    def test_snapshot_rejects_switch_of_question_material_or_selection(self):
        self.edit('rule',scope='role',text='标记说明')
        q=dict(project=self.pid,task=self.task,module='产品经理',op='talk',model='gpt-test',instruction='写需求',context='草稿甲')
        view=self.call('pmPreview',**q)
        omit=[x['id'] for x in view['items'] if x['text']=='标记说明']
        self.assertTrue(omit)
        for change in (dict(instruction='另一个问题'),dict(context='乙'),dict(omit=omit),dict(model='另一模型')):
            with self.assertRaises(ValueError):
                team.pm.plan(team.memory,{**q,**change,'pmVersion':view['version']})
        self.assertNotIn('标记说明',self.packet(omit=omit))
        self.finish('交付',omit=omit)
        self.assertEqual(self.state['log'][0]['manifest']['excluded'],omit)
        self.assertIn('标记说明',self.packet())

    def test_rules_shared_versions_tombstones_and_conflicts(self):
        self.edit('rule',scope='project',text='拜访纪要默认自动保存')
        saved=self.state
        rule=self.state['rules'][0]
        self.assertIn('自动保存',self.call('memoryRead',module='UI 设计')['notes']['project'])
        notice=self.call('pmChange',action='rule',scope='project',text='拜访纪要禁止自动保存',
                         version=saved['version'],confirmedScope=True)
        self.assertEqual(notice['conflict']['id'],rule['id'])
        self.assertEqual(self.refresh()['version'],saved['version'])
        self.edit('rule',scope='project',text='拜访纪要禁止自动保存',id=rule['id'])
        self.assertNotIn('默认自动',self.packet())
        self.edit('revert',id=rule['id'],rev=1)
        self.assertIn('默认自动',self.packet())
        self.edit('toggle',id=rule['id'])
        self.assertNotIn('默认自动',self.packet())
        self.edit('toggle',id=rule['id'])
        self.edit('trash',id=rule['id'])
        self.assertNotIn('默认自动',self.packet())
        self.edit('restore',id=rule['id'])
        self.assertIn('默认自动',self.packet())
        with self.assertRaises(ValueError):
            self.call('pmChange',action='new',title='不应创建',version=saved['version'])

    def test_existing_center_edits_are_authoritative(self):
        self.edit('rule',scope='project',text='旧条款')
        old=self.call('memoryRead',module='前端开发')
        self.call('memorySave',module='前端开发',version=old['version'],notes={**old['notes'],'project':'新条款'})
        self.assertNotIn('旧条款',self.packet())
        self.assertIn('新条款',self.packet())
        self.assertEqual(self.call('memoryRead',module='前端开发')['history'],[])

    def test_shared_scope_requires_explicit_approval(self):
        with self.assertRaises(ValueError):
            self.call('pmChange',action='rule',scope='role',text='不得默认扩散',version=self.state['version'])
        self.assertNotIn('不得默认扩散',self.packet())

    def test_answer_source_and_one_turn_exclusions(self):
        self.finish('只从回答摘录的旧方案')
        self.edit('rule',scope='task',text='旧方案摘录',source='excerpt',turn=self.state['log'][0]['id'])
        self.edit('rule',scope='task',text='仅在第一轮暂不需要')
        key=self.state['rules'][-1]['id']
        self.edit('branch',omit=[key])
        self.assertNotIn('旧方案',self.packet())
        self.assertIn('第一轮暂不需要',self.packet())
        self.assertNotIn('第一轮暂不需要',self.packet(omit=[key]))

    def test_accepted_delivery_survives_forgotten_chat(self):
        self.finish('唯一成稿')
        self.edit('accept',turn=self.state['log'][0]['id'])
        self.edit('forget',all=True)
        self.assertEqual(len(self.state['log']),0)
        self.assertEqual(self.refresh()['delivery']['answer'],'唯一成稿')
        self.edit('revoke')
        self.assertIsNone(self.refresh()['delivery'])

    def test_migration_and_private_mode(self):
        p=dict(module='产品经理',project=self.pid,op='talk',instruction='升级前')
        v=self.call('memoryPreview',**p)
        team.memory.complete(team.memory.plan({**p,'memoryVersion':v['version']}),'原有记录')
        self.assertIn('原有记录',self.packet())
        self.assertNotIn('原有记录',self.packet(memoryMode='off'))
        self.finish('本轮专属',memoryMode='off')
        self.assertNotIn('本轮专属',self.packet())
        self.refresh()
        self.edit('new',title='新任务')
        self.assertNotIn('原有记录',self.packet())

    def test_explicit_delivery_not_changed_by_new_replies(self):
        self.finish('交付甲')
        self.edit('accept',turn=self.state['log'][0]['id'])
        accepted=self.state['delivery']
        self.finish('另一次讨论')
        self.edit('branch')
        self.finish('另一意见')
        self.assertEqual(self.state['delivery'],accepted)
        self.assertEqual(accepted['answer'],'交付甲')
        with self.assertRaises(ValueError):
            self.edit('accept',turn=self.state['log'][0]['id'])

if __name__=='__main__':unittest.main()
