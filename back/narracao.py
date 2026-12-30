"""Peça: BACK. Cria, guarda, confere e troca a narração de um reel."""

import hashlib
import io
import subprocess
import wave
from pathlib import Path

import ouvir
import programas
import voz
from banco import banco

PROJETO = Path(__file__).resolve().parent.parent
MAIOR_REEL = 40  # segundos
MAIOR_GRAVACAO = 180
GRAVACAO = "Minha gravação"
PRIVACIDADE = ("Na conta gratuita, o Google pode usar o texto enviado, e pessoas podem ler. "
               "Não envie nome, telefone nem outro dado de cliente.")


class Recusado(Exception):
    """Algo impede a narração. A mensagem já é a que o aluno lê."""


class PrecisaConfirmar(Recusado):
    """Vai gastar um pedido do dia e o aluno ainda não disse que pode."""


def texto_do(reel):
    return "\n".join(cena["fala"] for cena in reel["cenas"])


def _pronta(reel_id, texto, qual_voz):
    """O áudio já guardado desse mesmo texto nessa mesma voz, se o arquivo ainda existir."""
    achadas = [n for n in banco.narracoes(reel_id) if n["texto"] == texto and n["voz"] == qual_voz
               and n["origem"] == "google" and (PROJETO / n["arquivo"]).is_file()]
    return achadas[-1] if achadas else None


def pode_trocar_sem_gastar(reel, qual_voz):
    return _pronta(reel["id"], texto_do(reel), qual_voz)


def _guardar(reel_id, origem, qual_voz, texto, som):
    """Salva o WAV e anota no banco. O nome vem do conteúdo: nunca escreve por cima de outro áudio."""
    try:
        with wave.open(io.BytesIO(som)) as audio:
            # Conta o som que veio de verdade: num áudio cortado, o cabeçalho promete mais.
            veio = len(audio.readframes(audio.getnframes())) // (audio.getsampwidth() * audio.getnchannels())
            duracao = veio / audio.getframerate() if veio >= audio.getnframes() * 0.98 else 0
    except (wave.Error, EOFError, ZeroDivisionError):
        duracao = 0
    if duracao < 1:
        raise Recusado("O áudio veio vazio ou incompleto.")
    pasta = PROJETO / "reels" / str(reel_id) / "voz"
    pasta.mkdir(parents=True, exist_ok=True)
    nome = "gravacao" if origem == "gravacao" else qual_voz
    arquivo = pasta / f"{nome}-{hashlib.sha256(som).hexdigest()[:8]}.wav"
    arquivo.write_bytes(som)
    return banco.guardar_narracao(reel_id, origem, qual_voz, texto,
                                  arquivo.relative_to(PROJETO).as_posix(), round(duracao, 2))


def conferir(codigo, avisar=print):
    """Ouve o áudio e compara com o roteiro. Sem o Transcritor, o áudio continua valendo."""
    guardada = banco.abrir_narracao(codigo)
    if not ouvir.pode_ouvir():
        banco.guardar_conferencia(codigo, {"nivel": "sem_transcritor"}, [])
        return
    avisar("Conferindo se a fala segue o roteiro")
    palavras = ouvir.ouvir(PROJETO / guardada["arquivo"])
    banco.guardar_conferencia(
        codigo, ouvir.comparar(guardada["texto"], [p["palavra"] for p in palavras]), palavras)


def narrar(reel_id, qual_voz=voz.PADRAO, gastar=False, avisar=print):
    """Usa o áudio guardado ou faz um pedido ao Google. Devolve (código, se foi reaproveitado)."""
    if qual_voz not in voz.VOZES:
        raise Recusado("Escolha uma destas vozes: " + ", ".join(voz.VOZES) + ".")
    reel = banco.roteiro_aprovado(reel_id)
    texto = texto_do(reel)
    pronta = _pronta(reel_id, texto, qual_voz)
    if pronta:
        banco.escolher_narracao(reel_id, pronta["id"])
        return pronta["id"], True
    if reel["privado"]:
        raise Recusado("Este reel está protegido: o texto dele não pode ser enviado ao Google.\n"
                       "Use uma gravação da sua voz.")
    if not gastar:
        resta = voz.cota()
        raise PrecisaConfirmar(f"Criar esta voz gasta 1 pedido. Restam {resta['restam']} de {resta['por_dia']} hoje.\n"
                               + PRIVACIDADE)
    avisar("Criando a voz")
    codigo = _guardar(reel_id, "google", qual_voz, texto, voz.gerar(texto, qual_voz, reel_id))
    conferir(codigo, avisar)
    return codigo, False


def usar_gravacao(reel_id, original, avisar=print):
    """Aceita áudio ou vídeo do aluno. O arquivo dele não é alterado: o app guarda uma cópia do som."""
    reel = banco.roteiro_aprovado(reel_id)
    original = Path(original)
    if not original.is_file():
        raise Recusado("Não encontrei esse arquivo.")
    avisar("Preparando a sua gravação")
    comando = [programas.encontrar_ffmpeg(), "-v", "error", "-i", str(original), "-vn", "-ac", "1", "-ar", "24000",
               "-t", str(MAIOR_GRAVACAO + 1), "-c:a", "pcm_s16le", "-f", "wav", "-"]
    saida = subprocess.run(comando, stdin=subprocess.DEVNULL, capture_output=True)
    if saida.returncode or len(saida.stdout) < 48000:
        raise Recusado("Não consegui ouvir esse arquivo. Envie um áudio ou vídeo com a sua voz,\n"
                       "como MP3, M4A, WAV, OGG ou MP4.")
    som = _com_tamanho(saida.stdout)
    if len(som) / 48000 > MAIOR_GRAVACAO:
        raise Recusado("A gravação passa de 3 minutos. Grave só a narração deste reel.")
    codigo = _guardar(reel_id, "gravacao", GRAVACAO, texto_do(reel), som)
    conferir(codigo, avisar)
    return codigo


def _com_tamanho(som):
    """O FFmpeg não sabe o tamanho final ao escrever direto na saída. Aqui o cabeçalho é refeito."""
    inicio = som.index(b"data") + 8
    novo = io.BytesIO()
    with wave.open(novo, "wb") as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(24000)
        audio.writeframes(som[inicio:])
    return novo.getvalue()


def explicar(guardada):
    """A conferência em português, para a conversa e para a tela."""
    avisos = []
    conferencia = guardada["conferencia"] or {"nivel": "faltando"}
    nivel, propria = conferencia["nivel"], guardada["origem"] == "gravacao"
    if nivel == "igual":
        avisos.append("A fala segue o roteiro inteiro.")
    elif nivel == "sem_transcritor":
        avisos.append("Não deu para conferir a fala, porque falta o Transcritor com a qualidade Melhor. "
                      "Ouça o áudio inteiro.")
    elif nivel == "faltando":
        avisos.append("A fala ainda não foi conferida. Ouça o áudio inteiro.")
    elif nivel == "diferente":
        avisos.append("Atenção: a fala é diferente do roteiro. "
                      + ("Se usar esta gravação, a legenda vai seguir o que você falou, e as imagens podem não combinar."
                         if propria else "Ouça antes de usar. Outra tentativa gasta mais 1 pedido."))
    else:
        partes = [f"faltou “{t}”" for t in conferencia["faltou"]]
        partes += [f"em vez de “{a}”, ouvi “{b}”" for a, b in conferencia["trocou"]]
        partes += [f"a mais: “{t}”" for t in conferencia["sobrou"]]
        avisos.append("Pequenas diferenças: " + "; ".join(partes[:6]) + ". Ouça para confirmar.")
    if guardada["duracao_seg"] > MAIOR_REEL:
        avisos.append(f"Passou de {MAIOR_REEL} segundos. Encurte o roteiro ou fale mais rápido.")
    return " ".join(avisos)
