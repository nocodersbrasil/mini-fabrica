"""Peça: BACK. O tempo de cada palavra do roteiro e o momento em que cada cena entra.

O Whisper diz quando cada palavra foi falada. O texto é sempre o do roteiro aprovado: se ele ouviu
"cassete" escrito de outro jeito, vale o que o aluno aprovou.
"""

import wave
from difflib import SequenceMatcher

import numpy
import ouvir

DESENHOS = 12     # desenhos por segundo: o jeito de papel mexido à mão, foto por foto
PASSAGEM = 6      # desenhos que dura a troca de cena
SEGURA = 1.0      # segundos com o quadro final parado
LETRAS_POR_SEGUNDO = 14
CURTA = 0.08      # segundos: o menor tempo de uma palavra
FATIA = 0.02      # segundos de cada pedacinho de som medido


def _palavras_do(cenas):
    """As palavras do roteiro, com a cena de cada uma. Travessão solto fica junto da palavra anterior."""
    saida = []
    for cena in cenas:
        for palavra in cena["fala"].split():
            if ouvir.simples(palavra):
                saida.append({"cena": cena["numero"], "palavra": palavra})
            elif saida and saida[-1]["cena"] == cena["numero"]:
                saida[-1]["palavra"] += " " + palavra
    return saida


def _repartir(palavras, inicio, fim):
    """Divide um intervalo entre as palavras, conforme o tamanho de cada uma."""
    pesos = [len(p["palavra"]) + 1 for p in palavras]
    for palavra, peso in zip(palavras, pesos):
        palavra["inicio"], palavra["fim"] = inicio, inicio + (fim - inicio) * peso / sum(pesos)
        inicio = palavra["fim"]


def alinhar(cenas, ouvidas):
    """Dá a cada palavra do roteiro o início e o fim, em segundos, dentro do áudio."""
    escritas = _palavras_do(cenas)
    ouvidas = [p for p in ouvidas if ouvir.simples(p["palavra"])]
    trechos = SequenceMatcher(None, [ouvir.simples(p["palavra"]) for p in escritas],
                              [ouvir.simples(p["palavra"]) for p in ouvidas], autojunk=False).get_opcodes()
    for tipo, a1, a2, b1, b2 in trechos:
        if tipo == "insert":
            continue
        if tipo == "equal" or a2 - a1 == b2 - b1:
            for escrita, ouvida in zip(escritas[a1:a2], ouvidas[b1:b2]):
                escrita["inicio"], escrita["fim"] = ouvida["inicio"], ouvida["fim"]
        elif b2 > b1:
            _repartir(escritas[a1:a2], ouvidas[b1]["inicio"], ouvidas[b2 - 1]["fim"])
        else:  # não foi ouvida: cabe no espaço entre as vizinhas
            antes = ouvidas[b1 - 1]["fim"] if b1 else 0
            depois = ouvidas[b1]["inicio"] if b1 < len(ouvidas) else antes + 0.2 * (a2 - a1)
            _repartir(escritas[a1:a2], antes, max(depois, antes + 0.05))
    return escritas


def _silencios(arquivo):
    """Os trechos sem voz do áudio, como (começo, fim). Vazio se o fundo for barulhento demais para saber."""
    with wave.open(str(arquivo), "rb") as som:
        if som.getsampwidth() != 2:
            return []
        taxa, canais = som.getframerate(), som.getnchannels()
        onda = numpy.frombuffer(som.readframes(som.getnframes()), dtype="<i2").astype("f4") / 32768
    fatia = int(taxa * FATIA) * canais
    onda = onda[:len(onda) // fatia * fatia].reshape(-1, fatia)
    if not len(onda):
        return []
    nivel = 20 * numpy.log10(numpy.sqrt((onda ** 2).mean(axis=1)) + 1e-6)
    voz, fundo = numpy.percentile(nivel, 90), numpy.percentile(nivel, 5)
    corte = max(voz - 28, fundo + 8)
    if corte > voz - 12:
        return []
    trechos, comeco = [], None
    for lugar, quieto in enumerate([*(nivel < corte), False]):
        if quieto and comeco is None:
            comeco = lugar
        elif not quieto and comeco is not None:
            if lugar - comeco >= 4:
                trechos.append((comeco * FATIA, lugar * FATIA))
            comeco = None
    return trechos


def acertar_pelo_som(palavras, arquivo):
    """Depois de uma pausa, o Whisper marca a palavra até meio segundo fora. Ela começa onde o som volta."""
    silencios = _silencios(arquivo)
    for antes, palavra in zip([None, *palavras], palavras):
        if antes and antes["palavra"][-1] not in ".,;:!?…" and palavra["inicio"] - antes["fim"] < 0.1:
            continue
        perto = [(fim - comeco, fim) for comeco, fim in silencios
                 if palavra["inicio"] - 0.35 <= fim <= palavra["fim"] - 0.03 and (not antes or comeco > antes["inicio"])]
        if perto:
            palavra["inicio"] = round(max(perto)[1], 3)
            if antes:
                antes["fim"] = min(antes["fim"], palavra["inicio"])
    return _uma_por_vez(palavras)


def _uma_por_vez(palavras):
    """Palavras curtas coladas ("o uso") podem vir com o mesmo começo. Cada uma ganha o seu momento."""
    for antes, palavra in zip(palavras, palavras[1:]):
        if palavra["inicio"] - antes["inicio"] < CURTA:
            palavra["inicio"] = round(min(antes["inicio"] + CURTA, (antes["inicio"] + max(palavra["fim"], antes["inicio"] + 0.02)) / 2), 3)
            antes["fim"], palavra["fim"] = palavra["inicio"], max(palavra["fim"], palavra["inicio"] + 0.01)
    return palavras


def estimar(fala):
    """Tempos imaginados pelo tamanho das palavras, para a imagem parada, que existe antes da voz."""
    palavras = _palavras_do([{"numero": 1, "fala": fala}])
    letras = sum(len(p["palavra"]) + 1 for p in palavras)
    _repartir(palavras, 0.4, 0.4 + letras / LETRAS_POR_SEGUNDO)
    return {"palavras": [{c: p[c] for c in ("palavra", "inicio", "fim")} for p in palavras],
            "dura": palavras[-1]["fim"] + 0.4}


def linha_do_tempo(palavras):
    """Em que desenho cada cena entra e quantos desenhos tem o vídeo inteiro.

    A troca acontece na pausa entre as cenas e termina quando a próxima fala começa.
    """
    numeros = sorted({p["cena"] for p in palavras})
    entradas = {numeros[0]: 0}
    for antes, depois in zip(numeros, numeros[1:]):
        fim = max(p["fim"] for p in palavras if p["cena"] == antes)
        inicio = min(p["inicio"] for p in palavras if p["cena"] == depois)
        entra = max(min(fim + 0.12, inicio - PASSAGEM / DESENHOS), fim - 0.25)
        entradas[depois] = max(round(entra * DESENHOS), entradas[antes] + PASSAGEM + 1)
    ultima = palavras[-1]["fim"]
    return entradas, round((ultima + SEGURA) * DESENHOS), ultima
