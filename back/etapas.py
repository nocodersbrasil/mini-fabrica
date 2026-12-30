"""Peça: BACK. Em que passo cada reel está, o que já foi feito e de quem é a vez.

O comando do Claude e a tela usam esta mesma conta. É ela que permite fechar tudo e continuar outro dia.
"""

import re

import imagens
import narracao
from banco import banco

NOMES = ("roteiro", "voz", "imagens", "vídeo")


def _juntar(itens):
    itens = [str(item) for item in itens]
    return " e ".join([", ".join(itens[:-1]), itens[-1]]) if len(itens) > 1 else "".join(itens)


def _cenas(numeros):
    return ("a cena " if len(numeros) == 1 else "as cenas ") + _juntar(numeros)


def voz_em_uso(reel):
    """O áudio escolhido, se ainda existir e for deste roteiro."""
    texto = narracao.texto_do(reel)
    return next((n for n in banco.narracoes(reel["id"]) if n["id"] == reel["narracao_id"] and n["texto"] == texto
                 and (imagens.PROJETO / n["arquivo"]).is_file()), None)


def ultimo_video(reel, legenda=None):
    """O vídeo mais novo (com, sem ou qualquer legenda) e se ele combina com as escolhas de agora."""
    feitos = [v for v in banco.videos(reel["id"]) if (imagens.PROJETO / v["arquivo"]).is_file()
              and legenda in (None, bool(v["legenda"]))]
    if not feitos:
        return None
    ultimo = feitos[-1]
    return {**ultimo, "atual": ultimo["roteiro"] == reel["versao_atual"]
            and all(ultimo[campo] == reel[campo] for campo in ("narracao_id", "estilo", "cor"))}


def _estilo_do_aluno():
    """Um estilo que o aluno criou e ainda não aprovou não pode ser esquecido: (pergunta, recado ao Claude) ou None."""
    esperando = imagens.estilos_esperando()
    if not esperando:
        return None
    nomes = _juntar(f"“{nome}”" for nome in esperando.values())
    pastas = _juntar(f"meus/estilos/{chave}" for chave in esperando)
    return (f"você aprova o seu estilo {nomes}, quer mudar algo nele ou prefere outro?",
            f"O aluno começou um estilo próprio e ainda não aprovou ({pastas}). Termine o que faltar, mostre de novo e "
            "pergunte, antes de sugerir outro. Skill: criar-estilo.")


def _passo(reel):
    """Quantas etapas estão prontas, o que o aluno responde (ou None) e o que o Claude faz."""
    n = reel["id"]
    if not reel["aprovado_em"]:
        return 0, "você aprova o roteiro ou quer mudar algo?", f"Mostre o roteiro inteiro (ver {n}) e espere a resposta. Skill: roteirista."
    audio = voz_em_uso(reel)
    if not audio:
        proprio = None if reel["estilo"] else _estilo_do_aluno()
        junto = "" if reel["estilo"] else f" {proprio[1]}" if proprio else " Na mesma mensagem, ofereça o estilo e a cor (estilos)."
        pergunta = "você envia a gravação da sua voz" if reel["privado"] else "qual voz você quer"
        pergunta += "?" if reel["estilo"] else f"? E {proprio[0]}" if proprio else ", e qual estilo de desenho?"
        return 1, pergunta, f"Avise se vai gastar pedido de voz e espere a resposta. Skill: narracao.{junto}"
    if (audio["conferencia"] or {}).get("nivel") == "diferente":
        return 1, "a fala saiu diferente do roteiro. Você quer trocar a voz ou gravar de novo?", "Mostre o que ficou diferente (narracao). Skill: narracao."
    if not reel["estilo"]:
        return 2, *(_estilo_do_aluno() or ("qual estilo de desenho e qual cor você quer?", "Mostre os estilos (estilos). Skill: desenhar-cenas."))
    pasta, prontas = imagens.pasta_das_cenas(n), imagens.atuais(reel)
    tem = [c for c in prontas if (pasta / f"cena-{c}.js").is_file()]
    faltam = [c for c in prontas if c not in tem]
    if faltam:
        ja = f" Já existe o desenho d{_cenas(tem)}: não refaça." if tem else ""
        return 2, None, f"Desenhe {_cenas(faltam)}.{ja} Skill: desenhar-cenas."
    sem_foto = [c for c, imagem in prontas.items() if not imagem]
    if sem_foto:
        return 2, None, (f"Fotografe {_cenas(sem_foto)} (fotografar {n} {' '.join(map(str, sem_foto))}). Se a frase da imagem mudou no "
                         "roteiro, redesenhe antes. Skill: desenhar-cenas.")
    esperam = [c for c, imagem in prontas.items() if not imagem["aprovado_em"]]
    if esperam:
        return 2, f"você aprova a imagem d{_cenas(esperam)} ou quer mudar alguma?", f"Mostre as imagens (imagens {n}) e espere a resposta. Skill: desenhar-cenas."
    video = ultimo_video(reel)
    if not video or not video["atual"]:
        paradas = [c for c in prontas if not re.search(r"\bfala\s*\.\s*(em|fim)\b", (pasta / f"cena-{c}.js").read_text(encoding="utf-8"))]
        antes = f"Falta dar movimento a {_cenas(paradas)[2:] if len(paradas) == 1 else _cenas(paradas)}. " if paradas else ""
        return 3, None, f"{antes}Gere o vídeo (video {n}). Skill: animar-cenas."
    return 4, "quer mudar alguma coisa?", f"O vídeo está em {video['arquivo']}. Também dá para assistir na tela."


VEZ_DO_CLAUDE = {2: "desenhar as cenas", 3: "animar as cenas e gerar o vídeo"}


def situacao(reel):
    """Tudo que a conversa e a tela mostram sobre o andamento. 'reel' vem de banco.abrir(), na versão atual."""
    prontas, pergunta, claude = _passo(reel)
    feitas = list(NOMES[:prontas])
    if prontas == 1 and reel["estilo"] and all(i and i["aprovado_em"] for i in imagens.atuais(reel).values()):
        feitas.append("imagens")  # as imagens podem ficar prontas antes da voz
    vez = pergunta or f"nada por enquanto. Agora é a vez do Claude: {VEZ_DO_CLAUDE[prontas]}."
    feito = _juntar(feitas) or "roteiro escrito"
    falta = _juntar([nome for nome in NOMES if nome not in feitas] if prontas else ("a sua aprovação", *NOMES[1:]))
    curta = ("Vídeo pronto" if prontas == 4 else f"Esperando você: {('aprovar o roteiro', 'escolher a voz', 'responder sobre as imagens')[prontas]}"
             if pergunta else f"Vez do Claude: {VEZ_DO_CLAUDE[prontas]}")
    return {"etapas": [{"nome": nome.capitalize(), "situacao": "feito" if nome in feitas else "agora" if i == prontas else "depois"}
                       for i, nome in enumerate(NOMES)],
            "prontas": len(feitas), "curta": curta, "espera_aluno": bool(pergunta) and prontas < 4, "claude": claude,
            "linha": f"Feito: {feito}. Falta: {falta or 'nada'}. Você responde: {vez}"}
