#!/bin/zsh
# Promise Lab: local only. Open http://localhost:8770 after starting.
cd "$(dirname "$0")" && exec .venv/bin/python server.py
