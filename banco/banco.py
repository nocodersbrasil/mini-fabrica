"""Peça: BANCO. Tudo que lê e grava os reels fica aqui.

É um arquivo só, o fabrica.db, nesta mesma pasta. O comando e a tela usam o mesmo.
"""

import json
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path

PASTA = Path(__file__).resolve().parent
ARQUIVO = PASTA / "fabrica.db"
# Colunas que nasceram depois da primeira versão da tabela. Quem já tinha reels não perde nada.
COLUNAS_NOVAS = [
    ("reels", "privado", "INTEGER NOT NULL DEFAULT 0"),  # 1 = o texto não pode ser enviado ao Google
    ("reels", "narracao_id", "INTEGER"),                 # o áudio escolhido
    ("reels", "estilo", "TEXT"),                         # a pasta do estilo, como papel-recortado
    ("reels", "cor", "TEXT"),
    ("ideias", "painel_ideia", "TEXT"),                  # o código da ideia no Painel online (projeto 3), se veio de lá
    ("reels", "painel_ideia", "TEXT"),
    ("reels", "painel_id", "TEXT"),                      # o código deste reel no painel: enviar de novo troca, não duplica
    ("reels", "painel_video", "INTEGER"),                # o último vídeo entregue ao painel
]


class NaoExiste(Exception):
    """O reel ou a versão pedida não existe."""


class NaoAprovado(Exception):
    """A versão atual do roteiro ainda não foi aprovada pelo aluno."""


@contextmanager
def _conexao():
    """Abre o banco. Se algo falhar no meio, nada fica gravado pela metade."""
    conexao = sqlite3.connect(ARQUIVO, timeout=10)
    try:
        conexao.row_factory = sqlite3.Row
        conexao.execute("PRAGMA foreign_keys = ON")
        with conexao:
            conexao.execute("BEGIN IMMEDIATE")
            yield conexao
    finally:
        conexao.close()


def _agora():
    return datetime.now().isoformat(" ", "seconds")


def preparar():
    conexao = sqlite3.connect(ARQUIVO, timeout=10)
    try:
        conexao.executescript((PASTA / "esquema.sql").read_text(encoding="utf-8"))
        for tabela, coluna, tipo in COLUNAS_NOVAS:
            if coluna not in {linha[1] for linha in conexao.execute(f"PRAGMA table_info({tabela})")}:
                conexao.execute(f"ALTER TABLE {tabela} ADD COLUMN {coluna} {tipo}")
        conexao.commit()
    finally:
        conexao.close()


# ---------- Gravar ----------

def _gravar_versao(banco, reel_id, versao, cenas):
    roteiro = banco.execute(
        "INSERT INTO roteiros (reel_id, versao, criado_em) VALUES (?, ?, ?)",
        (reel_id, versao, _agora())).lastrowid
    banco.executemany(
        "INSERT INTO cenas (roteiro_id, numero, fala, imagem) VALUES (?, ?, ?, ?)",
        [(roteiro, n, cena["fala"], cena["imagem"]) for n, cena in enumerate(cenas, 1)])


def criar_reel(titulo, cenas, origem_nome=None, origem_texto=None):
    with _conexao() as banco:
        reel_id = banco.execute(
            "INSERT INTO reels (titulo, criado_em, origem, origem_nome, origem_texto, versao_atual) "
            "VALUES (?, ?, ?, ?, ?, 1)",
            (titulo, _agora(), "transcricao" if origem_texto else "conversa",
             origem_nome, origem_texto)).lastrowid
        _gravar_versao(banco, reel_id, 1, cenas)
        return reel_id


def nova_versao(reel_id, titulo, cenas):
    """Guarda o roteiro mudado como versão nova. Ela nasce sem aprovação."""
    with _conexao() as banco:
        _achar_reel(banco, reel_id)
        versao = 1 + banco.execute(
            "SELECT MAX(versao) FROM roteiros WHERE reel_id = ?", (reel_id,)).fetchone()[0]
        _gravar_versao(banco, reel_id, versao, cenas)
        banco.execute("UPDATE reels SET versao_atual = ?, titulo = ? WHERE id = ?",
                      (versao, titulo, reel_id))
        return versao


def voltar(reel_id, versao):
    """Torna atual uma versão antiga. Precisa de aprovação de novo, mesmo que já tenha tido."""
    with _conexao() as banco:
        _achar_versao(banco, reel_id, versao)
        banco.execute("UPDATE reels SET versao_atual = ? WHERE id = ?", (versao, reel_id))
        banco.execute("UPDATE roteiros SET aprovado_em = NULL, aprovacao = NULL "
                      "WHERE reel_id = ? AND versao = ?", (reel_id, versao))


def aprovar(reel_id, versao, palavras):
    """Só aprova a versão atual: o aluno não pode aprovar um texto e receber outro."""
    with _conexao() as banco:
        reel = _achar_reel(banco, reel_id)
        _achar_versao(banco, reel_id, versao)
        if versao != reel["versao_atual"]:
            raise ValueError(f"A versão atual é a {reel['versao_atual']}, e não a {versao}. "
                             "Mostre a versão atual ao aluno antes de aprovar.")
        banco.execute("UPDATE roteiros SET aprovado_em = ?, aprovacao = ? "
                      "WHERE reel_id = ? AND versao = ?", (_agora(), palavras, reel_id, versao))


# ---------- Ler ----------

def _achar_reel(banco, reel_id):
    reel = banco.execute("SELECT * FROM reels WHERE id = ?", (reel_id,)).fetchone()
    if not reel:
        raise NaoExiste(f"O reel {reel_id} não existe.")
    return reel


def _achar_versao(banco, reel_id, versao):
    _achar_reel(banco, reel_id)
    roteiro = banco.execute("SELECT * FROM roteiros WHERE reel_id = ? AND versao = ?",
                            (reel_id, versao)).fetchone()
    if not roteiro:
        raise NaoExiste(f"O reel {reel_id} não tem a versão {versao}.")
    return roteiro


def _cenas(banco, roteiro_id):
    return [dict(linha) for linha in banco.execute(
        "SELECT numero, fala, imagem FROM cenas WHERE roteiro_id = ? ORDER BY numero", (roteiro_id,))]


def listar():
    with _conexao() as banco:
        reels = banco.execute(
            "SELECT reels.id, titulo, reels.criado_em, origem, versao_atual, aprovado_em, "
            "roteiros.id AS roteiro_id FROM reels JOIN roteiros "
            "ON reel_id = reels.id AND versao = versao_atual ORDER BY reels.id DESC").fetchall()
        return [{**dict(reel), "cenas": _cenas(banco, reel["roteiro_id"])} for reel in reels]


def abrir(reel_id, versao=None):
    """Devolve o reel com o roteiro atual ou, se pedida, com uma versão antiga."""
    with _conexao() as banco:
        reel = dict(_achar_reel(banco, reel_id))
        roteiro = _achar_versao(banco, reel_id, versao or reel["versao_atual"])
        versoes = banco.execute("SELECT versao, criado_em, aprovado_em FROM roteiros "
                                "WHERE reel_id = ? ORDER BY versao", (reel_id,))
        return {**reel, "versao": roteiro["versao"], "aprovado_em": roteiro["aprovado_em"],
                "aprovacao": roteiro["aprovacao"], "cenas": _cenas(banco, roteiro["id"]),
                "versoes": [dict(linha) for linha in versoes]}


def roteiro_aprovado(reel_id):
    """A porta para a próxima etapa: devolve o reel ou recusa se o roteiro atual não foi aprovado."""
    reel = abrir(reel_id)
    if not reel["aprovado_em"]:
        raise NaoAprovado(f"O roteiro do reel {reel_id} (versão {reel['versao']}) ainda não foi aprovado. "
                          "Mostre ao aluno e espere a aprovação dele.")
    return reel


def mexido_em(reel_id):
    """A última vez que algo mudou neste reel. Serve para achar "o meu reel" quando o aluno volta."""
    with _conexao() as banco:
        return max(filter(None, (banco.execute(consulta, (reel_id,)).fetchone()[0] for consulta in (
            "SELECT criado_em FROM reels WHERE id = ?",
            "SELECT MAX(MAX(criado_em, COALESCE(aprovado_em, ''))) FROM roteiros WHERE reel_id = ?",
            "SELECT MAX(criado_em) FROM narracoes WHERE reel_id = ?",
            "SELECT MAX(MAX(criado_em, COALESCE(aprovado_em, ''))) FROM imagens WHERE reel_id = ?",
            "SELECT MAX(comecou) FROM execucoes WHERE reel_id = ?",
            "SELECT MAX(criado_em) FROM videos WHERE reel_id = ?"))))


def excluir(reel_id):
    """Apaga o reel e tudo que é dele no banco. Os pedidos de voz continuam contados no uso do dia."""
    with _conexao() as banco:
        _achar_reel(banco, reel_id)
        banco.execute("DELETE FROM reels WHERE id = ?", (reel_id,))


# ---------- Ideias ----------

def guardar_ideia(assunto, ganchos, painel_ideia=None):
    with _conexao() as banco:
        return banco.execute("INSERT INTO ideias (criado_em, assunto, ganchos, painel_ideia) VALUES (?, ?, ?, ?)",
                             (_agora(), assunto, json.dumps(ganchos, ensure_ascii=False), painel_ideia)).lastrowid


def fechar_ideia(codigo, reel_id):
    with _conexao() as banco:
        if not banco.execute("UPDATE ideias SET reel_id = ? WHERE id = ?", (reel_id, codigo)).rowcount:
            raise NaoExiste(f"A ideia {codigo} não existe.")
        banco.execute("UPDATE reels SET painel_ideia = (SELECT painel_ideia FROM ideias WHERE id = ?) WHERE id = ? AND painel_ideia IS NULL",
                      (codigo, reel_id))


def esquecer_ideia(codigo):
    """Devolve o código dela no painel, se tiver vindo de lá."""
    with _conexao() as banco:
        achada = banco.execute("SELECT painel_ideia FROM ideias WHERE id = ?", (codigo,)).fetchone()
        if not banco.execute("DELETE FROM ideias WHERE id = ? AND reel_id IS NULL", (codigo,)).rowcount:
            raise NaoExiste(f"A ideia {codigo} não existe ou já virou reel.")
        return achada["painel_ideia"]


def ideias():
    """Os pedidos que pararam antes do roteiro, do mais novo para o mais antigo."""
    with _conexao() as banco:
        return [{**dict(linha), "ganchos": json.loads(linha["ganchos"])} for linha in banco.execute(
            "SELECT id, criado_em, assunto, ganchos, painel_ideia FROM ideias WHERE reel_id IS NULL ORDER BY id DESC")]


# ---------- Painel online (projeto 3) ----------

def ligar_ao_painel(reel_id, **campos):
    """Anota painel_id ou painel_video, sem contar como mudança no reel."""
    with _conexao() as banco:
        for campo in ("painel_id", "painel_video"):
            if campo in campos:
                banco.execute(f"UPDATE reels SET {campo} = ? WHERE id = ?", (campos[campo], reel_id))


def reel_da_ideia(painel_ideia):
    """O reel mais novo que nasceu desta ideia do painel, ou None."""
    with _conexao() as banco:
        linha = banco.execute("SELECT id FROM reels WHERE painel_ideia = ? ORDER BY id DESC LIMIT 1", (painel_ideia,)).fetchone()
        return linha["id"] if linha else None


# ---------- Narração ----------

def proteger(reel_id, privado=True):
    with _conexao() as banco:
        _achar_reel(banco, reel_id)
        banco.execute("UPDATE reels SET privado = ? WHERE id = ?", (int(privado), reel_id))


def guardar_narracao(reel_id, origem, voz, texto, arquivo, duracao):
    """Guarda o áudio e já o escolhe para o reel."""
    with _conexao() as banco:
        codigo = banco.execute(
            "INSERT INTO narracoes (reel_id, criado_em, origem, voz, texto, arquivo, duracao_seg) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (reel_id, _agora(), origem, voz, texto, arquivo, duracao)).lastrowid
        banco.execute("UPDATE reels SET narracao_id = ? WHERE id = ?", (codigo, reel_id))
        return codigo


def guardar_conferencia(codigo, conferencia, palavras):
    with _conexao() as banco:
        banco.execute("UPDATE narracoes SET conferencia = ?, palavras = ? WHERE id = ?",
                      (json.dumps(conferencia, ensure_ascii=False),
                       json.dumps(palavras, ensure_ascii=False), codigo))


def escolher_narracao(reel_id, codigo):
    with _conexao() as banco:
        if not banco.execute("SELECT 1 FROM narracoes WHERE id = ? AND reel_id = ?",
                             (codigo, reel_id)).fetchone():
            raise NaoExiste(f"O reel {reel_id} não tem o áudio {codigo}.")
        banco.execute("UPDATE reels SET narracao_id = ? WHERE id = ?", (codigo, reel_id))
        # A escolha deu certo: um erro antigo não precisa continuar na tela.
        banco.execute("UPDATE execucoes SET situacao = 'pronto' WHERE reel_id = ? AND situacao = 'erro'", (reel_id,))


def narracoes(reel_id):
    with _conexao() as banco:
        linhas = banco.execute("SELECT * FROM narracoes WHERE reel_id = ? ORDER BY id", (reel_id,))
        return [{**dict(linha), "conferencia": json.loads(linha["conferencia"] or "null"),
                 "palavras": json.loads(linha["palavras"] or "[]")} for linha in linhas]


def abrir_narracao(codigo):
    with _conexao() as banco:
        linha = banco.execute("SELECT * FROM narracoes WHERE id = ?", (codigo,)).fetchone()
        if not linha:
            raise NaoExiste(f"O áudio {codigo} não existe.")
        return dict(linha)


def anotar_pedido(reel_id, voz, resultado="enviado"):
    with _conexao() as banco:
        return banco.execute("INSERT INTO pedidos_voz (reel_id, feito_em, voz, resultado) VALUES (?, ?, ?, ?)",
                             (reel_id, time.time(), voz, resultado)).lastrowid


def mudar_pedido(codigo, resultado):
    with _conexao() as banco:
        banco.execute("UPDATE pedidos_voz SET resultado = ? WHERE id = ?", (resultado, codigo))


def pedidos_desde(momento):
    """Os pedidos que chegaram a sair deste computador."""
    with _conexao() as banco:
        return [dict(linha) for linha in banco.execute(
            "SELECT * FROM pedidos_voz WHERE feito_em >= ? AND resultado <> 'nao_saiu'", (momento,))]


# ---------- Imagens ----------

def escolher_estilo(reel_id, estilo, cor):
    with _conexao() as banco:
        _achar_reel(banco, reel_id)
        banco.execute("UPDATE reels SET estilo = ?, cor = ? WHERE id = ?", (estilo, cor, reel_id))


def imagens(reel_id):
    with _conexao() as banco:
        return [dict(linha) for linha in banco.execute(
            "SELECT * FROM imagens WHERE reel_id = ? ORDER BY numero, versao", (reel_id,))]


def abrir_imagem(codigo):
    with _conexao() as banco:
        linha = banco.execute("SELECT * FROM imagens WHERE id = ?", (codigo,)).fetchone()
        if not linha:
            raise NaoExiste(f"A imagem {codigo} não existe.")
        return dict(linha)


def proxima_versao_de_imagem(reel_id, numero):
    with _conexao() as banco:
        return banco.execute("SELECT COALESCE(MAX(versao), 0) + 1 FROM imagens WHERE reel_id = ? AND numero = ?",
                             (reel_id, numero)).fetchone()[0]


def guardar_imagem(reel_id, numero, versao, descricao, estilo, cor, arquivo, digital):
    with _conexao() as banco:
        banco.execute("INSERT INTO imagens (reel_id, numero, versao, criado_em, descricao, estilo, cor, arquivo, digital) "
                      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                      (reel_id, numero, versao, _agora(), descricao, estilo, cor, arquivo, digital))


def aprovar_imagem(codigo, palavras):
    with _conexao() as banco:
        banco.execute("UPDATE imagens SET aprovado_em = ?, aprovacao = ? WHERE id = ?", (_agora(), palavras, codigo))


# ---------- Vídeos ----------

def proximo_video(reel_id):
    with _conexao() as banco:
        return banco.execute("SELECT COALESCE(MAX(numero), 0) + 1 FROM videos WHERE reel_id = ?",
                             (reel_id,)).fetchone()[0]


def guardar_video(reel, numero, legenda, arquivo, duracao):
    with _conexao() as banco:
        banco.execute("INSERT INTO videos (reel_id, criado_em, numero, roteiro, narracao_id, estilo, cor, legenda, "
                      "arquivo, duracao_seg) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                      (reel["id"], _agora(), numero, reel["versao"], reel["narracao_id"], reel["estilo"],
                       reel["cor"], int(legenda), arquivo, duracao))


def videos(reel_id):
    with _conexao() as banco:
        return [dict(linha) for linha in banco.execute(
            "SELECT * FROM videos WHERE reel_id = ? ORDER BY id", (reel_id,))]


def abrir_video(codigo):
    with _conexao() as banco:
        linha = banco.execute("SELECT * FROM videos WHERE id = ?", (codigo,)).fetchone()
        if not linha:
            raise NaoExiste(f"O vídeo {codigo} não existe.")
        return dict(linha)


# ---------- Trabalho em andamento ----------

def comecar_execucao(reel_id, processo, mensagem):
    with _conexao() as banco:
        _achar_reel(banco, reel_id)
        return banco.execute("INSERT INTO execucoes (reel_id, comecou, processo, situacao, mensagem) "
                             "VALUES (?, ?, ?, 'andando', ?)",
                             (reel_id, _agora(), processo, mensagem)).lastrowid


def mudar_execucao(codigo, situacao, mensagem, processo=None):
    with _conexao() as banco:
        banco.execute("UPDATE execucoes SET situacao = ?, mensagem = ?, processo = COALESCE(?, processo) "
                      "WHERE id = ?", (situacao, mensagem, processo, codigo))


def ultima_execucao(reel_id=None):
    """A mais recente do reel ou, sem reel, a mais recente que ainda consta como andando."""
    with _conexao() as banco:
        if reel_id:
            linha = banco.execute("SELECT * FROM execucoes WHERE reel_id = ? ORDER BY id DESC LIMIT 1", (reel_id,))
        else:
            linha = banco.execute("SELECT * FROM execucoes WHERE situacao = 'andando' ORDER BY id DESC LIMIT 1")
        achada = linha.fetchone()
        return dict(achada) if achada else None
