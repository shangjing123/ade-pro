"""Isolated checks. Only synthetic values, no network or real user records."""
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parent))
import key_slot
import local_vault

class KeySlotTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        storage = patch.object(local_vault, "STORE", self.folder)
        storage.start()
        self.addCleanup(storage.stop)

    def request(self, command, **params):
        return key_slot.handle(dict(cmd=command, **params), self.folder)

    def test_write_replace_clear(self):
        self.assertEqual(self.request("status"), {"configured": False})
        for example in ["fixture-one", "fixture-two"]:
            self.assertEqual(self.request("save", value=example), {"configured": True})
            ciphertext = self.folder/"provider.gcm"
            keyfile = self.folder/"provider.key"
            for path in (ciphertext, keyfile):
                self.assertEqual(path.stat().st_mode & 0o777, 0o600)
            self.assertNotIn(example.encode(),ciphertext.read_bytes())
            self.assertEqual(local_vault.protect("load",ciphertext.read_bytes(),keyfile),example.encode())
        self.assertEqual(self.request("clear"), {"configured": False})
        self.assertFalse(ciphertext.exists() or keyfile.exists())

    def test_no_read_or_invalid_input(self):
        for value in ("","a b","a\nb","x"*4097, [], None):
            with self.assertRaises(ValueError):
                self.request("save",value=value)
        with self.assertRaises(ValueError):
            self.request("read")
        self.assertEqual(self.request("status"),{"configured":False})

    def test_failed_replace_keeps_previous(self):
        path = self.folder/"provider.gcm"
        path.write_bytes(b"before")
        with patch.object(key_slot,"protect",return_value=b"after"),patch.object(key_slot.os,"replace",side_effect=OSError):
            with self.assertRaises(OSError):
                self.request("save",value="example")
        self.assertEqual(path.read_bytes(), b"before")
        self.assertEqual(list(self.folder.iterdir()), [path])

if __name__=="__main__":
    unittest.main()
