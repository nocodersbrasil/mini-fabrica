"""Peça: BACK. A ligação com o Painel online (projeto 3), se ele existir neste PC. Sem ele, a Mini fábrica funciona igual.

Daqui nada vai para a internet: as ideias e os reels passam pela pasta do painel, e quem envia é o programa dele.
"""

import json
import subprocess
import sys
import tempfile
import uuid
from pathlib import Path

import etapas
import imagens
import programas
from banco import banco

PROJETO = Path(__file__).resolve().parent.parent
ANOTADO = PROJETO / "painel.txt"  # caminho neste computador, fora do git; só se ele não for a pasta vizinha
SEM_JANELA = subprocess.CREATE_NO_WINDOW


class Recusado(Exception):
    """A mensagem já é a que o aluno lê."""


def encontrar():
    candidatas = [PROJETO.parent / "painel"]
    if ANOTADO.is_file():
        candidatas.insert(0, Path(ANOTADO.read_text(encoding="utf-8-sig").strip()))
    return next((pasta for pasta in candidatas if (pasta / "pc" / "ponte.py").is_file()), None)


def _pedir(*pedido):
    pasta = encontrar()
    if not pasta:
        raise Recusado("Não encontrei o painel (projeto 3) ao lado da pasta da Mini fábrica. "
                       "Dá para fazer o reel sem ele: é só dizer o assunto aqui.")
    feito = subprocess.run([sys.executable, "-X", "utf8", "-B", str(pasta / "pc" / "ponte.py"), *map(str, pedido)],
                           capture_output=True, encoding="utf-8", errors="replace", creationflags=SEM_JANELA)
    try:
        resposta = json.loads(feito.stdout)
    except ValueError:
        raise Recusado("O painel não respondeu como esperado. Confira se ele é a versão mais nova do curso.") from None
    if "problema" in resposta:
        raise Recusado(resposta["problema"])
    return resposta


def proxima():
    """A próxima ideia do painel: {"ideia": {id, titulo, detalhes, estado} ou None, "restam": quantas ficam}."""
    return _pedir("proxima")


def comecar(ideia):
    _pedir("comecar", ideia)


def devolver(ideia):
    """O reel desta ideia não vai mais sair: ela volta para a lista. Sem painel, não há o que devolver."""
    try:
        _pedir("devolver", ideia)
    except Recusado:
        pass


def desistir(reel):
    """O reel foi excluído. Se ainda esperava para subir, não sobe mais; se já está no painel, continua lá."""
    if not reel["painel_id"] and not reel["painel_ideia"]:
        return
    try:
        esperava = reel["painel_id"] and _pedir("desistir", reel["painel_id"])["esperava"]
    except Recusado:
        return
    if reel["painel_ideia"] and (esperava or not reel["painel_video"]):
        devolver(reel["painel_ideia"])


def _ffmpeg(*pedido):
    feito = subprocess.run([programas.encontrar_ffmpeg(), "-y", "-v", "error", *map(str, pedido)], capture_output=True, creationflags=SEM_JANELA)
    if feito.returncode:
        raise Recusado("Não consegui fazer a cópia leve do vídeo. Confira se há espaço livre no disco e tente de novo.")


def entregar(reel_id):
    """Faz a cópia leve e a capa e deixa as duas com o painel. O vídeo original não muda de lugar."""
    reel = banco.abrir(reel_id)
    if reel["privado"]:
        raise Recusado("Este reel está protegido: ele não sai deste computador, então não vai para o painel.")
    video = etapas.ultimo_video(reel)
    if not video or not video["atual"]:
        raise Recusado("Este reel ainda não tem um vídeo com as escolhas de agora. Gere o vídeo antes de enviar.")
    codigo = reel["painel_id"] or str(uuid.uuid4())  # sempre o mesmo: enviar de novo troca o vídeo, não cria outro
    if not reel["painel_id"]:
        banco.ligar_ao_painel(reel_id, painel_id=codigo)
    programas.encerrar_tudo_junto()
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as pasta:
        leve, capa = Path(pasta) / "video.mp4", Path(pasta) / "capa.jpg"
        _ffmpeg("-i", PROJETO / video["arquivo"], "-vf", "scale=720:1280:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", 25,
                "-maxrate", "3M", "-bufsize", "6M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-map_metadata", -1, "-movflags", "+faststart", leve)
        _ffmpeg("-i", PROJETO / imagens.atuais(reel)[1]["arquivo"], "-vf", "scale=720:1280:flags=lanczos", "-frames:v", 1, "-q:v", 4, capa)
        pedido = ["entregar", "--reel", codigo, "--titulo", reel["titulo"], "--duracao", video["duracao_seg"], "--video", leve, "--capa", capa]
        resposta = _pedir(*pedido, *(["--ideia", reel["painel_ideia"]] if reel["painel_ideia"] else []))
    banco.ligar_ao_painel(reel_id, painel_video=video["id"])
    megas = f"{resposta['tamanho'] / 1_000_000:.1f}".replace(".", ",")
    depois = ("O programa do painel está enviando agora." if resposta["ligado"]
              else "O programa do painel está fechado: o reel sobe sozinho quando o ligar-pc.bat for aberto.")
    return f"Cópia leve ({megas} MB) entregue ao painel. {depois} O original continua neste PC."
