"""Reserved credential slot. No read-back or model dispatch endpoint."""
import os
from pathlib import Path
import tempfile
import threading
from local_vault import protect

_guard = threading.Lock()

def handle(request, directory):
    if not isinstance(request, dict):
        raise ValueError("无效的密钥设置。")
    slot = Path(directory) / "provider.gcm"
    key = slot.with_suffix(".key")
    with _guard:
        command = request.get("cmd")
        if command == "save":
            value = request.get("value")
            if not isinstance(value, str) or not 1 <= len(value) <= 4096 or any(
                not 33 <= ord(c) <= 126 for c in value
            ):
                raise ValueError("请输入有效的 API Key，请勿包含空格或换行。")
            encrypted = protect("save", value.encode("ascii"), key)
            if not encrypted:
                raise RuntimeError("未能保存密钥。")
            temp = tempfile.NamedTemporaryFile(dir=directory, delete=False)
            try:
                with temp:
                    temp.write(encrypted)
                    temp.flush()
                    os.fsync(temp.fileno())
                os.replace(temp.name, slot)
            finally:
                Path(temp.name).unlink(missing_ok=True)
        elif command == "clear":
            slot.unlink(missing_ok=True)
            key.unlink(missing_ok=True)
        elif command != "status":
            raise ValueError("不支持此密钥操作。")
        return {"configured": slot.is_file() and key.is_file()}
