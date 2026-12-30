"""Peça: BACK. Divide a fala em blocos de legenda: no máximo 2 linhas, sem quebrar em lugar estranho."""

import ouvir

# Palavras que pedem a próxima. Terminar uma linha nelas deixa a frase pendurada.
PENDURA = set("a o as os um uma e de da do das dos em no na nos nas com por pra para pro que se ou mas "
              "nao so ja mais bem muito meu tua teu seu sua minha ta ao aos sem ate".split())
PRONOMES = set("eu tu ele ela eles elas voce voces".split())   # incomodam menos: "troca só ela" termina bem
SOBRA = 0.35     # segundos que o bloco fica na tela depois da última palavra
EMENDA = 0.6     # pausa menor que isto: o bloco espera o próximo, para a legenda não piscar


def _pendurada(palavra):
    """1 se a palavra pede a próxima, 0,3 se for pronome, 0 se fecha bem."""
    limpa = palavra["palavra"].lower().strip("\"'“”")
    if limpa[-1:] in ".,;:!?…":
        return 0
    simples = ouvir.simples(limpa)
    return 1 if limpa in PENDURA or simples in PENDURA else 0.3 if simples in PRONOMES else 0


def _tamanho(palavras):
    return sum(len(p["palavra"]) for p in palavras) + len(palavras) - 1


def _em_linhas(palavras, letras):
    """A melhor divisão em 1 ou 2 linhas, com o quanto ela incomoda. None se não couber."""
    def cabe(linha):
        return len(linha) == 1 or _tamanho(linha) <= letras  # palavra comprida demais: o desenho encolhe

    opcoes = [(0, [palavras])] if cabe(palavras) else []
    for corte in range(1, len(palavras)):
        cima, baixo = palavras[:corte], palavras[corte:]
        if cabe(cima) and cabe(baixo):
            nota = 1 + abs(_tamanho(cima) - _tamanho(baixo)) * 0.25 + 7 * _pendurada(cima[-1])
            opcoes.append((nota, [cima, baixo]))
    return min(opcoes, key=lambda o: o[0]) if opcoes else None


def _incomodo(palavras, ultima_da_cena):
    """Nota de um bloco: quanto menor, melhor de ler."""
    nota = 4
    fim = palavras[-1]["palavra"][-1]
    if not ultima_da_cena and fim not in ".!?":
        nota += 2 if fim in ",;:" else 7 if len(palavras) > 3 else 8.5
    nota += 20 * _pendurada(palavras[-1])
    if len(palavras) == 1:
        nota += 300
    if palavras[-1]["fim"] - palavras[0]["inicio"] < 0.7:
        nota += 15
    for antes, depois in zip(palavras, palavras[1:]):
        if antes["palavra"][-1] in ".!?":
            nota += 14
        if depois["inicio"] - antes["fim"] > 0.35:
            nota += 5
    return nota


def _blocos_da_cena(palavras, letras):
    melhor = [(0, [])]
    for fim in range(1, len(palavras) + 1):
        opcoes = []
        for inicio in range(max(0, fim - 10), fim):
            pedaco = palavras[inicio:fim]
            linhas = _em_linhas(pedaco, letras)
            if linhas:
                nota = melhor[inicio][0] + linhas[0] + _incomodo(pedaco, fim == len(palavras))
                opcoes.append((nota, melhor[inicio][1] + [linhas[1]]))
        melhor.append(min(opcoes, key=lambda o: o[0]))
    return melhor[-1][1]


def dividir(palavras, letras, duracao):
    """Blocos prontos para desenhar: {de, ate, linhas: [[{palavra, inicio, fim}]]}. O último fica até o fim."""
    blocos = []
    for cena in sorted({p["cena"] for p in palavras}):
        for linhas in _blocos_da_cena([p for p in palavras if p["cena"] == cena], letras):
            todas = [p for linha in linhas for p in linha]
            blocos.append({"de": todas[0]["inicio"], "ate": todas[-1]["fim"],
                           "linhas": [[{c: p[c] for c in ("palavra", "inicio", "fim")} for p in linha] for linha in linhas]})
    for bloco, proximo in zip(blocos, blocos[1:]):
        perto = proximo["de"] - bloco["ate"] < EMENDA
        bloco["ate"] = proximo["de"] if perto else bloco["ate"] + SOBRA
    blocos[-1]["ate"] = duracao
    return blocos
