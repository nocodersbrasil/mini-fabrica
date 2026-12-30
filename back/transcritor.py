"""Peça: BACK. Encontra o Transcritor (projeto 1). Só lê: nunca altera nada de lá."""

import sqlite3
from contextlib import closing
from pathlib import Path

PROJETO = Path(__file__).resolve().parent.parent
ANOTADO = PROJETO / "transcritor.txt"  # caminho neste computador, fora do git


def eh_transcritor(pasta):
    return (pasta / "back" / "transcricao.py").is_file() and (pasta / "banco" / "esquema.sql").is_file()


def encontrar():
    """Devolve a pasta do Transcritor, ou None. Primeiro a anotada, depois a vizinha."""
    candidatas = [PROJETO.parent / "transcritor"]
    if ANOTADO.is_file():
        candidatas.insert(0, Path(ANOTADO.read_text(encoding="utf-8").strip()))
    return next((pasta for pasta in candidatas if eh_transcritor(pasta)), None)


def anotar(pasta):
    ANOTADO.write_text(str(pasta), encoding="utf-8")


def tem_qualidade_melhor(pasta):
    return (pasta / "modelos" / "turbo" / "download-completo.txt").is_file()


def _ler(pasta, consulta, valores=()):
    """Abre o histórico do Transcritor só para leitura."""
    arquivo = pasta / "banco" / "transcritor.db"
    if not arquivo.is_file():
        return []
    with closing(sqlite3.connect(arquivo.as_uri() + "?mode=ro", uri=True, timeout=10)) as banco:
        banco.row_factory = sqlite3.Row
        return [dict(linha) for linha in banco.execute(consulta, valores)]


def listar_transcricoes(pasta):
    return _ler(pasta, "SELECT id, nome_arquivo, criado_em, duracao_seg, qualidade FROM transcricoes "
                       "WHERE status = 'pronto' AND texto <> '' ORDER BY id DESC")


def abrir_transcricao(pasta, codigo):
    achadas = _ler(pasta, "SELECT id, nome_arquivo, texto FROM transcricoes "
                          "WHERE status = 'pronto' AND id = ?", (codigo,))
    return achadas[0] if achadas else None
