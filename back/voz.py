"""Peça: BACK. Pede a voz ao Google e conta quantos pedidos restam no dia.

Um pedido que falha nunca é repetido sozinho: quem decide gastar outro é o aluno.
"""

import base64
import binascii
import http.client
import json
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

import chaves
from banco import banco

VOZES = ("Charon", "Kore", "Puck", "Sulafat")
PADRAO = VOZES[0]
# Conta gratuita, lido no AI Studio em 26/12/2026. O Google pode mudar: aistudio.google.com/rate-limit
POR_DIA = 10
POR_MINUTO = 3
ORIENTACAO = ("Brazilian Portuguese as spoken in everyday conversation. Talk like a friend explaining something "
              "across the table: relaxed, natural pace, small pauses, light emphasis on what surprises. "
              "Not an announcer, not an advertisement, no theatrical voice.")


class SemVoz(Exception):
    """O pedido não deu certo. A mensagem já é a que o aluno lê."""


def _inicio_do_dia():
    """A cota do dia recomeça à meia-noite da Califórnia. Devolve esse momento em segundos."""
    agora = datetime.now(timezone.utc)

    def domingo(mes, qual):
        primeiro = datetime(agora.year, mes, 1, 10, tzinfo=timezone.utc)
        return primeiro + timedelta(days=(6 - primeiro.weekday()) % 7 + 7 * (qual - 1))

    verao = domingo(3, 2) <= agora < domingo(11, 1)  # lá o horário de verão ainda existe
    fuso = timezone(timedelta(hours=-7 if verao else -8))
    return agora.astimezone(fuso).replace(hour=0, minute=0, second=0, microsecond=0).timestamp()


def cota():
    """Quantos pedidos restam hoje, contando os que saíram deste app."""
    inicio = _inicio_do_dia()
    feitos = banco.pedidos_desde(inicio)
    acabou = any(pedido["resultado"] == "limite_dia" for pedido in feitos)
    return {"restam": 0 if acabou else max(0, POR_DIA - len(feitos)), "por_dia": POR_DIA,
            "volta": datetime.fromtimestamp(inicio + 86400).strftime("%H:%M")}


def _conferir_cota():
    agora = cota()
    if not agora["restam"]:
        raise SemVoz(f"Os pedidos de voz de hoje acabaram. Eles voltam às {agora['volta']}.\n"
                     "Se não quiser esperar, grave a sua voz e envie o áudio.")
    no_minuto = [p for p in banco.pedidos_desde(time.time() - 60) if p["resultado"] != "fora_do_app"]
    if len(no_minuto) >= POR_MINUTO:
        raise SemVoz(f"O Google aceita {POR_MINUTO} pedidos por minuto. Espere um minuto e peça de novo.")


def _explicar(codigo, corpo):
    """Traduz a recusa do Google. O texto original nunca é mostrado."""
    if codigo == 429:
        if "perday" in corpo.lower().replace(" ", "").replace("_", ""):
            return "limite_dia", (f"O Google avisou que os pedidos de hoje acabaram. Eles voltam às {cota()['volta']}.\n"
                                  "Se não quiser esperar, grave a sua voz e envie o áudio.")
        return "erro", "O Google pediu para esperar. Aguarde um minuto e peça de novo."
    if codigo in (400, 401, 403) and "key" in corpo.lower():
        return "erro", "O Google recusou a chave. Abra o testar-chave.bat para conferir."
    if codigo == 404:
        return "erro", "O Google não encontrou o modelo de voz. Avise o suporte do curso."
    return "erro", f"O Google não conseguiu criar a voz agora (código {codigo}). Tente mais tarde."


def gerar(texto, voz, reel_id):
    """Faz um único pedido com a narração inteira. Devolve o áudio em WAV."""
    chave = chaves.ler_chave()
    if not chave:
        raise SemVoz("Falta a chave do Google. Cole no arquivo chaves.env e abra o testar-chave.bat.")
    _conferir_cota()
    corpo = {
        "model": chaves.MODELO_DE_VOZ,
        "input": [{"type": "user_input", "content": [{
            "type": "text", "text": texto,
            "annotations": [{"type": "speech_metadata", "style": ORIENTACAO}]}]}],
        "response_format": {"type": "audio"},
        "generation_config": {"speech_config": [{"voice": voz}]},
    }
    pedido = urllib.request.Request(
        chaves.ENDERECO + "interactions", data=json.dumps(corpo).encode(),
        headers={"x-goog-api-key": chave, "Content-Type": "application/json"})
    anotado = banco.anotar_pedido(reel_id, voz)
    try:
        with urllib.request.urlopen(pedido, timeout=180) as resposta:
            dados = json.load(resposta)
        partes = [parte for passo in dados["steps"] if passo.get("type") == "model_output"
                  for parte in passo.get("content", []) if parte.get("type") == "audio"]
        audio = base64.b64decode(partes[-1]["data"], validate=True)
    except urllib.error.HTTPError as erro:
        resultado, mensagem = _explicar(erro.code, erro.read().decode("utf-8", "replace"))
        banco.mudar_pedido(anotado, resultado)
        raise SemVoz(mensagem) from None
    except urllib.error.URLError as erro:
        saiu = isinstance(erro.reason, TimeoutError)
        banco.mudar_pedido(anotado, "erro" if saiu else "nao_saiu")
        raise SemVoz("Não consegui falar com o Google. Confira a internet e peça de novo.") from None
    except (KeyError, IndexError, TypeError, AttributeError, ValueError, binascii.Error,
            OSError, http.client.HTTPException):
        banco.mudar_pedido(anotado, "erro")
        raise SemVoz("O Google respondeu sem o áudio inteiro. Este pedido pode ter contado no limite do dia.") from None
    banco.mudar_pedido(anotado, "pronto")
    return audio
