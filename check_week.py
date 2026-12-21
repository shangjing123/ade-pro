"""Gemini usage tests. Use a temporary account, isolated readings and a simulated clock."""
import hashlib, json, sys, tempfile, time, unittest, uuid
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parent))
import catalog, gemini_bridge, team
from gemini_usage import GeminiUsage


class UsageTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name)/'weekly.json'
        self.store = GeminiUsage(self.path)
        self.assertIsNone(self.store.public()['account'])
        email = 'example@example.test'
        self.store.bind(email, 'Test')
        self.account = self.store.public()['account']
        self.data = dict(accountId=self.account['id'], confirmed=True, window='weekly',
                         used=32.75, reset=int(time.time())+600)
        self.web = dict(window='weekly', accountHash=hashlib.sha256(email.encode()).hexdigest(),
                        used=11, reset=self.data['reset'], at=time.time())
        for module in (catalog, team, gemini_bridge):
            p = patch.object(module, 'gemini_usage', self.store)
            p.start()
            self.addCleanup(p.stop)

    def test_no_fallback_or_mixing(self):
        group = dict(name='Gemini Models', buckets=[dict(window='weekly', left=37)])
        with patch.dict(catalog.state, groups=[group]):
            self.assertIsNone(catalog.catalog()['geminiApp']['weekly'])
            team.handle(dict(cmd='geminiWeek', **self.data))
            snapshot = catalog.catalog()
            self.assertEqual(snapshot['groups'][0]['buckets'][0]['left'],37)
            self.assertEqual(snapshot['geminiApp']['weekly']['left'],67.25)
            self.assertEqual(snapshot['geminiApp']['weekly']['source'],'manual')
            self.assertNotIn('accountHash',json.dumps(snapshot['geminiApp']))
            self.assertNotIn('example@example.test',self.path.read_text())
            self.assertEqual(self.path.stat().st_mode & 0o077, 0)
            self.assertEqual(GeminiUsage(self.path).public(), snapshot['geminiApp'])
            with patch('time.time',return_value=self.data['reset']):
                self.assertIsNone(catalog.catalog()['geminiApp']['weekly'])

    def test_validation(self):
        for key, bad in [('accountId','another'),('confirmed',False),('window','5h'),('used',101),
                         ('used',-2),('used',True),('used',float('nan')),('reset',time.time()-1),
                         ('reset',time.time()+8*86400),('reset',None)]:
            with self.assertRaises(ValueError):
                self.store.save({**self.data,key:bad})
        self.assertIsNone(self.store.public()['weekly'])
        for value in (0,100):
            self.assertEqual(self.store.save(dict(self.data,used=value))['weekly']['left'],100-value)

    def test_signed_web(self):
        def deliver(data):
            nonce = str(uuid.uuid4())
            body = json.dumps(dict(op='usage', **data))
            return gemini_bridge.exchange('test',nonce,body,gemini_bridge.signed('test',nonce,body))
        deliver(self.web)
        before = self.store.public()['weekly']
        self.assertEqual((before['left'],before['source']), (89,'web'))
        for key,value in [('accountHash','a'*64),('window','5h'),('at',time.time()-300)]:
            with self.assertRaises(ValueError):
                deliver({**self.web,key:value})
            self.assertEqual(self.store.public()['weekly'],before)
        with self.assertRaises(ValueError):
            gemini_bridge.exchange('test',str(uuid.uuid4()),'{}','bad')
        with self.assertRaises(ValueError):
            self.store.bind('other@example.test','Other')
        with patch.object(gemini_bridge.bridge, 'ask',return_value={**self.web,'accountHash':'mismatch'}):
            with self.assertRaises(ValueError):team.handle(dict(cmd='syncGeminiWeek'))
        self.assertEqual(self.store.public()['weekly'],before)

if __name__=='__main__':unittest.main()
