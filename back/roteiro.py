"""Peça: BACK. Confere o roteiro antes de guardar.

Aqui ficam as regras que dá para conferir por código. As outras, como ter uma ideia só ou
soar falado, são da skill do roteirista.
"""

import re
import unicodedata

MAXIMO_DE_PALAVRAS = 95
CENAS = range(4, 7)
# Medido numa narração inteira com a voz Charon: 89 palavras em 27,5 segundos.
PALAVRAS_POR_SEGUNDO = 3.2

PROIBIDO = {
    r"\ba verdade e que\b": "a verdade é que",
    r"\be ai que (tudo|o jogo|a magica|a chave)\b": "e é aí que tudo muda",
    r"\bnao e (so |apenas |mais )?sobre\b.{1,80}\be sobre\b": "não é sobre X, é sobre Y",
}
ABERTURA_GENERICA = re.compile(
    r"^\W*(e )?(voce|vc|ce|tu) (ja )?(sabia|parou (pra|para) pensar|se perguntou|imaginou)\b"
    r"|^\W*(ja (parou (pra|para) pensar|se perguntou|imaginou|pensou)|sabia que)\b")
EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u20E3]")


def _simples(texto):
    """Minúsculas, sem acento e em uma linha só, para comparar."""
    texto = unicodedata.normalize("NFD", texto.lower())
    return " ".join("".join(letra for letra in texto if not unicodedata.combining(letra)).split())


def _palavras_fortes(texto):
    return {palavra for palavra in re.findall(r"\w+", _simples(texto)) if len(palavra) > 3}


def contar_palavras(cenas):
    return sum(1 for cena in cenas for pedaco in cena["fala"].split() if re.search(r"\w", pedaco))


def segundos(cenas):
    return round(contar_palavras(cenas) / PALAVRAS_POR_SEGUNDO)


def limpar(cenas):
    """Garante que cada cena tem fala e imagem em texto, sem espaço sobrando."""
    if not isinstance(cenas, list):
        raise ValueError("'cenas' precisa ser uma lista.")
    limpas = []
    for numero, cena in enumerate(cenas, 1):
        campos = [cena.get(campo) if isinstance(cena, dict) else None for campo in ("fala", "imagem")]
        if not all(isinstance(campo, str) and campo.strip() for campo in campos):
            raise ValueError(f"A cena {numero} precisa ter 'fala' e 'imagem'.")
        fala, imagem = (unicodedata.normalize("NFC", " ".join(campo.split())) for campo in campos)
        limpas.append({"fala": fala, "imagem": imagem})
    return limpas


def problemas(cenas):
    """O que impede de guardar o roteiro. Lista vazia quer dizer que está tudo certo."""
    achados = []
    if len(cenas) not in CENAS:
        achados.append(f"Tem {len(cenas)} cenas. Precisa ter de 4 a 6.")
    total = contar_palavras(cenas)
    if total > MAXIMO_DE_PALAVRAS:
        achados.append(f"Tem {total} palavras. O máximo é {MAXIMO_DE_PALAVRAS}.")
    falas = " ".join(cena["fala"] for cena in cenas)
    if EMOJI.search(falas):
        achados.append("Tem emoji na fala.")
    if ABERTURA_GENERICA.search(_simples(falas)):
        achados.append("Começa com uma pergunta genérica.")
    achados += [f"Usa a fórmula proibida: \"{nome}\"."
                for regra, nome in PROIBIDO.items() if re.search(regra, _simples(falas))]
    for numero, cena in enumerate(cenas, 1):
        fala = _palavras_fortes(cena["fala"])
        if len(fala) >= 3 and len(fala & _palavras_fortes(cena["imagem"])) / len(fala) > 0.6:
            achados.append(f"Na cena {numero}, a imagem só repete a fala.")
    return achados


def conferir_com_a_origem(cenas, origem):
    """Números e nomes que estão na fala e não aparecem na transcrição. É aviso, não impede."""
    conhecidas = set(re.findall(r"\w+", _simples(origem)))
    suspeitas = []
    for cena in cenas:
        for frase in re.split(r"[.!?:]\s+", cena["fala"]):
            for posicao, palavra in enumerate(re.findall(r"\w+", frase)):
                tem_cara_de_dado = palavra[0].isdigit() or (posicao and palavra[0].isupper())
                if tem_cara_de_dado and _simples(palavra) not in conhecidas and palavra not in suspeitas:
                    suspeitas.append(palavra)
    return suspeitas
