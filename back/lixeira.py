"""Peça: BACK. Exclui um reel. A pasta dele vai para a Lixeira do Windows, de onde dá para recuperar."""

import ctypes
import os
import re
import time
from ctypes import wintypes

import painel
import programas
from banco import banco
from imagens import PROJETO


class Recusado(Exception):
    """Não deu para excluir. A mensagem já é a que o aluno lê."""


class _Pedido(ctypes.Structure):
    _fields_ = [("janela", wintypes.HWND), ("acao", wintypes.UINT), ("de", ctypes.c_void_p), ("para", ctypes.c_void_p),
                ("opcoes", ctypes.c_ushort), ("cancelou", wintypes.BOOL), ("nomes", ctypes.c_void_p), ("titulo", wintypes.LPCWSTR)]


def _para_a_lixeira(pasta):
    nome = ctypes.create_unicode_buffer(str(pasta) + "\0")  # o Windows pede dois zeros no fim
    # 3 = apagar; 0x40 = pela Lixeira; o resto é não abrir janelas
    pedido = _Pedido(None, 3, ctypes.cast(nome, ctypes.c_void_p), None, 0x40 | 0x10 | 0x4 | 0x400, False, None, None)
    return ctypes.windll.shell32.SHFileOperationW(ctypes.byref(pedido)) == 0 and not pasta.exists()


def excluir(reel_id):
    """Primeiro a pasta, depois a lista. Se a pasta estiver em uso, nada muda."""
    reel = banco.abrir(reel_id)
    andando = banco.ultima_execucao(reel_id)
    if andando and andando["situacao"] == "andando" and programas.processo_vivo(andando["processo"]):
        raise Recusado("Este reel tem um trabalho em andamento. Espere terminar para excluir.")
    pasta = PROJETO / "reels" / str(reel_id)
    if pasta.is_dir():
        titulo = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "", reel["titulo"])[:60].strip(" .")
        nova = pasta.with_name(f"Reel {reel_id} - {titulo} {time.strftime('%H%M%S')}")  # nome fácil de achar na Lixeira
        for tentativa in range(20):  # o vídeo que estava na tela demora um instante para ser solto
            try:
                os.rename(pasta, nova)
                break
            except OSError:
                time.sleep(0.2)
        else:
            raise Recusado("Um arquivo deste reel está aberto em outro programa. Feche o vídeo e tente de novo.")
        if not _para_a_lixeira(nova):
            if nova.is_dir() and not pasta.exists():
                os.rename(nova, pasta)
            raise Recusado("O Windows não deixou mover a pasta para a Lixeira. Nada foi excluído.")
    banco.excluir(reel_id)
    painel.desistir(reel)
    return reel["titulo"]
