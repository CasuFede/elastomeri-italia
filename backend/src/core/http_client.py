"""Client HTTP JSON condiviso compatibile con Cloudflare Python Workers (Pyodide) e Python locale.

Evita di esporre URL (che possono contenere token come il bot Telegram) o dettagli sensibili nei log.
"""
import json
import logging
from typing import Any, Optional

logger = logging.getLogger("poliurea.http")


async def post_json(
    url: str,
    payload: dict[str, Any],
    headers: Optional[dict[str, str]] = None,
    timeout: int = 10,
    label: str = "HTTP",
) -> bool:
    """Esegue una richiesta POST JSON restituendo True se la risposta è 2xx."""
    req_headers = {"Content-Type": "application/json", **(headers or {})}
    body_str = json.dumps(payload)

    try:
        try:
            from pyodide.http import pyfetch

            response = await pyfetch(
                url,
                method="POST",
                headers=req_headers,
                body=body_str,
            )
            if not response.ok:
                logger.warning("[%s] Richiesta fallita con HTTP %s", label, response.status)
                return False
            return True
        except ImportError:
            try:
                import urllib.request

                req = urllib.request.Request(
                    url,
                    data=body_str.encode("utf-8"),
                    headers=req_headers,
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=timeout) as resp:
                    ok = 200 <= resp.status < 300
                    if not ok:
                        logger.warning("[%s] Richiesta fallita con HTTP %s", label, resp.status)
                    return ok
            except Exception as urllib_exc:
                # Fallback finale js.fetch solo se in ambiente Pyodide senza pyfetch
                try:
                    from js import Object, fetch
                    from pyodide.ffi import to_js
                except ImportError:
                    logger.warning("[%s] Errore HTTP POST: %s", label, type(urllib_exc).__name__)
                    return False

                headers_js = to_js(req_headers, dict_converter=Object.fromEntries)
                options = to_js(
                    {
                        "method": "POST",
                        "headers": headers_js,
                        "body": body_str,
                    },
                    dict_converter=Object.fromEntries,
                )
                res = await fetch(url, options)
                if not res.ok:
                    logger.warning("[%s] Richiesta fallita con HTTP %s", label, res.status)
                    return False
                return True
    except BaseException as exc:
        if isinstance(exc, (KeyboardInterrupt, SystemExit)):
            raise
        logger.warning("[%s] Errore durante l'invio HTTP POST: %s", label, type(exc).__name__)
        return False
