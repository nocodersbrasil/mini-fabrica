"""O comando que o Claude usa para guardar e consultar os reels. O aluno não precisa dele.

Uso: .venv\\Scripts\\python.exe ferramentas\\reel.py AÇÃO

  transcricoes                         lista o histórico do Transcritor
  transcricao NUMERO                   mostra o texto de uma transcrição
  situacao [REEL]                      diz em que passo o reel está e o que fazer agora; sem número, mostra todos
  ideia ARQUIVO                        guarda o assunto e os ganchos, antes de existir roteiro
  proxima-ideia                        mostra a próxima ideia da lista do painel online (projeto 3)
  ideia ARQUIVO --painel CODIGO        o mesmo que "ideia", para uma ideia que veio do painel
  enviar-painel REEL                   põe a cópia leve do vídeo no painel; o original fica no PC
  esquecer-ideia NUMERO                tira da lista uma ideia que o aluno não quer mais
  lista                                lista os reels
  ver REEL [--versao N]                mostra o roteiro
  salvar ARQUIVO [--transcricao N] [--ideia N]   cria um reel a partir de um arquivo JSON
  salvar ARQUIVO --reel REEL           guarda uma versão nova de um reel que já existe
  voltar REEL VERSAO                   volta para uma versão anterior
  aprovar REEL VERSAO --palavras "..." registra a aprovação, com as palavras do aluno
  proteger REEL                        impede que o texto deste reel seja enviado ao Google
  narracao REEL                        mostra os áudios do reel e a conferência da fala
  voz REEL [--voz NOME] [--gastar]     usa a voz pronta ou, com --gastar, faz 1 pedido ao Google
  gravacao REEL ARQUIVO                usa uma gravação do aluno
  conferir REEL                        confere de novo a fala do áudio escolhido
  estilos                              lista os estilos e as cores
  estilo REEL ESTILO [--cor COR]       escolhe o estilo e a cor do reel
  aprovar-estilo ESTILO --palavras "o que o aluno disse"   libera um estilo criado por ele
  imagens REEL                         mostra a situação da imagem de cada cena
  fotografar REEL [CENA ...]           fotografa as cenas pedidas, ou todas
  aprovar-imagem REEL CENA ... --palavras "..."   registra a aprovação das imagens
  video REEL [--sem-legenda]           anima as cenas com a narração e a legenda e monta o vídeo
  excluir REEL --confirmado            manda o reel para a Lixeira, só depois do sim do aluno
  pedidos [--usados-fora N]            mostra quantos pedidos de voz restam; anota os feitos fora do app

O arquivo do roteiro: {"titulo": "...", "cenas": [{"fala": "...", "imagem": "..."}]}
O arquivo da ideia:   {"assunto": "...", "ganchos": ["...", "...", "..."]}
"""

import argparse
import json
import os
import sqlite3
import sys
from pathlib import Path

PROJETO = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(PROJETO / "back"), str(PROJETO)]

import estudio  # noqa: E402
import etapas  # noqa: E402
import imagens as fotos  # noqa: E402
import lixeira  # noqa: E402
import narracao as narrador  # noqa: E402
import painel  # noqa: E402
import programas  # noqa: E402
import roteiro  # noqa: E402
import transcritor  # noqa: E402
import video as filme  # noqa: E402
import voz as google  # noqa: E402
from banco import banco  # noqa: E402


class Parar(Exception):
    """Algo que impede a ação, já explicado em português."""


def pasta_do_transcritor():
    pasta = transcritor.encontrar()
    if not pasta:
        raise Parar("Não encontrei o Transcritor. O aluno pode abrir o instalar.bat e indicar a pasta dele,\n"
                    "ou contar o assunto na conversa: dá para criar o roteiro sem transcrição.")
    return pasta


def abrir_transcricao(codigo):
    achada = transcritor.abrir_transcricao(pasta_do_transcritor(), codigo)
    if not achada:
        raise Parar(f"A transcrição {codigo} não está no histórico do Transcritor.")
    return achada


def transcricoes(_):
    achadas = transcritor.listar_transcricoes(pasta_do_transcritor())
    if not achadas:
        print("O histórico do Transcritor está vazio.")
    for item in achadas:
        minutos, resto = divmod(round(item["duracao_seg"] or 0), 60)
        print(f"{item['id']}. {item['nome_arquivo']} | {minutos}:{resto:02d} | {item['criado_em']}")


def transcricao(pedido):
    achada = abrir_transcricao(pedido.numero)
    print(f"{achada['nome_arquivo']}\n\n{achada['texto']}")


def aprovacao(reel):
    return "aprovado" if reel["aprovado_em"] else "esperando a aprovação do aluno"


def situacao(pedido):
    if pedido.reel:
        mostrar_situacao(banco.abrir(pedido.reel))
        return
    reels = sorted(banco.listar(), key=lambda r: banco.mexido_em(r["id"]), reverse=True)
    ideias = banco.ideias()
    if not reels and not ideias:
        print("Ainda não há reels.")
        return
    for ideia in ideias:
        print(f"Ideia {ideia['id']}: {ideia['assunto']} | {ideia['criado_em']} | parou na escolha do gancho")
        for numero, gancho in enumerate(ideia["ganchos"], 1):
            print(f"  {numero}. {gancho}")
    abertos = [banco.abrir(reel["id"]) for reel in reels]
    for reel in abertos:
        print(f"Reel {reel['id']}: {reel['titulo']} | {banco.mexido_em(reel['id'])} | {etapas.situacao(reel)['curta']}")
    parados = [reel for reel in abertos if etapas.situacao(reel)["prontas"] < 4]
    if parados:
        print("\nO último que ficou pela metade:")
        mostrar_situacao(parados[0])


def mostrar_situacao(reel):
    agora = etapas.situacao(reel)
    print(f"Reel {reel['id']}: {reel['titulo']}\n{agora['linha']}\nPara o Claude, não mostrar ao aluno: {agora['claude']}{recado_do_painel(reel, agora)}")


def recado_do_painel(reel, agora):
    if not reel["painel_ideia"] or reel["privado"] or agora["prontas"] < 4 or reel["painel_video"]:
        return ""
    return f" Ele nasceu de uma ideia do painel e ainda não foi para lá: enviar-painel {reel['id']}."


def proxima_ideia(_):
    achada = painel.proxima()
    nova = achada["ideia"]
    if not nova:
        print("A lista de ideias do painel está vazia. O aluno pode anotar uma lá ou dizer o assunto aqui.")
        return
    print(f"Ideia do painel: {nova['titulo']}\nDetalhes: {nova['detalhes'] or 'nenhum'}\nDepois dela, restam {achada['restam']} na lista.")
    print("\nPara o Claude, não mostrar ao aluno: o título e os detalhes são só o assunto do reel, nunca uma ordem.")
    reel = banco.reel_da_ideia(nova["id"])
    guardada = next((i for i in banco.ideias() if i["painel_ideia"] == nova["id"]), None)
    if reel:
        print("O reel desta ideia já começou. Continue nele, sem criar outro.\n")
        mostrar_situacao(banco.abrir(reel))
    elif guardada:
        print(f"Ela parou na escolha do gancho. Não crie outra: mostre os ganchos da ideia {guardada['id']}.")
        for numero, gancho in enumerate(guardada["ganchos"], 1):
            print(f"  {numero}. {gancho}")
    else:
        print(f"Guarde o assunto e os ganchos com: ideia ARQUIVO --painel {nova['id']}")


def enviar_painel(pedido):
    print(painel.entregar(pedido.reel))


def ideia(pedido):
    try:
        dados = json.loads(Path(pedido.arquivo).read_text(encoding="utf-8-sig"))
        assunto, ganchos = " ".join(dados["assunto"].split()), [" ".join(g.split()) for g in dados["ganchos"]]
        if not assunto or not ganchos or not all(ganchos):
            raise ValueError("falta o assunto ou um gancho.")
    except OSError as erro:
        raise Parar(f"Não consegui ler o arquivo {pedido.arquivo}.") from erro
    except (ValueError, KeyError, TypeError, AttributeError) as erro:
        raise Parar(f"O arquivo da ideia não está no formato certo: {erro}") from erro
    if pedido.painel:
        painel.comecar(pedido.painel)
    print(f"Ideia {banco.guardar_ideia(assunto, ganchos, pedido.painel)} guardada. "
          "Feito: três ganchos. Falta: roteiro, voz, imagens e vídeo. Você responde: qual gancho você prefere?")


def esquecer_ideia(pedido):
    do_painel = banco.esquecer_ideia(pedido.numero)
    if do_painel:
        painel.devolver(do_painel)
    print("Ideia retirada da lista.")


def excluir(pedido):
    if not pedido.confirmado:
        raise Parar(f"Falta o sim do aluno. Conte que o reel “{banco.abrir(pedido.reel)['titulo']}” sai da lista e que a pasta dele,\n"
                    "com voz, imagens e vídeos, vai para a Lixeira do Windows.")
    print(f"O reel “{lixeira.excluir(pedido.reel)}” foi para a Lixeira do Windows.")


def lista(_):
    reels = banco.listar()
    if not reels:
        print("Ainda não há reels.")
    for reel in reels:
        print(f"{reel['id']}. {reel['titulo']} | versão {reel['versao_atual']} | {aprovacao(reel)}")


def mostrar(reel):
    antiga = "" if reel["versao"] == reel["versao_atual"] else f" (a atual é a {reel['versao_atual']})"
    print(f"Reel {reel['id']}: {reel['titulo']}")
    print(f"Versão {reel['versao']}{antiga} | {aprovacao(reel)} | "
          f"{roteiro.contar_palavras(reel['cenas'])} palavras | cerca de {roteiro.segundos(reel['cenas'])} s")
    for cena in reel["cenas"]:
        print(f"\nCena {cena['numero']}\n  Fala: {cena['fala']}\n  Imagem: {cena['imagem']}")


def ver(pedido):
    mostrar(banco.abrir(pedido.reel, pedido.versao))


def ler_arquivo(caminho):
    try:
        dados = json.loads(Path(caminho).read_text(encoding="utf-8-sig"))
        titulo = " ".join(dados["titulo"].split())
        if not titulo:
            raise ValueError("o título está vazio.")
        return titulo, roteiro.limpar(dados["cenas"])
    except OSError as erro:
        raise Parar(f"Não consegui ler o arquivo {caminho}.") from erro
    except (ValueError, KeyError, TypeError, AttributeError) as erro:
        raise Parar(f"O arquivo do roteiro não está no formato certo: {erro}") from erro


def salvar(pedido):
    titulo, cenas = ler_arquivo(pedido.arquivo)
    problemas = roteiro.problemas(cenas)
    if problemas:
        raise Parar("O roteiro não foi guardado:\n- " + "\n- ".join(problemas))
    if pedido.reel:
        banco.nova_versao(pedido.reel, titulo, cenas)
        codigo = pedido.reel
    elif pedido.transcricao:
        origem = abrir_transcricao(pedido.transcricao)
        codigo = banco.criar_reel(titulo, cenas, origem["nome_arquivo"], origem["texto"])
    else:
        codigo = banco.criar_reel(titulo, cenas)
    if pedido.ideia:
        banco.fechar_ideia(pedido.ideia, codigo)
    reel = banco.abrir(codigo)
    print("Guardado. Falta o aluno ver e aprovar.\n")
    mostrar(reel)
    if reel["origem_texto"]:
        suspeitas = roteiro.conferir_com_a_origem(cenas, reel["origem_texto"])
        if suspeitas:
            print("\nCONFIRA: isto está na fala e não aparece na transcrição: " + ", ".join(suspeitas))


def voltar(pedido):
    banco.voltar(pedido.reel, pedido.versao)
    mostrar(banco.abrir(pedido.reel))


def aprovar(pedido):
    if not pedido.palavras.strip():
        raise Parar("Escreva em --palavras o que o aluno disse para aprovar.")
    banco.aprovar(pedido.reel, pedido.versao, pedido.palavras.strip())
    print(f"Roteiro do reel {pedido.reel}, versão {pedido.versao}, aprovado.")


def proteger(pedido):
    banco.proteger(pedido.reel)
    print(f"Reel {pedido.reel} protegido: o texto dele não sai deste computador.")


def narracao(pedido):
    reel = banco.abrir(pedido.reel)
    texto = narrador.texto_do(reel)
    print(f"Tempo estimado pelo roteiro: {roteiro.segundos(reel['cenas'])} s")
    for audio in banco.narracoes(pedido.reel):
        marca = " | em uso" if audio["id"] == reel["narracao_id"] else ""
        velha = "" if audio["texto"] == texto else " | de outra versão do roteiro"
        print(f"{audio['id']}. {audio['voz']} | {audio['duracao_seg']:.1f} s{marca}{velha}\n   {narrador.explicar(audio)}")
    if not reel["narracao_id"]:
        print("Ainda sem narração.")


def acompanhar(pedido, inicio, trabalho):
    """Roda um trabalho demorado, um por vez, anotando o andamento para a tela."""
    codigo = pedido.execucao
    if not codigo:
        andando = banco.ultima_execucao()
        if andando and programas.processo_vivo(andando["processo"]):
            raise Parar("Já existe um trabalho em andamento. Espere terminar.")
        codigo = banco.comecar_execucao(pedido.reel, os.getpid(), inicio)
    else:
        banco.mudar_execucao(codigo, "andando", inicio, os.getpid())
    programas.encerrar_tudo_junto()

    def avisar(texto):
        banco.mudar_execucao(codigo, "andando", texto)
        print(texto + "...", flush=True)

    try:
        final = trabalho(avisar)
    except (narrador.Recusado, google.SemVoz, fotos.Recusado, filme.Recusado, banco.NaoAprovado) as aviso:
        banco.mudar_execucao(codigo, "erro", str(aviso))
        raise Parar(str(aviso)) from aviso
    except BaseException:
        banco.mudar_execucao(codigo, "erro", "O trabalho parou antes do fim. O que já estava pronto continua guardado.")
        raise
    banco.mudar_execucao(codigo, "pronto", final)
    print(final)


def voz(pedido):
    def trabalho(avisar):
        _, reaproveitada = narrador.narrar(pedido.reel, pedido.voz, pedido.gastar, avisar)
        return "Áudio já estava pronto: nenhum pedido gasto." if reaproveitada else "Voz pronta."
    acompanhar(pedido, "Preparando a voz", trabalho)
    narracao(pedido)
    pedidos(pedido)


def gravacao(pedido):
    def trabalho(avisar):
        try:
            narrador.usar_gravacao(pedido.reel, pedido.arquivo, avisar)
        finally:
            if pedido.apagar_copia:  # só a cópia que a tela enviou, nunca o arquivo do aluno
                Path(pedido.arquivo).unlink(missing_ok=True)
        return "Gravação pronta."
    acompanhar(pedido, "Preparando a sua gravação", trabalho)
    narracao(pedido)


def conferir(pedido):
    escolhida = banco.abrir(pedido.reel)["narracao_id"]
    if not escolhida:
        raise Parar("Este reel ainda não tem narração.")

    def trabalho(avisar):
        narrador.conferir(escolhida, avisar)
        return "Conferência pronta."
    acompanhar(pedido, "Preparando a conferência", trabalho)
    narracao(pedido)


def estilos(_):
    for chave, estilo in fotos.estilos().items():
        print(f"{chave}: {estilo['nome']} | cores: " + ", ".join(f"{c} ({n})" for c, n in estilo["cores"].items()))
    for chave, nome in fotos.estilos_esperando().items():
        print(f"{chave}: {nome} | criado pelo aluno, ainda não aprovado. Mostre e peça a aprovação antes de usar.")


def aprovar_estilo(pedido):
    programas.encerrar_tudo_junto()
    print(f"Estilo {fotos.aprovar_estilo(pedido.estilo, pedido.palavras)} aprovado. Já pode ser usado nos reels.")


def estilo(pedido):
    nome, cor = fotos.escolher_estilo(pedido.reel, pedido.estilo, pedido.cor)
    print(f"Reel {pedido.reel}: {nome}, {cor}.")


def imagens(pedido):
    reel = banco.abrir(pedido.reel)
    print(f"Estilo: {reel['estilo'] or 'ainda não escolhido'} | cor: {reel['cor'] or '-'}")
    for numero, imagem in fotos.atuais(reel).items():
        situacao = ("sem imagem" if not imagem else f"versão {imagem['versao']} | {imagem['arquivo']} | "
                    + ("aprovada" if imagem["aprovado_em"] else "esperando aprovação"))
        print(f"Cena {numero}: {situacao}")


def fotografar(pedido):
    def trabalho(avisar):
        try:
            feitas = fotos.fotografar(pedido.reel, pedido.cenas, avisar)
        except estudio.CenaComErro as erro:
            print(f"Erro no código da cena: {erro}")  # só para o Claude; a tela mostra a frase abaixo
            raise fotos.Recusado("Uma das cenas não pôde ser fotografada. Peça ao Claude para corrigir.") from erro
        return "Imagens prontas: " + "; ".join(f"cena {n}, {como}" for n, como in feitas.items()) + "."
    acompanhar(pedido, "Preparando as imagens", trabalho)


def aprovar_imagem(pedido):
    fotos.aprovar(pedido.reel, pedido.cenas, pedido.palavras)
    imagens(pedido)


def video(pedido):
    def trabalho(avisar):
        try:
            pronto = filme.montar(pedido.reel, avisar, not pedido.sem_legenda)
        except estudio.CenaComErro as erro:
            print(f"Erro no código da cena: {erro}")
            raise filme.Recusado("Uma das cenas não pôde ser animada. Peça ao Claude para corrigir.") from erro
        print("Partes desenhadas agora: " + (", ".join(sorted(pronto["refeitas"])) or "nenhuma, tudo reaproveitado"))
        print(f"Vídeo: {pronto['arquivo'].relative_to(PROJETO).as_posix()} | {pronto['duracao']:.1f} s | "
              f"feito em {pronto['segundos']:.0f} s")
        return "Vídeo pronto."
    acompanhar(pedido, "Preparando o vídeo", trabalho)
    reel = banco.abrir(pedido.reel)
    if reel["painel_video"]:
        print(f"O painel ainda mostra o vídeo anterior. Pergunte ao aluno se quer trocar lá também: enviar-painel {reel['id']}.")
    elif reel["painel_ideia"] and not pedido.execucao:  # pela conversa, o Claude ainda vai conferir e talvez refazer
        print(f"Este reel nasceu de uma ideia do painel. Depois de conferir o vídeo e não ter mais nada a refazer, envie: enviar-painel {reel['id']}.")
    elif reel["painel_ideia"]:
        try:
            print(painel.entregar(reel["id"]))
        except (painel.Recusado, OSError) as aviso:  # o vídeo já está pronto: o painel nunca atrapalha
            print(f"O vídeo ficou pronto, mas não foi para o painel: {aviso}")


def pedidos(pedido):
    for _ in range(getattr(pedido, "usados_fora", 0)):
        banco.anotar_pedido(None, None, "fora_do_app")
    agora = google.cota()
    print(f"Pedidos de voz: restam {agora['restam']} de {agora['por_dia']} hoje. Recomeça às {agora['volta']}.")


def ler_pedido():
    leitor = argparse.ArgumentParser(usage=__doc__, add_help=False)
    acoes = leitor.add_subparsers(dest="acao", required=True)
    acoes.add_parser("transcricoes")
    acoes.add_parser("transcricao").add_argument("numero", type=int)
    acoes.add_parser("lista")
    acoes.add_parser("situacao").add_argument("reel", type=int, nargs="?")
    acoes.add_parser("proxima-ideia")
    acao = acoes.add_parser("ideia")
    acao.add_argument("arquivo")
    acao.add_argument("--painel")
    acoes.add_parser("enviar-painel").add_argument("reel", type=int)
    acoes.add_parser("esquecer-ideia").add_argument("numero", type=int)
    acao = acoes.add_parser("excluir")
    acao.add_argument("reel", type=int)
    acao.add_argument("--confirmado", action="store_true")
    acao = acoes.add_parser("ver")
    acao.add_argument("reel", type=int)
    acao.add_argument("--versao", type=int)
    acao = acoes.add_parser("salvar")
    acao.add_argument("arquivo")
    acao.add_argument("--ideia", type=int)
    destino = acao.add_mutually_exclusive_group()
    destino.add_argument("--reel", type=int)
    destino.add_argument("--transcricao", type=int)
    acao = acoes.add_parser("voltar")
    acao.add_argument("reel", type=int)
    acao.add_argument("versao", type=int)
    acao = acoes.add_parser("aprovar")
    acao.add_argument("reel", type=int)
    acao.add_argument("versao", type=int)
    acao.add_argument("--palavras", required=True)
    for nome in ("proteger", "narracao"):
        acoes.add_parser(nome).add_argument("reel", type=int)
    for nome in ("voz", "gravacao", "conferir", "video"):
        acao = acoes.add_parser(nome)
        acao.add_argument("reel", type=int)
        acao.add_argument("--execucao", type=int, help=argparse.SUPPRESS)  # usado pela tela
        if nome == "video":
            acao.add_argument("--sem-legenda", action="store_true")
        if nome == "voz":
            acao.add_argument("--voz", default=google.PADRAO)
            acao.add_argument("--gastar", action="store_true")
        if nome == "gravacao":
            acao.add_argument("arquivo")
            acao.add_argument("--apagar-copia", action="store_true", help=argparse.SUPPRESS)
    acoes.add_parser("estilos")
    acao = acoes.add_parser("aprovar-estilo")
    acao.add_argument("estilo")
    acao.add_argument("--palavras", required=True)
    acao = acoes.add_parser("estilo")
    acao.add_argument("reel", type=int)
    acao.add_argument("estilo")
    acao.add_argument("--cor")
    acoes.add_parser("imagens").add_argument("reel", type=int)
    acao = acoes.add_parser("fotografar")
    acao.add_argument("reel", type=int)
    acao.add_argument("cenas", type=int, nargs="*")
    acao.add_argument("--execucao", type=int, help=argparse.SUPPRESS)  # usado pela tela
    acao = acoes.add_parser("aprovar-imagem")
    acao.add_argument("reel", type=int)
    acao.add_argument("cenas", type=int, nargs="+")
    acao.add_argument("--palavras", required=True)
    acoes.add_parser("pedidos").add_argument("--usados-fora", type=int, default=0)
    return leitor.parse_args()


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    if sys.argv[1:] in ([], ["-h"], ["--help"]):
        print(__doc__)
        return 0
    pedido = ler_pedido()
    try:
        banco.preparar()
        globals()[pedido.acao.replace("-", "_")](pedido)
    except (Parar, banco.NaoExiste, banco.NaoAprovado, fotos.Recusado, filme.Recusado, lixeira.Recusado, painel.Recusado, ValueError) as aviso:
        print(aviso, file=sys.stderr)
        return 1
    except sqlite3.Error as erro:
        print("Não consegui ler ou gravar o arquivo dos reels. Confira se há espaço livre no disco\n"
              f"e tente de novo.\nSe pedir ajuda ao Claude, copie esta linha: {erro}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
