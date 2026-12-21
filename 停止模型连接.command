#!/bin/bash
set -eu
cd "$(dirname "$0")"
umask 077
exec /usr/bin/python3 -IB launch.py --stop
