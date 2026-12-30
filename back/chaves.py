"""Peça: BACK. Lê a chave do Google e confere se ela funciona.

A chave nunca aparece em tela, registro ou mensagem de erro. Por isso nenhum erro
daqui é repassado com o texto original.
"""

import http.client
import json
import re
import urllib.error
import urllib.request
from pathlib import Path

ARQUIVO = Path(__file__).resolve().parent.parent / "chaves.env"
MODELO_DE_VOZ = "gemini-3.8-flash-tts"
ENDERECO = "https://generativelanguage.googleapis.com/v1beta/"


def ler_chave():
    """Devolve a chave, ou None se o arquivo não existe, está vazio ou tem algo estranho."""
    try:
        bruto = ARQUIVO.read_bytes()
    except OSError:
        return None
    # O Bloco de Notas pode salvar de mais de um jeito.
    codigo = "utf-16" if bruto[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig"
    for linha in bruto.decode(codigo, errors="replace").splitlines():
        nome, igual, valor = linha.partition("=")
        if igual and nome.strip() == "GEMINI_API_KEY":
            valor = valor.strip().strip("\"'").strip()
            return valor if re.fullmatch(r"[A-Za-z0-9._-]+", valor) else None
    return None


def _google_recusou(erro):
    """Só vale como recusa se quem respondeu foi o Google, e não a rede no meio do caminho."""
    if erro.code not in (400, 401, 403):
        return False
    try:
        return json.load(erro)["error"]["code"] == erro.code
    except (OSError, ValueError, KeyError, TypeError, http.client.HTTPException):
        return False


def testar_chave():
    """Devolve True (funciona), False (não funciona) ou None (não deu para testar).

    Pergunta ao Google pelo modelo de voz. Não gera áudio, então não gasta pedido de voz.
    """
    chave = ler_chave()
    if not chave:
        return False
    pedido = urllib.request.Request(
        ENDERECO + "models/" + MODELO_DE_VOZ, headers={"x-goog-api-key": chave})
    try:
        with urllib.request.urlopen(pedido, timeout=20) as resposta:
            return True if json.load(resposta).get("name") else None
    except urllib.error.HTTPError as erro:
        return False if _google_recusou(erro) else None
    except (OSError, ValueError, AttributeError, http.client.HTTPException):
        return None
