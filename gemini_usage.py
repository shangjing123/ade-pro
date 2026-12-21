"""Account-bound Gemini Apps weekly readings. Never use a model provider as a fallback."""
from datetime import datetime, timezone
import hashlib, json, os, re, secrets, threading, time

from alma_bridge import STORE


def reading(used, reset, at, source, now):
    # The caller has already selected the weekly window. Reject stale reset dates.
    if type(used) not in (int, float) or not 0 <= used <= 100:
        raise ValueError("请填写每周已使用的百分比，范围为 0 到 100。")
    if type(at) not in (int, float) or not 0 < at <= now + 30:
        raise ValueError("请核对本机时间。")
    if type(reset) not in (int, float) or not max(at, now) < reset <= at + 7*86400 + 3600:
        raise ValueError("请填写未来一周内的每周重置时间。")
    if source not in ('manual', 'web'):
        raise ValueError("未知的用量来源。")
    return dict(left=round(100-used, 2), reset=datetime.fromtimestamp(reset, timezone.utc).isoformat(),
                at=int(at), window="weekly", source=source)


class GeminiUsage:
    def __init__(self, path):
        self.path = path
        self.lock = threading.RLock()
        self.pin = None
        self.sample = None
        try:
            saved = json.loads(path.read_text())
            pin = saved['account']
            if (re.fullmatch('[0-9a-f]{64}', pin['hash']) and
                    re.fullmatch('[0-9a-f]{24}', pin['id']) and
                    isinstance(pin['label'], str) and isinstance(pin['mask'], str)):
                self.pin = pin
                self.sample = saved.get('sample')
        except (OSError, ValueError, KeyError, TypeError):
            pass

    def _write(self, pin, sample):
        tmp = self.path.with_suffix('.' + secrets.token_hex(8) + '.tmp')
        try:
            with open(tmp, 'x', opener=lambda name, flags: os.open(name, flags, 0o600)) as out:
                json.dump(dict(account=pin, sample=sample), out)
            os.replace(tmp, self.path)
        finally:
            tmp.unlink(missing_ok=True)
        self.pin, self.sample = pin, sample

    def bind(self, email, label):
        # Local setup only. Changing the CLI login must never move the Gemini binding.
        email = email.strip().lower()
        if not re.fullmatch(r'[a-z0-9._+-]{4,64}@[a-z0-9.-]+', email):
            raise ValueError("请核对 Gemini 账号。")
        user, domain = email.split('@')
        digest = hashlib.sha256(email.encode()).hexdigest()
        with self.lock:
            if self.pin and self.pin['hash'] != digest:
                raise ValueError("已绑定其他账号，请先核对本机配置。")
            self._write(dict(hash=digest, mask=user[:2]+'***'+user[-2:]+'@'+domain,
                             label=label.strip()[:64], id=self.pin['id'] if self.pin else secrets.token_hex(12)), self.sample)

    def public(self):
        with self.lock:
            if not self.pin:
                return dict(account=None, weekly=None)
            week = None
            if self.sample:
                try:
                    if self.sample['id'] == self.pin['id'] and self.sample['window'] == 'weekly':
                        week = reading(self.sample['used'], self.sample['reset'], self.sample['at'],
                                       self.sample['source'], time.time())
                except (KeyError, ValueError, TypeError, OverflowError):
                    pass
            return dict(account={k:self.pin[k] for k in ('id', 'label', 'mask')}, weekly=week)

    def save(self, data, *, web=False):
        with self.lock:
            if not self.pin:
                raise ValueError("尚未绑定 Gemini 账号。")
            now = time.time()
            if web:
                if data.get('accountHash') != self.pin['hash']:
                    raise ValueError("Gemini 网页账号不一致，未更新。")
                at = data.get('at')
                if type(at) not in (int, float) or not now-120 <= at <= now+5:
                    raise ValueError("请刷新 Gemini 用量页。")
            else:
                if data.get('accountId') != self.pin['id'] or data.get('confirmed') is not True:
                    raise ValueError("请先核对 Gemini 账号。")
                at = now
            if data.get('window') != 'weekly':
                raise ValueError("仅接受 Gemini 应用的每周限额。")
            source = 'web' if web else 'manual'
            reading(data.get('used'), data.get('reset'), at, source, now)
            old = self.public()['weekly']
            if old and at < self.sample['at']:
                raise ValueError("已有更新的用量记录。")
            self._write(self.pin, dict(used=data['used'], reset=data['reset'], at=at, source=source,
                                      id=self.pin['id'], window='weekly'))
            return self.public()


usage = GeminiUsage(STORE/'gemini-usage.json')
