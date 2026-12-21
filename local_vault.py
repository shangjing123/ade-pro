"""Use the existing local CryptoKit helper with separate keys for each ADE dataset."""
import os, secrets, subprocess, threading
from pathlib import Path
from alma_bridge import STORE

_lock = threading.Lock()

def protect(mode, data, keyfile):
    binary = STORE / "GeminiCache"
    source = Path(__file__).resolve().parent / "GeminiCache.swift"
    with _lock:
        if mode == "save" and not keyfile.exists():
            with open(keyfile, "xb", opener=lambda n,f: os.open(n,f,0o600)) as stream:
                stream.write(secrets.token_bytes(32))
        key = keyfile.read_bytes()
        if len(key)!=32:
            raise ValueError("本机记录密钥不可用。")
        if not binary.is_file() or source.stat().st_mtime>binary.stat().st_mtime:
            subprocess.run(["/usr/bin/swiftc", str(source), "-o", str(binary)], check=True,
                           capture_output=True, timeout=90)
    return subprocess.run([str(binary),mode], input=key+data, capture_output=True,
                          check=True, timeout=10).stdout
