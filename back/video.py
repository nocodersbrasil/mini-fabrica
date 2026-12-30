"""Peça: BACK. Anima as cenas presas à fala e monta o vídeo.

O vídeo é feito em partes: cada cena e cada passagem entre duas. O nome da parte vem do conteúdo (código,
cor e tempos), então mudar uma cena refaz só ela e as passagens que tocam nela.
"""

import hashlib
import json
import queue
import re
import subprocess
import threading
import time
from pathlib import Path

import estudio
import imagens
import legenda
import narracao
import programas
import tempos
from banco import banco

PROJETO = Path(__file__).resolve().parent.parent
QUADROS = 24         # quadros por segundo do vídeo final
VOLUME = -14.0       # LUFS: o volume que as redes sociais usam
PICO = -1.5          # dB: folga para o som não estourar
FAIXA = (1080, 230)  # tamanho da faixa da legenda, igual ao de estilos/comum/legenda.js
TOPO_DA_FAIXA = 1285 # abaixo da ação das cenas e acima do que o Instagram cobre
COR = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]


class Recusado(Exception):
    """Algo impede o vídeo. A mensagem já é a que o aluno lê."""


def _ffmpeg(*pedido):
    return [programas.encontrar_ffmpeg(), "-hide_banner", "-nostdin", "-y", *pedido]


def _rodar(comando, **opcoes):
    feito = subprocess.run(comando, stdin=subprocess.DEVNULL, capture_output=True, text=True,
                           encoding="utf-8", errors="replace", **opcoes)
    if feito.returncode:
        raise Recusado("Não consegui montar o vídeo. Confira se há espaço livre no disco e tente de novo.\n"
                       "Se pedir ajuda ao Claude, copie esta linha: " + (feito.stderr.strip().splitlines() or ["sem detalhe"])[-1])
    return feito.stderr


def fala_em_uso(reel):
    """A narração escolhida, com o tempo de cada palavra do roteiro. Recusa o que não combina com as cenas."""
    audio = next((n for n in banco.narracoes(reel["id"]) if n["id"] == reel["narracao_id"]), None)
    if not audio or not (PROJETO / audio["arquivo"]).is_file():
        raise Recusado("Este reel ainda não tem narração. Crie a voz ou envie a sua gravação.")
    if audio["texto"] != narracao.texto_do(reel):
        raise Recusado("A narração é de outra versão do roteiro. Crie a voz de novo ou envie outra gravação.")
    if not audio["palavras"]:
        raise Recusado("Falta o tempo de cada palavra. Instale o Transcritor com a qualidade Melhor\n"
                       "e peça ao Claude para conferir a narração de novo.")
    if audio["conferencia"]["nivel"] == "diferente":
        raise Recusado("A fala é diferente do roteiro, e as cenas não teriam onde se prender.\n"
                       "Grave de novo seguindo o roteiro ou escolha outra voz.")
    return audio, tempos.acertar_pelo_som(tempos.alinhar(reel["cenas"], audio["palavras"]), PROJETO / audio["arquivo"])


# ---------- Partes ----------

def _resumo(*pedacos):
    conta = hashlib.sha256()
    for pedaco in pedacos:
        conta.update(pedaco if isinstance(pedaco, bytes) else json.dumps(pedaco, sort_keys=True).encode())
        conta.update(b"|")
    return conta.hexdigest()[:20]


def _codigos(pastas, menos=()):
    return [arquivo.read_bytes() for pasta in pastas for arquivo in sorted(pasta.glob("*.js")) if arquivo not in menos]


def pasta_do_estilo(estilo):
    return next(pasta / estilo for pasta in imagens.PASTAS_DE_ESTILOS if (pasta / estilo).is_dir())


def planejar(reel, palavras):
    """A lista de partes, em ordem: o que desenhar, em que instantes e o nome do arquivo."""
    entradas, total, ultima = tempos.linha_do_tempo(palavras)
    numeros = list(entradas)
    saidas = {n: entradas[p] for n, p in zip(numeros, numeros[1:])} | {numeros[-1]: total}
    cenas_js = imagens.pasta_das_cenas(reel["id"])
    codigo = {n: cenas_js / f"cena-{n}.js" for n in numeros}
    faltam = [str(n) for n in numeros if not codigo[n].is_file()]
    if faltam:
        raise Recusado(f"Falta o desenho da cena {', '.join(faltam)}.")
    estilo = pasta_do_estilo(reel["estilo"])
    passagem = estilo / "passagem.js"
    if not passagem.is_file():
        passagem = PROJETO / "estilos" / "comum" / "passagem.js"
    comuns = _codigos([PROJETO / "estilos" / "comum", estilo]) + _codigos([cenas_js], codigo.values())

    def abrir(n):
        comeca = entradas[n] / tempos.DESENHOS
        return {"codigo": estudio.endereco(codigo[n]), "cor": reel["cor"], "comeca": comeca,
                "dura": round(saidas[n] / tempos.DESENHOS - comeca, 3),
                "palavras": [{"palavra": p["palavra"], "inicio": round(p["inicio"] - comeca, 3),
                              "fim": round(p["fim"] - comeca, 3)} for p in palavras if p["cena"] == n]}

    # Depois da última palavra o quadro fica parado, a não ser que a cena peça para seguir: quem pedala não congela.
    segue = re.search(r"export const SEGUE = true", codigo[numeros[-1]].read_text(encoding="utf-8"))
    limite = total if segue else ultima + 0.05

    def parte(nome, cenas, de, ate, extra):
        # O meio de cada desenho.
        instantes = [(round(min((k + 0.5) / tempos.DESENHOS, limite), 4), round((k - de + 0.5) / (ate - de), 4))
                     for k in range(de, ate)]
        pedido = {"cenas": [abrir(n) for n in cenas], **extra}
        # O instante conta a partir da entrada da cena: se só a pausa anterior mudou, a parte continua servindo.
        inicio = pedido["cenas"][0]["comeca"]
        relativo = [[round(i - inicio, 3), a] for i, a in instantes]
        receita = [{**cena, "comeca": round(cena["comeca"] - inicio, 3)} for cena in pedido["cenas"]]
        return {"nome": nome, "pedido": pedido, "instantes": instantes, "de": de, "ate": ate,
                "resumo": _resumo(receita, relativo, extra, *comuns, *[codigo[n].read_bytes() for n in cenas])}

    partes = []
    for lugar, n in enumerate(numeros):
        if lugar:
            partes.append(parte(f"passagem {numeros[lugar - 1]}-{n}", [numeros[lugar - 1], n], entradas[n],
                                entradas[n] + tempos.PASSAGEM, {"passagem": estudio.endereco(passagem), "numero": lugar}))
        partes.append(parte(f"cena {n}", [n], entradas[n] + (tempos.PASSAGEM if lugar else 0), saidas[n], {}))
    return partes, total / tempos.DESENHOS


def planejar_legenda(reel, palavras, duracao):
    """A faixa da legenda, como mais uma parte. Cada bloco tem no máximo 2 linhas."""
    estilo = pasta_do_estilo(reel["estilo"])
    codigo = estilo / "legenda.js"
    if not codigo.is_file():  # estilo sem legenda própria usa a do papel recortado
        codigo = PROJETO / "estilos" / "papel-recortado" / "legenda.js"
    letras = json.loads((codigo.parent / "estilo.json").read_text(encoding="utf-8")).get("letras_na_legenda", 19)
    pedido = {"legenda": {"codigo": estudio.endereco(codigo), "cor": reel["cor"], "blocos": legenda.dividir(palavras, letras, duracao)}}
    instantes = [(round((k + 0.5) / QUADROS, 4), 0) for k in range(round(duracao * QUADROS))]
    return {"nome": "legenda", "pedido": pedido, "instantes": instantes,
            "resumo": _resumo(pedido, len(instantes), *_codigos([PROJETO / "estilos" / "comum", codigo.parent]))}


def _arquivo(pasta, parte):
    return pasta / (parte["resumo"] + (".mov" if "legenda" in parte["pedido"] else ".mp4"))


def _gravar_parte(aberto, parte, destino):
    rascunho = destino.with_suffix(".tmp" + destino.suffix)
    if "legenda" in parte["pedido"]:  # sem perda e com transparência
        tamanho, taxa, saida = FAIXA, QUADROS, ["-c:v", "qtrle", "-pix_fmt", "argb"]
    else:
        tamanho, taxa = (estudio.LARGURA, estudio.ALTURA), tempos.DESENHOS
        saida = ["-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
                 "-c:v", "libx264", "-preset", "ultrafast", "-crf", "8", "-threads", "2", *COR]
    programa = subprocess.Popen(
        _ffmpeg("-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", "{}x{}".format(*tamanho),
                "-r", str(taxa), "-i", "-", *saida, str(rascunho)),
        stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for quadro in aberto.gravar(parte["pedido"], parte["instantes"]):
            programa.stdin.write(quadro)
        programa.stdin.close()
        if programa.wait(60):
            raise OSError("o FFmpeg não terminou")
        rascunho.replace(destino)
    finally:
        if programa.poll() is None:
            programa.kill()
            programa.wait()
        rascunho.unlink(missing_ok=True)


def gravar_partes(partes, pasta, avisar=print):
    """Desenha só as partes que ainda não existem, várias ao mesmo tempo. Devolve o nome das refeitas."""
    pasta.mkdir(parents=True, exist_ok=True)
    fila, falhas, prontas = queue.Queue(), [], []
    novas = [p for p in partes if not _arquivo(pasta, p).is_file()]
    for parte in sorted(novas, key=lambda p: -len(p["instantes"])):  # as compridas primeiro: ninguém espera no fim
        fila.put(parte)

    def trabalhar():
        try:
            with estudio.Estudio() as aberto:
                while not falhas:
                    try:
                        parte = fila.get_nowait()
                    except queue.Empty:
                        return
                    _gravar_parte(aberto, parte, _arquivo(pasta, parte))
                    prontas.append(parte["nome"])
                    avisar(f"Animando as cenas: {len(prontas)} de {len(novas)} partes prontas")
        except BaseException as erro:  # noqa: BLE001 - volta para quem pediu, na outra linha de trabalho
            falhas.append(erro)

    linhas = [threading.Thread(target=trabalhar) for _ in range(min(programas.quantos_juntos(), len(novas)))]
    for linha in linhas:
        linha.start()
    for linha in linhas:
        linha.join()
    if falhas:
        raise falhas[0]
    return [p["nome"] for p in novas]


# ---------- Som ----------

def _medir_som(arquivo, filtro):
    texto = _rodar(_ffmpeg("-i", str(arquivo), "-af", f"{filtro},ebur128=peak=true", "-f", "null", "-"))
    fim = texto[texto.rindex("Summary:"):]
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", fim)[1]), float(re.search(r"Peak:\s+(-?[\d.]+|-inf) dBFS", fim)[1])


def filtro_do_som(arquivo):
    """Deixa o som no volume das redes sociais. O limitador segura os picos, para não estourar."""
    def filtro(ganho):
        # Os dois lados iguais desde já: medir em um lado só daria outro volume no vídeo pronto.
        return (f"aformat=channel_layouts=mono,pan=stereo|c0=c0|c1=c0,aresample=192000,volume={ganho:.2f}dB,"
                f"alimiter=limit={10 ** (PICO / 20):.4f}:attack=2:release=60:level=false,aresample=48000")
    ganho = 0
    for _ in range(4):  # o limitador tira um pouco do volume: compensa até acertar
        falta = VOLUME - _medir_som(arquivo, filtro(ganho))[0]
        ganho += falta
        if abs(falta) < 0.1:
            break
    return filtro(ganho)


# ---------- Montagem ----------

def montar(reel_id, avisar=print, com_legenda=True):
    """Faz o vídeo do reel com a narração, o estilo e a cor escolhidos, com ou sem legenda."""
    comecou = time.monotonic()
    imagens.aprovadas(reel_id)
    reel = banco.roteiro_aprovado(reel_id)
    audio, palavras = fala_em_uso(reel)
    partes, duracao = planejar(reel, palavras)
    faixa = [planejar_legenda(reel, palavras, duracao)] if com_legenda else []
    pasta = PROJETO / "reels" / str(reel_id) / "video"
    refeitas = gravar_partes(partes + faixa, pasta / "partes", avisar)

    avisar("Juntando as cenas com a narração")
    numero = banco.proximo_video(reel_id)
    lista = pasta / "partes" / "ordem.txt"
    lista.write_text("".join(f"file '{p['resumo']}.mp4'\n" for p in partes), encoding="utf-8")
    arquivo = pasta / f"reel-v{numero}{'' if com_legenda else '-sem-legenda'}.mp4"
    escrever, filtro = [], f"[0:v]fps={QUADROS}[pronto]"
    if faixa:
        escrever = ["-i", str(_arquivo(pasta / "partes", faixa[0]))]
        filtro = (f"[0:v]fps={QUADROS}[cenas];[2:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva420p[faixa];"
                  f"[cenas][faixa]overlay=0:{TOPO_DA_FAIXA}:eof_action=pass[pronto]")
    som = PROJETO / audio["arquivo"]
    _rodar(_ffmpeg("-v", "error", "-f", "concat", "-i", str(lista), "-i", str(som), *escrever,
                   "-filter_complex", filtro, "-map", "[pronto]", "-map", "1:a", "-af", filtro_do_som(som) + ",apad", "-t", f"{duracao:.4f}", "-ac", "2",
                   "-r", str(QUADROS), "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-maxrate", "16M", "-bufsize", "32M",
                   "-pix_fmt", "yuv420p", *COR, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(arquivo)))
    banco.guardar_video(reel, numero, com_legenda, arquivo.relative_to(PROJETO).as_posix(), round(duracao, 2))
    return {"arquivo": arquivo, "refeitas": refeitas, "duracao": duracao, "segundos": time.monotonic() - comecou}
