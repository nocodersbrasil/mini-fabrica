"""Peça: BACK. Liga a tela neste computador.

O roteiro e os desenhos só mudam pela conversa. Pela tela dá para acompanhar, trocar voz e cor,
aprovar as imagens, gerar, assistir e excluir.
O trabalho demorado roda em outro processo, com o mesmo comando que o Claude usa.
"""

import json
import os
import shutil
import socket
import sqlite3
import subprocess
import sys
import threading
import urllib.request
import uuid
import webbrowser
from pathlib import Path

PROJETO = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(PROJETO), str(PROJETO / "ferramentas")]

import bloqueio  # noqa: E402

try:
    from flask import Flask, jsonify, request, send_file, send_from_directory
    from waitress import create_server
except (ImportError, OSError) as erro:
    arquivo = bloqueio.arquivo_bloqueado(erro)
    print("\n" + (bloqueio.explicar(arquivo) if arquivo else
                  "A Mini fábrica não ligou porque falta uma parte da instalação.\n"
                  "Abra o instalar.bat. Quando terminar, volte ao abrir.bat.\n\n"
                  f"Se pedir ajuda ao Claude, copie esta linha: {erro}"))
    sys.exit(1)

import etapas  # noqa: E402
import imagens  # noqa: E402
import lixeira  # noqa: E402
import narracao  # noqa: E402
import programas  # noqa: E402
import roteiro  # noqa: E402
import video  # noqa: E402
import voz  # noqa: E402
from banco import banco  # noqa: E402

FRONT = PROJETO / "front"
PORTAS = range(5171, 5181)
TEMPORARIOS = PROJETO / "temporarios"
MAIOR_ENVIO = 500 * 1024**2

app = Flask(__name__, static_folder=None)


@app.before_request
def so_este_computador():
    """Impede que outros sites abertos no navegador conversem com o app."""
    if request.host.split(":")[0] not in ("127.0.0.1", "localhost"):
        return jsonify(mensagem="Endereço não permitido. Abra a Mini fábrica pelo abrir.bat."), 403
    if request.method != "GET" and request.headers.get("X-Mini-Fabrica") != "1":
        return jsonify(mensagem="Pedido não permitido. Abra a Mini fábrica pelo abrir.bat."), 403
    return None


@app.after_request
def cabecalhos(resposta):
    resposta.headers["Cache-Control"] = "no-store"
    resposta.headers["Content-Security-Policy"] = "default-src 'self'"
    resposta.headers["X-Content-Type-Options"] = "nosniff"
    return resposta


@app.get("/")
def tela():
    return send_from_directory(FRONT, "index.html")


@app.get("/<path:nome>")
def arquivos_da_tela(nome):
    return send_from_directory(FRONT, nome)


@app.get("/api/estado")
def estado():
    return jsonify(app="mini-fabrica", pasta=str(PROJETO))


def _com_medidas(reel):
    return {**reel, "palavras": roteiro.contar_palavras(reel["cenas"]),
            "segundos": roteiro.segundos(reel["cenas"])}


@app.get("/api/reels")
def reels():
    feitos = []
    for reel in banco.listar():
        passo = etapas.situacao(banco.abrir(reel["id"]))
        feitos.append({campo: valor for campo, valor in _com_medidas(reel).items() if campo != "cenas"}
                      | {"cenas": len(reel["cenas"]), "passo": {c: passo[c] for c in ("curta", "prontas", "espera_aluno")}})
    return jsonify(reels=feitos, ideias=banco.ideias())


@app.get("/api/reels/<int:codigo>")
def reel(codigo):
    aberto = _com_medidas(banco.abrir(codigo, request.args.get("versao", type=int)))
    del aberto["origem_texto"]  # pode ser longo, e a tela não usa
    texto = narracao.texto_do(banco.abrir(codigo))
    prontas = set()
    aberto["audios"] = []
    for audio in banco.narracoes(codigo):
        existe = (PROJETO / audio["arquivo"]).is_file()
        if existe and audio["origem"] == "google" and audio["texto"] == texto:
            prontas.add(audio["voz"])
        aberto["audios"].append({
            "id": audio["id"], "voz": audio["voz"], "origem": audio["origem"], "duracao": audio["duracao_seg"],
            "em_uso": audio["id"] == aberto["narracao_id"], "existe": existe, "do_roteiro": audio["texto"] == texto,
            "nivel": (audio["conferencia"] or {}).get("nivel"), "explicacao": narracao.explicar(audio)})
    aberto["vozes"] = [{"nome": nome, "pronta": nome in prontas} for nome in voz.VOZES]
    aberto["pedidos"] = voz.cota()
    aberto["privacidade"] = narracao.PRIVACIDADE
    aberto["trabalho"] = _trabalho(codigo)
    escolhido = imagens.estilos().get(aberto["estilo"])
    aberto["visual"] = escolhido and escolhido["nome"]
    aberto["cores"] = [{"cor": cor, "nome": nome} for cor, nome in (escolhido or {"cores": {}})["cores"].items()]
    atual = banco.abrir(codigo)
    passo = etapas.situacao(atual)
    aberto["passo"] = {c: passo[c] for c in ("etapas", "linha", "prontas", "espera_aluno")}
    prontas = imagens.atuais(aberto)
    for cena in aberto["cenas"]:
        imagem = prontas[cena["numero"]]
        cena["foto"] = imagem and {campo: imagem[campo] for campo in ("id", "versao", "aprovado_em")}
    aberto["videos"] = {nome: _resumo_do_video(etapas.ultimo_video(atual, tipo)) for nome, tipo in (("com", True), ("sem", False))}
    return jsonify(aberto)


def _resumo_do_video(ultimo):
    return ultimo and {"id": ultimo["id"], "duracao": ultimo["duracao_seg"], "criado_em": ultimo["criado_em"],
                       "atual": ultimo["atual"]}


def _trabalho(codigo):
    ultimo = banco.ultima_execucao(codigo)
    if not ultimo:
        return None
    if ultimo["situacao"] == "andando" and not programas.processo_vivo(ultimo["processo"]):
        return {"situacao": "erro", "id": ultimo["id"],
                "mensagem": "O trabalho parou antes do fim. O que já estava pronto continua guardado."}
    return {campo: ultimo[campo] for campo in ("id", "situacao", "mensagem")}


@app.get("/api/audios/<int:codigo>")
def audio(codigo):
    arquivo = PROJETO / banco.abrir_narracao(codigo)["arquivo"]
    if not arquivo.is_file():
        return jsonify(mensagem="Este áudio não está mais na pasta reels."), 404
    return send_file(arquivo, mimetype="audio/wav", conditional=True)


@app.get("/api/imagens/<int:codigo>")
def imagem(codigo):
    arquivo = PROJETO / banco.abrir_imagem(codigo)["arquivo"]
    if not arquivo.is_file():
        return jsonify(mensagem="Esta imagem não está mais na pasta reels."), 404
    return send_file(arquivo, mimetype="image/png", max_age=86400)  # uma versão guardada nunca muda


@app.get("/api/videos/<int:codigo>")
def ver_video(codigo):
    arquivo = PROJETO / banco.abrir_video(codigo)["arquivo"]
    if not arquivo.is_file():
        return jsonify(mensagem="Este vídeo não está mais na pasta reels."), 404
    return send_file(arquivo, mimetype="video/mp4", conditional=True, as_attachment="baixar" in request.args)


_um_por_vez = threading.Lock()


def _abrir_trabalho(codigo, mensagem, *pedido):
    """Começa o trabalho em outro processo. Devolve False se já houver um andando."""
    with _um_por_vez:
        andando = banco.ultima_execucao()
        if andando and programas.processo_vivo(andando["processo"]):
            return False
        execucao = banco.comecar_execucao(codigo, os.getpid(), mensagem)
        subprocess.Popen(
            [sys.executable, "-X", "utf8", str(PROJETO / "ferramentas" / "reel.py"), *pedido,
             "--execucao", str(execucao)],
            stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            creationflags=subprocess.CREATE_NO_WINDOW)
        return True


OCUPADO = "Já existe um trabalho em andamento. Espere terminar."


@app.post("/api/reels/<int:codigo>/voz")
def trocar_voz(codigo):
    pedido = request.get_json(silent=True) or {}
    qual = pedido.get("voz")
    if qual not in voz.VOZES:
        return jsonify(mensagem="Escolha uma das vozes da lista."), 400
    reel_aberto = banco.roteiro_aprovado(codigo)
    pronta = narracao.pode_trocar_sem_gastar(reel_aberto, qual)
    if pronta:
        banco.escolher_narracao(codigo, pronta["id"])
        return jsonify(ok=True)
    if pedido.get("gastar") is not True:
        return jsonify(mensagem="Criar esta voz gasta 1 pedido. Confirme na tela."), 409
    if not _abrir_trabalho(codigo, "Preparando a voz", "voz", str(codigo), "--voz", qual, "--gastar"):
        return jsonify(mensagem=OCUPADO), 409
    return jsonify(ok=True)


@app.post("/api/reels/<int:codigo>/audio/<int:qual>")
def usar_audio(codigo, qual):
    banco.escolher_narracao(codigo, qual)
    return jsonify(ok=True)


@app.post("/api/reels/<int:codigo>/gravacao")
def gravacao(codigo):
    banco.roteiro_aprovado(codigo)
    tamanho = request.content_length or 0
    if not tamanho:
        return jsonify(mensagem="Esse arquivo está vazio."), 400
    if tamanho > MAIOR_ENVIO:
        return jsonify(mensagem="O arquivo passa de 500 MB. Envie só o áudio da narração."), 413
    TEMPORARIOS.mkdir(exist_ok=True)
    if shutil.disk_usage(TEMPORARIOS).free < tamanho + 200 * 1024**2:
        return jsonify(mensagem="Falta espaço livre no disco."), 507
    copia = TEMPORARIOS / f"envio-{uuid.uuid4().hex}"
    recebido = 0
    with open(copia, "wb") as saida:
        while pedaco := request.stream.read(1024 * 1024):
            saida.write(pedaco)
            recebido += len(pedaco)
    if recebido != tamanho:
        copia.unlink()
        return jsonify(mensagem="O envio parou no meio. Tente de novo."), 400
    if not _abrir_trabalho(codigo, "Preparando a sua gravação", "gravacao", str(codigo), str(copia), "--apagar-copia"):
        copia.unlink()
        return jsonify(mensagem=OCUPADO), 409
    return jsonify(ok=True)


@app.post("/api/reels/<int:codigo>/video")
def gerar_video(codigo):
    try:  # recusa na hora o que já dá para saber
        imagens.aprovadas(codigo)
        video.fala_em_uso(banco.roteiro_aprovado(codigo))
    except (video.Recusado, banco.NaoAprovado) as aviso:
        return jsonify(mensagem=str(aviso).replace("Mostre ao aluno e espere a aprovação dele.", "Aprove na conversa com o Claude.")), 409
    sem = ["--sem-legenda"] if (request.get_json(silent=True) or {}).get("legenda") is False else []
    if not _abrir_trabalho(codigo, "Preparando o vídeo", "video", str(codigo), *sem):
        return jsonify(mensagem=OCUPADO), 409
    return jsonify(ok=True)


@app.post("/api/reels/<int:codigo>/cor")
def trocar_cor(codigo):
    """Muda a cor e, se for uma cor nova, fotografa as cenas de novo. Nenhum desenho é refeito."""
    aberto = banco.roteiro_aprovado(codigo)
    andando = banco.ultima_execucao()
    if andando and programas.processo_vivo(andando["processo"]):
        return jsonify(mensagem=OCUPADO), 409
    if not aberto["estilo"]:
        return jsonify(mensagem="Escolha primeiro o estilo, na conversa com o Claude."), 409
    imagens.escolher_estilo(codigo, aberto["estilo"], (request.get_json(silent=True) or {}).get("cor") or "")
    prontas = imagens.atuais(banco.abrir(codigo))
    desenhada = {n: (imagens.pasta_das_cenas(codigo) / f"cena-{n}.js").is_file() for n in prontas}
    faltam = [str(n) for n, imagem in prontas.items() if not imagem and desenhada[n]]
    if faltam and not _abrir_trabalho(codigo, "Preparando as imagens na cor nova", "fotografar", str(codigo), *faltam):
        return jsonify(mensagem=OCUPADO), 409
    return jsonify(ok=True)


@app.post("/api/reels/<int:codigo>/imagens/aprovar")
def aprovar_imagens(codigo):
    """O clique do aluno vale como aprovação. Só aprova as imagens que ele estava vendo."""
    vistas = (request.get_json(silent=True) or {}).get("vistas")
    prontas = imagens.atuais(banco.roteiro_aprovado(codigo))
    if not all(prontas.values()) or vistas != [imagem["id"] for imagem in prontas.values()]:
        return jsonify(mensagem="As imagens mudaram agora há pouco. Olhe de novo antes de aprovar."), 409
    imagens.aprovar(codigo, [n for n, i in prontas.items() if not i["aprovado_em"]], "Aprovado pelo botão da tela")
    return jsonify(ok=True)


@app.post("/api/reels/<int:codigo>/pasta")
def abrir_pasta(codigo):
    banco.abrir(codigo)
    pasta = PROJETO / "reels" / str(codigo)
    pasta.mkdir(parents=True, exist_ok=True)
    os.startfile(pasta)
    return jsonify(ok=True)


@app.post("/api/reels/<int:codigo>/excluir")
def excluir(codigo):
    lixeira.excluir(codigo)
    return jsonify(ok=True)


@app.post("/api/ideias/<int:codigo>/esquecer")
def esquecer_ideia(codigo):
    banco.esquecer_ideia(codigo)
    return jsonify(ok=True)


@app.errorhandler(imagens.Recusado)
@app.errorhandler(lixeira.Recusado)
def recusado(aviso):
    return jsonify(mensagem=str(aviso)), 409


@app.errorhandler(banco.NaoAprovado)
def nao_aprovado(_):
    return jsonify(mensagem="Aprove o roteiro na conversa antes de continuar."), 409


@app.errorhandler(banco.NaoExiste)
def nao_existe(erro):
    return jsonify(mensagem=str(erro)), 404


@app.errorhandler(sqlite3.Error)
def problema_no_banco(erro):
    print(f"  Se pedir ajuda ao Claude, copie esta linha: {type(erro).__name__}: {erro}", flush=True)
    return jsonify(mensagem="Não consegui ler os reels. Feche a janela preta, confira se há espaço "
                            "livre no disco e abra o abrir.bat de novo."), 500


def quem_usa(porta):
    """Diz qual pasta da Mini fábrica já está aberta nesta porta, se houver."""
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{porta}/api/estado", timeout=3) as resposta:
            dados = json.load(resposta)
        return dados.get("pasta") if dados.get("app") == "mini-fabrica" else None
    except (OSError, ValueError, AttributeError):
        return None


def abrir_porta():
    """Reserva uma porta só para este app. Devolve (conexão, porta) ou (None, porta) se já aberto."""
    for porta in PORTAS:
        conexao = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        conexao.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        try:
            conexao.bind(("127.0.0.1", porta))
            return conexao, porta
        except OSError:
            conexao.close()
            if quem_usa(porta) == str(PROJETO):
                return None, porta
    return None, None


def main():
    conexao, porta = abrir_porta()
    if porta is None:
        print("Não consegui ligar a Mini fábrica: outros programas estão usando os endereços deste computador que ela precisa.\n"
              "Reinicie o computador e abra o abrir.bat de novo.")
        return 1
    endereco = f"http://127.0.0.1:{porta}"
    abrir_navegador = "--sem-navegador" not in sys.argv
    if conexao is None:
        print("A Mini fábrica já estava aberta. Mostrando a tela no navegador.")
        if abrir_navegador:
            webbrowser.open(endereco)
        return 0
    try:
        banco.preparar()
    except sqlite3.Error as erro:
        print("Não consegui abrir o arquivo dos reels. Confira se há espaço livre no disco\n"
              f"e tente de novo.\n\nSe pedir ajuda ao Claude, copie esta linha: {erro}")
        return 1
    for sobra in TEMPORARIOS.glob("envio-*"):  # cópias de um envio interrompido
        sobra.unlink(missing_ok=True)
    servidor = create_server(app, sockets=[conexao], threads=6, max_request_body_size=MAIOR_ENVIO + 1024)
    linha = "=" * 64
    print(f"\n{linha}\n  A MINI FÁBRICA ESTÁ LIGADA\n{linha}\n")
    print(f"  A tela abre no navegador. Se não abrir, digite lá:\n  {endereco}\n")
    print("  Deixe esta janela aberta enquanto usa a tela. Pode minimizar.")
    print("  Para desligar, feche esta janela no X.")
    print(linha, flush=True)
    if abrir_navegador:
        threading.Timer(0.5, webbrowser.open, [endereco]).start()
    servidor.run()
    return 0


if __name__ == "__main__":
    sys.exit(main())
