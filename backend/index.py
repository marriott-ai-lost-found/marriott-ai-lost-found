"""Entrypoint Vercel (serverless): ekspos Flask `app` sebagai WSGI.

Vercel mendeteksi framework Flask dari requirements.txt dan variabel `app`
di file ini. Untuk pengembangan lokal tetap gunakan `python run.py`.
"""
from app import create_app

app = create_app()
