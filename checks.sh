#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
for script in *.js *.cjs gemini_reader/*.js docs/*.js; do
    if test -f "$script"; then node --check "$script"; fi
done
python3 -IB -c 'from pathlib import Path; [compile(f.read_bytes(),str(f),"exec") for f in Path(".").glob("*.py")]'
for suite in check_key_slot.py check_memory.py check_pm.py check_gemini.py check_week.py check_collab.py; do
    python3 -IB "$suite"
done
node check_week.js
