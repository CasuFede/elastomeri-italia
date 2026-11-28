"""Servizio di notifica su bot Telegram."""
import html
import logging
from datetime import datetime, timezone
from typing import Optional

from core.http_client import post_json

logger = logging.getLogger("poliurea.telegram")


async def invia_messaggio_telegram(
    token: Optional[str],
    chat_id: Optional[str],
    testo_messaggio: str,
) -> None:
    if not token or not chat_id:
        logger.warning("Credenziali Telegram mancanti nei secrets del Worker.")
        return

    if len(testo_messaggio) > 3900:
        testo_messaggio = (
            testo_messaggio[:3800]
            + "\n\n<i>[Messaggio troncato per limiti di lunghezza Telegram]</i>"
        )
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {
        "chat_id": chat_id,
        "text": testo_messaggio,
        "parse_mode": "HTML",
    }

    await post_json(url=url, payload=payload, label="Telegram")


async def invia_notifica_telegram(
    nome: str,
    email: str,
    telefono: str,
    servizio: str,
    messaggio: str,
    token: Optional[str],
    chat_id: Optional[str],
) -> None:
    testo_messaggio = (
        f"🚀 <b>Nuovo Preventivo Poliurea System!</b>\n\n"
        f"👤 <b>Nome:</b> {html.escape(nome)}\n"
        f"📧 <b>Email:</b> {html.escape(email)}\n"
        f"📞 <b>Telefono:</b> {html.escape(telefono)}\n"
        f"🛠 <b>Servizio:</b> {html.escape(servizio)}\n"
        f"💬 <b>Messaggio:</b>\n{html.escape(messaggio or 'Nessun messaggio specificato')}"
    )
    await invia_messaggio_telegram(token, chat_id, testo_messaggio)


async def invia_notifica_recupero_telegram(
    nome: str,
    email: str,
    token: Optional[str],
    chat_id: Optional[str],
) -> None:
    adesso = datetime.now(timezone.utc).strftime("%d/%m/%Y alle %H:%M UTC")
    testo_messaggio = (
        f"🔐 <b>Richiesta Recupero Password Area Clienti</b>\n\n"
        f"👤 <b>Cliente:</b> {html.escape(nome)}\n"
        f"📧 <b>Email:</b> {html.escape(email)}\n"
        f"⏰ <b>Data:</b> {adesso}\n\n"
        f"ℹ️ <i>Il cliente ha richiesto il ripristino delle credenziali di accesso. Accedi alla scheda 'Account clienti' nel pannello Admin per reimpostare la sua password.</i>"
    )
    await invia_messaggio_telegram(token, chat_id, testo_messaggio)
