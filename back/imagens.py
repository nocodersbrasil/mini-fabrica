"""Peça: BACK. As imagens paradas: estilo, foto de cada cena, versões e aprovação.

O código de cada cena fica em reels/<reel>/cenas/cena-<número>.js. A foto e uma cópia do código
ficam em reels/<reel>/imagens. Uma versão guardada nunca é apagada nem trocada.
"""

import hashlib
import json
import shutil
from pathlib import Path

import estudio
import tempos
from banco import banco

PROJETO = Path(__file__).resolve().parent.parent
PASTAS_DE_ESTILOS = (PROJETO / "estilos", PROJETO / "meus" / "estilos")


class Recusado(Exception):
    """Algo impede as imagens. A mensagem já é a que o aluno lê."""


def estilos(em_teste=False):
    """Os estilos prontos e os do aluno: {chave: {nome, cores}}. Os do aluno só entram depois de aprovados."""
    achados = {}
    for pasta in PASTAS_DE_ESTILOS:
        for arquivo in sorted(pasta.glob("*/estilo.json")):
            if arquivo.parent.name in achados:  # o nome de um estilo pronto não pode ser tomado
                continue
            try:
                estilo = json.loads(arquivo.read_text(encoding="utf-8"))
                estilo["nome"], estilo["cores"].items()
            except (ValueError, KeyError, AttributeError, TypeError):
                continue  # um estilo pela metade não pode derrubar os outros
            if pasta == PASTAS_DE_ESTILOS[0] or estilo.get("aprovado") or em_teste:
                achados[arquivo.parent.name] = estilo
    return achados


def estilos_esperando():
    """Estilos que o aluno começou a criar e ainda não aprovou: {chave: nome}."""
    prontos = estilos()
    return {chave: estilo["nome"] for chave, estilo in estilos(em_teste=True).items() if chave not in prontos}


def aprovar_estilo(chave, palavras):
    """O aluno aprovou um estilo dele. Confere se está completo e se ele abre em todas as cores."""
    pasta = PASTAS_DE_ESTILOS[1] / chave
    estilo = estilos(em_teste=True).get(chave)
    if not estilo or not pasta.is_dir() or (PASTAS_DE_ESTILOS[0] / chave).is_dir():
        raise Recusado("Não achei esse estilo entre os seus, ou o nome já é de um estilo pronto.")
    faltam = [nome for nome in ("ficha.md", "pecas.js", "padrao.js") if not (pasta / nome).is_file()]
    if faltam or not estilo["cores"]:
        raise Recusado("O estilo ainda não está completo. Falta: " + ", ".join(faltam or ["escolher as cores"]) + ".")
    with estudio.Estudio() as aberto:
        for cor in estilo["cores"]:
            aberto.fotografar(pasta / "padrao.js", cor)
    estilo["aprovado"] = palavras
    (pasta / "estilo.json").write_text(json.dumps(estilo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return estilo["nome"]


def escolher_estilo(reel_id, estilo, cor=None):
    prontos = estilos()
    if estilo not in prontos:
        raise Recusado("Esse estilo não existe. Os que existem: " + ", ".join(prontos) + ".")
    cores = prontos[estilo]["cores"]
    cor = cor or next(iter(cores))
    if cor not in cores:
        raise Recusado(f"O estilo {prontos[estilo]['nome']} tem estas cores: " + ", ".join(cores) + ".")
    banco.escolher_estilo(reel_id, estilo, cor)
    return prontos[estilo]["nome"], cores[cor]


def pasta_das_cenas(reel_id):
    return PROJETO / "reels" / str(reel_id) / "cenas"


def _digital(dados):
    return hashlib.sha256(dados).hexdigest()


def atuais(reel):
    """A imagem que vale hoje para cada cena, ou None. Muda se mudar a frase, o estilo ou a cor."""
    guardadas = banco.imagens(reel["id"])
    saida = {}
    for cena in reel["cenas"]:
        servem = [i for i in guardadas if i["numero"] == cena["numero"] and i["descricao"] == cena["imagem"]
                  and i["estilo"] == reel["estilo"] and i["cor"] == reel["cor"] and (PROJETO / i["arquivo"]).is_file()]
        saida[cena["numero"]] = servem[-1] if servem else None
    return saida


def fotografar(reel_id, numeros=(), avisar=print):
    """Fotografa as cenas pedidas (ou todas). Só cria versão nova quando a imagem muda de verdade."""
    reel = banco.roteiro_aprovado(reel_id)
    if not reel["estilo"]:
        raise Recusado("Escolha primeiro o estilo e a cor deste reel.")
    cenas = {cena["numero"]: cena for cena in reel["cenas"]}
    numeros = list(numeros) or list(cenas)
    for numero in numeros:
        if numero not in cenas:
            raise Recusado(f"Este reel não tem a cena {numero}.")
        if not (pasta_das_cenas(reel_id) / f"cena-{numero}.js").is_file():
            raise Recusado(f"A cena {numero} ainda não foi desenhada.")
    destino = PROJETO / "reels" / str(reel_id) / "imagens"
    destino.mkdir(parents=True, exist_ok=True)
    resultado = {}
    with estudio.Estudio() as aberto:
        for numero in numeros:
            avisar(f"Fotografando a cena {numero}")
            codigo = pasta_das_cenas(reel_id) / f"cena-{numero}.js"
            # A foto usa um tempo estimado: trocar a voz nunca muda a imagem parada.
            foto = aberto.fotografar(codigo, reel["cor"], **tempos.estimar(cenas[numero]["fala"]))
            atual = atuais(reel)[numero]
            if atual and atual["digital"] == _digital(foto):
                resultado[numero] = "igual"
                continue
            versao = banco.proxima_versao_de_imagem(reel_id, numero)
            arquivo = destino / f"cena-{numero}-v{versao}.png"
            arquivo.write_bytes(foto)
            shutil.copyfile(codigo, arquivo.with_suffix(".js"))
            banco.guardar_imagem(reel_id, numero, versao, cenas[numero]["imagem"], reel["estilo"], reel["cor"],
                                 arquivo.relative_to(PROJETO).as_posix(), _digital(foto))
            resultado[numero] = f"versão {versao}"
    return resultado


def aprovar(reel_id, numeros, palavras):
    if not palavras.strip():
        raise Recusado("Faltam as palavras do aluno.")
    prontas = atuais(banco.roteiro_aprovado(reel_id))
    for numero in numeros:
        if not prontas.get(numero):
            raise Recusado(f"A cena {numero} ainda não tem imagem para aprovar.")
    for numero in numeros:
        banco.aprovar_imagem(prontas[numero]["id"], palavras.strip())


def aprovadas(reel_id):
    """A porta para a animação: devolve as imagens ou recusa, dizendo quais cenas faltam."""
    prontas = atuais(banco.roteiro_aprovado(reel_id))
    faltam = [str(n) for n, i in prontas.items() if not i or not i["aprovado_em"]
              or _digital((PROJETO / i["arquivo"]).read_bytes()) != i["digital"]]
    if faltam:
        raise banco.NaoAprovado(f"Falta aprovar a imagem destas cenas: {', '.join(faltam)}. "
                                "Mostre ao aluno e espere a aprovação dele.")
    return prontas
