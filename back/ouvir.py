"""Peça: BACK. Ouve o áudio com o Whisper do Transcritor e compara com o roteiro."""

import os
import re
import unicodedata
from difflib import SequenceMatcher

import transcritor

# Jeitos de falar que valem a mesma coisa. Sem isto, "pra" e "para" pareceriam troca.
IGUAIS = {"pra": "para", "pro": "para o", "ta": "esta", "to": "estou", "ce": "voce", "vc": "voce"}
UNIDADES = ("zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis "
            "dezessete dezoito dezenove").split()
DEZENAS = "vinte trinta quarenta cinquenta sessenta setenta oitenta noventa".split()
CENTENAS = "cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos".split()
PARECIDA = 0.7    # a partir daqui é a mesma palavra, mal ouvida
DIFERENTE = 0.6   # abaixo disto a fala não é a do roteiro


def pode_ouvir():
    pasta = transcritor.encontrar()
    return bool(pasta and transcritor.tem_qualidade_melhor(pasta))


def ouvir(arquivo):
    """Devolve as palavras faladas, com início e fim em segundos. Usa só o processador."""
    from faster_whisper import WhisperModel

    nucleos = min(os.cpu_count() or 4, max(4, (os.cpu_count() or 4) // 2))
    modelo = WhisperModel(str(transcritor.encontrar() / "modelos" / "turbo"),
                          device="cpu", compute_type="int8", cpu_threads=nucleos)
    trechos, _ = modelo.transcribe(str(arquivo), language="pt", word_timestamps=True, vad_filter=True,
                                   condition_on_previous_text=False)
    return [{"palavra": palavra.word.strip(), "inicio": round(float(palavra.start), 3),
             "fim": round(float(palavra.end), 3)} for trecho in trechos for palavra in trecho.words or []]


def simples(palavra):
    letras = unicodedata.normalize("NFD", palavra.lower())
    letras = re.sub(r"[^a-z0-9]", "", "".join(l for l in letras if not unicodedata.combining(l)))
    return IGUAIS.get(letras, letras)


def por_extenso(numero):
    """9 vira "nove". Serve até 999.999, só para comparar: o Whisper escreve número com algarismo."""
    def junta(alto, resto, liga=" e "):
        return alto + (liga + por_extenso(resto) if resto else "")

    if numero < 20:
        return UNIDADES[numero]
    if numero < 100:
        return junta(DEZENAS[numero // 10 - 2], numero % 10)
    if numero < 1000:
        return "cem" if numero == 100 else junta(CENTENAS[numero // 100 - 1], numero % 100)
    mil, resto = divmod(numero, 1000)
    alto = "mil" if mil == 1 else por_extenso(mil) + " mil"
    return junta(alto, resto, " e " if resto <= 100 or resto % 100 == 0 else " ")


def _numeros_por_extenso(palavra):
    """As palavras que se falam ao ler "9%" ou "1.200". O que não é número volta igual."""
    achado = re.fullmatch(r"(\d{1,3}(?:\.\d{3})|\d{1,6})?(%?)", palavra.strip(" .,;:!?\"'"))
    if not achado or not (achado[1] or achado[2]):
        return [palavra]
    numero = por_extenso(int(achado[1].replace(".", ""))).split() if achado[1] else []
    return numero + (["por", "cento"] if achado[2] else [])


def _separar(palavras):
    """Pares (palavra para comparar, palavra como foi escrita)."""
    soltas = [solta for p in palavras for solta in _numeros_por_extenso(p)]
    return [(simples(p), p.strip(" .,;:!?\"'")) for p in soltas if simples(p)]


def _parecidas(a, b):
    a, b = a.replace(" ", ""), b.replace(" ", "")
    return SequenceMatcher(None, a, b, autojunk=False).ratio() >= PARECIDA


def comparar(roteiro, ouvidas):
    """Diz o que faltou, o que foi trocado e o que sobrou. Palavra só mal ouvida não conta."""
    a, b = _separar(roteiro.split()), _separar(ouvidas)
    faltou, trocou, sobrou, certas = [], [], [], 0
    for tipo, a1, a2, b1, b2 in SequenceMatcher(
            None, [p for p, _ in a], [p for p, _ in b], autojunk=False).get_opcodes():
        pedaco, dito = a[a1:a2], b[b1:b2]
        if tipo == "equal":
            certas += len(pedaco)
            continue
        if pedaco and dito and _parecidas(" ".join(p for p, _ in pedaco), " ".join(p for p, _ in dito)):
            certas += len(pedaco)
            continue
        if len(pedaco) == len(dito):  # troca de um para um: salva as que foram só mal ouvidas
            pares = [(p, d) for p, d in zip(pedaco, dito) if not _parecidas(p[0], d[0])]
            certas += len(pedaco) - len(pares)
            pedaco, dito = [p for p, _ in pares], [d for _, d in pares]
        if all(len(p) == 1 for p, _ in pedaco + dito):  # "com o uso" vira "com uso": emenda normal da fala
            certas += len(pedaco)
            continue
        escrito, falado = " ".join(p for _, p in pedaco), " ".join(d for _, d in dito)
        if escrito and falado:
            trocou.append([escrito, falado])
        elif escrito:
            faltou.append(escrito)
        elif falado:
            sobrou.append(falado)
    acerto = certas / len(a) if a else 0
    nivel = "diferente" if acerto < DIFERENTE else "pequenas" if faltou or trocou or sobrou else "igual"
    return {"nivel": nivel, "acerto": round(acerto, 3), "faltou": faltou, "trocou": trocou,
            "sobrou": sobrou, "ouvido": " ".join(ouvidas)}
