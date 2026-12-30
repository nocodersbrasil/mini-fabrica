"""Prova que as peças funcionam neste computador. Roda com o Python da .venv."""

import base64
import subprocess
import sys
import tempfile
from pathlib import Path

PROJETO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJETO / "back"))

import bloqueio  # noqa: E402
import programas  # noqa: E402

ERRO_BIBLIOTECA = 3
ERRO_SEM_EDGE = 4
ERRO_EDGE = 5
ERRO_BLOQUEIO = 6
ERRO_VIDEO = 7

# Um desenho simples no tamanho do reel, devolvido como imagem PNG.
DESENHO = """
(() => {
  const tela = Object.assign(document.createElement("canvas"), {width: 1080, height: 1920});
  const x = tela.getContext("2d");
  x.fillStyle = "#f2c14e"; x.fillRect(0, 0, 1080, 1920);
  x.fillStyle = "#1f4e79"; x.beginPath(); x.arc(540, 960, 300, 0, 7); x.fill();
  return tela.toDataURL("image/png").split(",")[1];
})()
"""


def informar(erro, codigo):
    """Mostra o erro. Se foi a proteção do Windows, explica e troca o código."""
    print(f"      Se pedir ajuda ao Claude, copie esta linha: {type(erro).__name__}: {erro}")
    arquivo = bloqueio.arquivo_bloqueado(erro)
    if arquivo:
        print("\n" + bloqueio.explicar(arquivo), flush=True)
        return ERRO_BLOQUEIO
    return codigo


def gravar_e_conferir(imagem):
    """Transforma o desenho num vídeo de 1 segundo e confere o tamanho dele."""
    with tempfile.TemporaryDirectory(prefix="mini-fabrica-teste-") as pasta:
        video = Path(pasta) / "vídeo de verificação.mp4"
        subprocess.run([
            programas.encontrar_ffmpeg("ffmpeg"), "-v", "error", "-loop", "1", "-f", "image2pipe",
            "-c:v", "png", "-i", "-", "-t", "1", "-r", "24", "-c:v", "libx264",
            "-pix_fmt", "yuv420p", str(video),
        ], input=imagem, check=True, capture_output=True, timeout=60)
        medidas = subprocess.run([
            programas.encontrar_ffmpeg("ffprobe"), "-v", "error", "-select_streams", "v",
            "-show_entries", "stream=width,height", "-of", "csv=p=0", str(video),
        ], check=True, capture_output=True, text=True, timeout=60).stdout.strip()
    if medidas != "1080,1920":
        raise RuntimeError(f"o vídeo saiu com {medidas}")


def main():
    try:
        import ctranslate2, faster_whisper, flask, numpy, onnxruntime, waitress  # noqa: E401,F401
        import edge
    except (ImportError, OSError) as erro:
        return informar(erro, ERRO_BIBLIOTECA)

    programas.encerrar_tudo_junto()
    try:
        with edge.Edge() as navegador:
            imagem = base64.b64decode(navegador.rodar(DESENHO))
    except edge.SemEdge:
        return ERRO_SEM_EDGE
    except Exception as erro:
        return informar(erro, ERRO_EDGE)

    try:
        gravar_e_conferir(imagem)
    except Exception as erro:
        return informar(erro, ERRO_VIDEO)

    print("      Desenho e vídeo de teste criados com sucesso.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
