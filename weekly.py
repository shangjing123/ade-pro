"""Read the current Codex account and Grok Bot's own usage snapshot, without chat or auth data."""
import json, time
from codex_bridge import session
from datetime import datetime, timezone
from pathlib import Path

GROK_ROOT = Path.home()/"Library/Application Support/Grok Bot"
def balance(used, reset, sample):
    if type(used) not in (float, int) or not 0 <= used <= 100:
        raise ValueError("missing percentage")
    if reset is not None and (type(reset) not in (float,int) or reset <= 0):
        raise ValueError("bad timestamp")
    stamp = datetime.fromtimestamp(reset, timezone.utc).isoformat() if reset else None
    return dict(left=round(100-used,2), reset=stamp, at=int(sample), window="weekly")

def codex_weekly(response):
    mapping=response.get("rateLimitsByLimitId") or {}
    bucket=mapping.get("codex") or response.get("rateLimits") or {}
    if bucket.get("limitId") not in (None, "codex"):
        raise ValueError("different product")
    for period in ("primary","secondary"):
        window=bucket.get(period) or {}
        if window.get("windowDurationMins")==10080:
            return balance(window.get("usedPercent"),window.get("resetsAt"),time.time())
    raise ValueError("no weekly limit")

def read_codex(cwd):
    with session(cwd) as request:
        return codex_weekly(request("account/rateLimits/read",{}))

def grok_weekly(blob,now):
    value=blob.get("value") or {}
    if value.get("kind")!="present" or value.get("selectedTeamId") is not None: return
    reading=value.get("reading") or {}
    usage=reading.get("usage") or {}
    if (usage.get("isSandTrial") is not False or usage.get("isTeamSeat") is not False or
        usage.get("hasNonZeroIncludedLimit") is not True or usage.get("readForTeamId") is not None):
        return
    stamp=reading["readAtMs"]/1000
    reset=usage["nextResetMs"]/1000
    if not (0<stamp<=now+30 and now<value["expiresAtMs"]/1000 and now<reset): return
    return balance(usage.get("percentUsed"),reset,stamp)

def read_grok(root=GROK_ROOT):
    # Only inspect small usage records. Do not rely on a fixed, account-specific blob name.
    status=json.loads((root/"desktop-status.json").read_bytes())
    if status.get("signedIn") is not True: return None
    samples=[]
    for path in (root/"sand-client-persistence").glob("*.blob"):
        try:
            if path.is_symlink() or not path.is_file() or path.stat().st_size>4096: continue
            data=path.read_bytes()
            if b'"nextResetMs"' not in data or b'"percentUsed"' not in data: continue
            value=grok_weekly(json.loads(data),time.time())
            if value: samples.append(value)
        except (OSError,ValueError,KeyError,TypeError,AttributeError,OverflowError):
            continue
    # Avoid selecting an arbitrary signed-in account if several accounts have cached readings.
    return samples[0] if len(samples)==1 else None
