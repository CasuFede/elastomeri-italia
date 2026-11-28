"""Template HTML e di testo per le comunicazioni email di Poliurea System.

Isola la logica di markup, escaping e formattazione email dai meccanismi di trasporto SMTP/Brevo.
Design allineato alla palette chiara del brand (#F5F5F7 / #FFFFFF / #1D1D1F / #0071E3).
"""
import html
from datetime import datetime, timezone
from typing import Any, Protocol


class PreventivoInfo(Protocol):
    nome: str
    email: Any
    telefono: str
    servizio: str
    messaggio: Any


def _email_shell(
    subject: str,
    kicker: str,
    title: str,
    body_html: str,
    footer_subtitle: str = "Genova / Liguria e Nord Italia · poliureasystem.it · info@poliureasystem.it",
) -> str:
    return f"""<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F5F5F7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1D1D1F;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #F5F5F7; padding: 36px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 620px; background-color: #FFFFFF; border: 1px solid #D2D2D7; border-radius: 20px; overflow: hidden; box-shadow: 0 12px 32px rgba(29,29,31,0.06);" cellspacing="0" cellpadding="0">
          <tr>
            <td style="padding: 32px 36px 24px; border-bottom: 1px solid #E5E7EB; background-color: #FFFFFF;">
              <span style="font-size: 11px; font-weight: 800; letter-spacing: 0.12em; color: #0064CC; text-transform: uppercase; display: block; margin-bottom: 6px;">{html.escape(kicker)}</span>
              <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #1D1D1F; letter-spacing: -0.02em;">{html.escape(title)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding: 30px 36px 24px;">
              {body_html}
            </td>
          </tr>
          <tr>
            <td style="padding: 22px 36px; background-color: #F5F5F7; border-top: 1px solid #E5E7EB; text-align: center;">
              <p style="margin: 0 0 6px; font-size: 12px; font-weight: 700; color: #1D1D1F;">Poliurea System · Impermeabilizzazioni Continue Senza Demolizioni</p>
              <p style="margin: 0; font-size: 11px; color: #6E6E73;">{html.escape(footer_subtitle)}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def build_conferma_preventivo_email(
    dati: PreventivoInfo,
    id_preventivo: int,
    totale_foto: int,
) -> tuple[str, str, str]:
    """Genera (subject, html_content, text_content) per la conferma di ricezione preventivo al cliente."""
    subject = f"Poliurea System · Conferma richiesta preventivo #{id_preventivo}"
    dettagli_puliti = html.escape(str(dati.messaggio or "")).replace("\n", "<br>")
    foto_info = f"{totale_foto} foto allegata/e" if totale_foto > 0 else "Nessuna foto allegata"

    body_html = f"""
              <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: #1D1D1F;">
                Gentile <strong>{html.escape(dati.nome)}</strong>,
              </p>
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.65; color: #424245;">
                Grazie per averci contattato. Abbiamo registrato con successo la tua richiesta di preventivo per l'intervento di impermeabilizzazione.
              </p>

              <div style="background-color: #F5F5F7; border: 1px solid #D2D2D7; border-radius: 14px; padding: 20px 24px; margin-bottom: 28px;">
                <p style="margin: 0 0 14px; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #0064CC;">
                  Riepilogo della tua richiesta
                </p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size: 14px; line-height: 1.6;">
                  <tr>
                    <td style="padding: 6px 0; color: #6E6E73; width: 40%; vertical-align: top;">Numero Pratica:</td>
                    <td style="padding: 6px 0; color: #1D1D1F; font-weight: 700;">#{id_preventivo}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #6E6E73; vertical-align: top;">Intervento richiesto:</td>
                    <td style="padding: 6px 0; color: #0064CC; font-weight: 700;">{html.escape(dati.servizio)}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #6E6E73; vertical-align: top;">Recapito telefonico:</td>
                    <td style="padding: 6px 0; color: #1D1D1F;">{html.escape(dati.telefono)}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #6E6E73; vertical-align: top;">Email:</td>
                    <td style="padding: 6px 0; color: #1D1D1F;">{html.escape(str(dati.email))}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #6E6E73; vertical-align: top;">Foto allegate:</td>
                    <td style="padding: 6px 0; color: #424245;">{foto_info}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #6E6E73; vertical-align: top;">Dettagli forniti:</td>
                    <td style="padding: 6px 0; color: #1D1D1F; font-size: 13px;">{dettagli_puliti}</td>
                  </tr>
                </table>
              </div>

              <h2 style="margin: 0 0 16px; font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #1D1D1F;">
                Come funziona adesso: i prossimi passi
              </h2>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 26px;">
                <tr>
                  <td style="width: 42px; vertical-align: top; padding-bottom: 16px;">
                    <div style="width: 30px; height: 30px; border-radius: 50%; background-color: #E8F2FC; border: 1px solid #B5CCE4; color: #0064CC; font-weight: 800; font-size: 13px; text-align: center; line-height: 30px;">1</div>
                  </td>
                  <td style="vertical-align: top; padding-bottom: 16px;">
                    <h3 style="margin: 0 0 4px; font-size: 14px; font-weight: 700; color: #1D1D1F;">Chiamata telefonica preliminare</h3>
                    <p style="margin: 0; font-size: 13px; line-height: 1.55; color: #6E6E73;">
                      Un nostro tecnico specializzato ti contatterà al numero <strong style="color: #1D1D1F;">{html.escape(dati.telefono)}</strong> per approfondire lo stato dell'infiltrazione e le caratteristiche della superficie.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="width: 42px; vertical-align: top; padding-bottom: 16px;">
                    <div style="width: 30px; height: 30px; border-radius: 50%; background-color: #E8F2FC; border: 1px solid #B5CCE4; color: #0064CC; font-weight: 800; font-size: 13px; text-align: center; line-height: 30px;">2</div>
                  </td>
                  <td style="vertical-align: top; padding-bottom: 16px;">
                    <h3 style="margin: 0 0 4px; font-size: 14px; font-weight: 700; color: #1D1D1F;">Sopralluogo tecnico di persona</h3>
                    <p style="margin: 0; font-size: 13px; line-height: 1.55; color: #6E6E73;">
                      Concorderemo una visita diretta in cantiere per i rilievi geometrici e la verifica del supporto per definire il ciclo impermeabilizzante ideale.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="width: 42px; vertical-align: top;">
                    <div style="width: 30px; height: 30px; border-radius: 50%; background-color: #E8F2FC; border: 1px solid #B5CCE4; color: #0064CC; font-weight: 800; font-size: 13px; text-align: center; line-height: 30px;">3</div>
                  </td>
                  <td style="vertical-align: top;">
                    <h3 style="margin: 0 0 4px; font-size: 14px; font-weight: 700; color: #1D1D1F;">Preventivo e credenziali Area Clienti</h3>
                    <p style="margin: 0; font-size: 13px; line-height: 1.55; color: #6E6E73;">
                      A seguito del sopralluogo riceverai la proposta economica dettagliata e le <strong style="color: #1D1D1F;">credenziali personali di accesso all'Area Clienti</strong> per seguire l'avanzamento dei lavori e i documenti tecnici.
                    </p>
                  </td>
                </tr>
              </table>

              <div style="background-color: #E8F2FC; border: 1px solid #B5CCE4; border-radius: 12px; padding: 16px 20px; text-align: center;">
                <p style="margin: 0 0 6px; font-size: 13px; color: #1D1D1F;">
                  Hai un'infiltrazione attiva urgente o vuoi aggiungere dettagli?
                </p>
                <p style="margin: 0; font-size: 14px; font-weight: 700; color: #0064CC; line-height: 1.6;">
                  Rispondi a questa email o chiamaci:<br />
                  Luigi <a href="tel:+393441366523" style="color: #0064CC; text-decoration: none;">+39 344 136 6523</a> · Alessandro <a href="tel:+393484052908" style="color: #0064CC; text-decoration: none;">+39 348 405 2908</a>
                </p>
              </div>
    """

    html_content = _email_shell(
        subject=subject,
        kicker="Poliurea System · Impermeabilizzazioni",
        title=f"Conferma ricezione preventivo #{id_preventivo}",
        body_html=body_html,
    )

    text_content = f"""POLIUREA SYSTEM - CONFERMA RICEZIONE RICHIESTA #{id_preventivo}

Gentile {dati.nome},
abbiamo ricevuto con successo la tua richiesta di preventivo.

RIEPILOGO PRATICA:
- Pratica: #{id_preventivo}
- Intervento: {dati.servizio}
- Recapito telefonico: {dati.telefono}
- Email: {dati.email}
- Foto allegate: {foto_info}
- Dettagli:
{dati.messaggio or ''}

I PROSSIMI PASSI:
1. Chiamata telefonica preliminare: un nostro tecnico ti contatterà al numero {dati.telefono} per approfondire le specifiche tecniche.
2. Sopralluogo e visita di persona: fisseremo una visita di persona in cantiere per le misurazioni e la valutazione tecnica del supporto.
3. Invio preventivo e credenziali Area Clienti: se tutto va bene a seguito del sopralluogo, ti invieremo il preventivo dettagliato e le credenziali di accesso alla tua Area Clienti via email.

Per qualsiasi necessità puoi scriverci a info@poliureasystem.it o chiamarci: Luigi +39 344 136 6523 · Alessandro +39 348 405 2908.

Poliurea System
info@poliureasystem.it - poliureasystem.it"""

    return subject, html_content, text_content


def build_credenziali_cliente_email(
    nome: str,
    email: str,
    password_temporanea: str,
) -> tuple[str, str, str]:
    """Genera (subject, html_content, text_content) con le credenziali per il primo accesso."""
    subject = "Poliurea System · Le tue credenziali di accesso all'Area Clienti"

    body_html = f"""
              <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: #1D1D1F;">
                Gentile <strong>{html.escape(nome)}</strong>,
              </p>
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.65; color: #424245;">
                Abbiamo attivato il tuo account personale per l'accesso all'<strong>Area Clienti</strong> di Poliurea System.
              </p>

              <div style="background-color: #F5F5F7; border: 1px solid #0071E3; border-radius: 14px; padding: 22px; margin-bottom: 22px;">
                <p style="margin: 0 0 16px; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #0064CC;">
                  Le tue credenziali di accesso
                </p>
                <div style="margin-bottom: 14px;">
                  <span style="display: block; font-size: 11px; color: #6E6E73; text-transform: uppercase; font-weight: 700; margin-bottom: 4px;">Username (Email):</span>
                  <span style="display: block; font-size: 15px; font-weight: 700; color: #1D1D1F; font-family: monospace;">{html.escape(email)}</span>
                </div>
                <div>
                  <span style="display: block; font-size: 11px; color: #6E6E73; text-transform: uppercase; font-weight: 700; margin-bottom: 6px;">Password temporanea:</span>
                  <span style="display: inline-block; background-color: #FFFFFF; border: 1px solid #D2D2D7; border-radius: 8px; padding: 8px 14px; font-size: 15px; font-weight: 700; color: #0064CC; font-family: monospace;">{html.escape(password_temporanea)}</span>
                </div>
              </div>

              <div style="background-color: #FEF3C7; border: 1px solid #F59E0B; border-radius: 12px; padding: 14px 18px; margin-bottom: 26px;">
                <p style="margin: 0; font-size: 13px; color: #92400E; line-height: 1.55;">
                  <strong>Primo accesso obbligatorio:</strong> Per garantire la massima sicurezza del tuo account, al primo accesso ti verrà richiesto di sostituire questa password temporanea con una nuova password personale.
                </p>
              </div>

              <div style="text-align: center; margin: 28px 0 18px;">
                <a href="https://poliureasystem.it/area-clienti" style="display: inline-block; background-color: #0071E3; color: #FFFFFF; font-size: 14px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 999px;">
                  Accedi all'Area Clienti →
                </a>
              </div>
              <p style="text-align: center; margin: 0; font-size: 12px; color: #6E6E73;">
                Oppure copia questo link nel browser: <a href="https://poliureasystem.it/area-clienti" style="color: #0064CC; text-decoration: none;">https://poliureasystem.it/area-clienti</a>
              </p>
    """

    html_content = _email_shell(
        subject=subject,
        kicker="Poliurea System · Area Riservata",
        title="Le tue credenziali di accesso",
        body_html=body_html,
        footer_subtitle="Email: info@poliureasystem.it · Web: poliureasystem.it",
    )

    text_content = f"""POLIUREA SYSTEM - Le tue credenziali di accesso all'Area Clienti

Gentile {nome},
abbiamo attivato il tuo account personale per l'accesso all'Area Clienti di Poliurea System.

LE TUE CREDENZIALI:
- Username (Email): {email}
- Password temporanea: {password_temporanea}

Link di accesso: https://poliureasystem.it/area-clienti

IMPORTANTE:
Al tuo primo accesso ti verrà richiesto obbligatoriamente di sostituire questa password temporanea con una nuova password sicura a tua scelta.

Poliurea System
info@poliureasystem.it - poliureasystem.it"""

    return subject, html_content, text_content


def build_recupero_password_email(
    nome: str,
    email: str,
    reset_url: str,
) -> tuple[str, str, str]:
    """Genera (subject, html_content, text_content) con link monouso sicuro per reimpostare la password."""
    subject = "Poliurea System · Link sicuro per reimpostare la password"
    current_year = datetime.now(timezone.utc).year
    safe_reset_url = html.escape(reset_url, quote=True)

    body_html = f"""
              <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: #1D1D1F;">
                Gentile <strong>{html.escape(nome)}</strong>,
              </p>
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.65; color: #424245;">
                Abbiamo ricevuto una richiesta di ripristino password per l'account <strong>{html.escape(email)}</strong> sull'<strong>Area Clienti</strong> di Poliurea System. La tua password attuale resta valida finché non completi la procedura dal pulsante qui sotto.
              </p>
              <div style="background-color: #E8F2FC; border: 1px solid #B5CCE4; border-radius: 12px; padding: 14px 18px; margin-bottom: 24px;">
                <p style="margin: 0; font-size: 13px; color: #1D1D1F; line-height: 1.55;">
                  <strong>Link monouso valido 30 minuti:</strong> clicca il pulsante per scegliere subito una nuova password sicura. Se non hai richiesto tu il ripristino, puoi ignorare questa email in sicurezza.
                </p>
              </div>
              <div style="text-align: center; margin: 28px 0 20px;">
                <a href="{safe_reset_url}" style="display: inline-block; background-color: #0071E3; color: #FFFFFF; font-size: 14px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 999px;">
                  Imposta Nuova Password →
                </a>
              </div>
              <p style="margin: 20px 0 0; font-size: 12px; color: #6E6E73; line-height: 1.5; text-align: center; word-break: break-all;">
                Se il pulsante non funziona, copia questo link nel browser:<br />
                <a href="{safe_reset_url}" style="color: #0064CC; text-decoration: none;">{safe_reset_url}</a>
              </p>
    """

    html_content = _email_shell(
        subject=subject,
        kicker="Poliurea System · Recupero Password",
        title="Reimposta la tua password",
        body_html=body_html,
        footer_subtitle=f"© {current_year} Poliurea System · Genova / Liguria · Tel. Luigi +39 344 136 6523 · Alessandro +39 348 405 2908",
    )

    text_content = f"""Poliurea System · Link sicuro per reimpostare la password

Gentile {nome},
abbiamo ricevuto una richiesta di ripristino password per l'account {email} sull'Area Clienti.

Clicca o copia questo link (monouso, valido 30 minuti) per impostare la tua nuova password:
{reset_url}

Se non hai effettuato tu questa richiesta, puoi ignorare questa email: la tua password attuale non è stata modificata.

Poliurea System - info@poliureasystem.it - Luigi +39 344 136 6523 · Alessandro +39 348 405 2908
"""

    return subject, html_content, text_content


def build_chiarimenti_preventivo_email(
    nome: str,
    preventivo_id: int,
    servizio: str,
    messaggio_chiarimenti: str,
) -> tuple[str, str, str]:
    """Genera (subject, html_content, text_content) per richiesta chiarimenti o note su un preventivo."""
    subject = f"Poliurea System · Richiesta chiarimenti per il tuo preventivo #{preventivo_id}"
    chiarimenti_puliti = html.escape(messaggio_chiarimenti or "").replace("\n", "<br>")

    body_html = f"""
              <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: #1D1D1F;">
                Gentile <strong>{html.escape(nome)}</strong>,
              </p>
              <p style="margin: 0 0 22px; font-size: 14px; line-height: 1.65; color: #424245;">
                In merito alla tua richiesta di preventivo <strong>#{preventivo_id}</strong> ({html.escape(servizio or 'Intervento')}), il nostro staff tecnico ha inserito la seguente richiesta di chiarimenti o documentazione integrativa:
              </p>

              <div style="background-color: #F5F5F7; border-left: 4px solid #0071E3; border-top: 1px solid #D2D2D7; border-right: 1px solid #D2D2D7; border-bottom: 1px solid #D2D2D7; border-radius: 12px; padding: 20px 22px; margin-bottom: 24px;">
                <p style="margin: 0 0 10px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #0064CC;">
                  Indicazioni dal nostro ufficio tecnico:
                </p>
                <div style="font-size: 14px; line-height: 1.6; color: #1D1D1F;">
                  {chiarimenti_puliti}
                </div>
              </div>

              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.65; color: #424245;">
                Puoi consultare questo aggiornamento direttamente all'interno della tua <strong>Area Clienti</strong> riservata, oppure puoi rispondere a questa email inviando i chiarimenti o le foto richieste.
              </p>

              <div style="text-align: center; margin: 28px 0 18px;">
                <a href="https://poliureasystem.it/area-clienti" style="display: inline-block; background-color: #0071E3; color: #FFFFFF; font-size: 14px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 999px;">
                  Accedi all'Area Clienti →
                </a>
              </div>
              <p style="text-align: center; margin: 0; font-size: 12px; color: #6E6E73;">
                Oppure copia questo link nel browser: <a href="https://poliureasystem.it/area-clienti" style="color: #0064CC; text-decoration: none;">https://poliureasystem.it/area-clienti</a>
              </p>
    """

    html_content = _email_shell(
        subject=subject,
        kicker=f"Poliurea System · Pratica #{preventivo_id}",
        title="Richiesta informazioni e chiarimenti",
        body_html=body_html,
        footer_subtitle="Email: info@poliureasystem.it · Web: poliureasystem.it",
    )

    text_content = f"""POLIUREA SYSTEM - Richiesta chiarimenti per preventivo #{preventivo_id}

Gentile {nome},
in merito alla tua richiesta di preventivo #{preventivo_id} ({servizio or 'Intervento'}), il nostro ufficio tecnico ti richiede le seguenti informazioni:

--------------------------------------------------
{messaggio_chiarimenti}
--------------------------------------------------

Puoi verificare la tua pratica nella tua Area Clienti:
https://poliureasystem.it/area-clienti

Oppure puoi rispondere direttamente a questa email con le informazioni o le foto richieste.

Poliurea System
info@poliureasystem.it - poliureasystem.it"""

    return subject, html_content, text_content
