"""Peça: BACK. Encontra os programas que a Mini fábrica usa e encerra todos junto com ela."""

import ctypes
import os
import shutil
from ctypes import wintypes
from pathlib import Path


def encontrar_ffmpeg(nome="ffmpeg"):
    """Devolve o caminho de 'ffmpeg' ou 'ffprobe', ou None se não existir.

    Logo depois de instalado, ele pode ainda não estar no PATH (a lista de pastas onde
    o Windows procura programas). Por isso olhamos também onde o winget instala.
    """
    no_path = shutil.which(nome)
    if no_path:
        return no_path
    pacotes = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "WinGet" / "Packages"
    achados = sorted(pacotes.glob(f"Gyan.FFmpeg_*/*/bin/{nome}.exe"))
    return str(achados[-1]) if achados else None


def encontrar_edge():
    for lugar in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
        base = os.environ.get(lugar)
        if base:
            programa = Path(base) / "Microsoft" / "Edge" / "Application" / "msedge.exe"
            if programa.is_file():
                return str(programa)
    return None


class _Limites(ctypes.Structure):
    _fields_ = [("tempo_processo", ctypes.c_int64), ("tempo_grupo", ctypes.c_int64),
                ("opcoes", wintypes.DWORD), ("minimo", ctypes.c_size_t), ("maximo", ctypes.c_size_t),
                ("processos", wintypes.DWORD), ("afinidade", ctypes.c_size_t),
                ("prioridade", wintypes.DWORD), ("agenda", wintypes.DWORD),
                ("contadores", ctypes.c_uint64 * 6), ("memoria", ctypes.c_size_t * 4)]


def encerrar_tudo_junto():
    """Põe este processo num grupo do Windows que é encerrado por inteiro.

    O Edge e o FFmpeg são outros processos. Sem isto, eles continuariam rodando
    sozinhos se a Mini fábrica fosse fechada no meio do trabalho.
    """
    windows = ctypes.WinDLL("kernel32", use_last_error=True)
    windows.CreateJobObjectW.restype = wintypes.HANDLE
    windows.GetCurrentProcess.restype = wintypes.HANDLE
    windows.SetInformationJobObject.argtypes = [
        wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD]
    windows.AssignProcessToJobObject.argtypes = [wintypes.HANDLE, wintypes.HANDLE]
    grupo = windows.CreateJobObjectW(None, None)
    limites = _Limites(opcoes=0x2000)  # encerrar todos quando este processo acabar
    if not (windows.SetInformationJobObject(grupo, 9, ctypes.byref(limites), ctypes.sizeof(limites))
            and windows.AssignProcessToJobObject(grupo, windows.GetCurrentProcess())):
        raise ctypes.WinError(ctypes.get_last_error())


def quantos_juntos():
    """Quantos Edges cabem ao mesmo tempo neste computador, sem travar o resto."""
    class Memoria(ctypes.Structure):
        _fields_ = [("tamanho", wintypes.DWORD), ("uso", wintypes.DWORD), ("total", ctypes.c_uint64),
                    ("livre", ctypes.c_uint64), ("outros", ctypes.c_uint64 * 5)]
    memoria = Memoria(tamanho=ctypes.sizeof(Memoria))
    ctypes.WinDLL("kernel32").GlobalMemoryStatusEx(ctypes.byref(memoria))
    return max(1, min(4, (os.cpu_count() or 4) // 3, int(memoria.livre / 1024**3 / 1.5)))


def processo_vivo(numero):
    windows = ctypes.WinDLL("kernel32")
    windows.OpenProcess.restype = wintypes.HANDLE
    windows.WaitForSingleObject.argtypes = [wintypes.HANDLE, wintypes.DWORD]
    windows.CloseHandle.argtypes = [wintypes.HANDLE]
    processo = windows.OpenProcess(0x00100000, False, numero)  # só permissão para esperar
    if not processo:
        return False
    vivo = windows.WaitForSingleObject(processo, 0) == 0x102  # ainda não terminou
    windows.CloseHandle(processo)
    return vivo
