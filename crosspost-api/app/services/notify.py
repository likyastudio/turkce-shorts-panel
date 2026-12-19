"""Yayın hatası bildirimi (Telegram). TELEGRAM_BOT_TOKEN ve TELEGRAM_CHAT_ID tanımlı değilse sessizce atlanır."""
from __future__ import annotations
import os
import threading
import requests


def _send(text: str) -> None:
    token = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
    chat = os.getenv("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat:
        return
    try:
        requests.post(
            f"https://api.telegram.org/bot{token}/sendMessage",
            json={"chat_id": chat, "text": text[:3500], "disable_web_page_preview": True},
            timeout=10,
        )
    except Exception as e:  # bildirim hatası yayını asla etkilemesin
        print(f"[notify] Telegram gönderilemedi: {type(e).__name__}")


def notify_failure(post_id: int, error: str | None) -> None:
    """Arka planda gönderir; yayın akışını bloklamaz."""
    text = f"⚠️ Likya Studio: yayın hatası (plan #{post_id})\n{(error or 'Bilinmeyen hata')[:600]}\nhttps://studio.likyastudios.live/#schedule"
    threading.Thread(target=_send, args=(text,), daemon=True).start()
