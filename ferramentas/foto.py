"""Fotografa desenhos soltos, para montar e revisar estilos.

Uso: .venv\\Scripts\\python.exe ferramentas\\foto.py SAIDA.png CENA.js[:cor[:tempo]] [CENA.js:cor ...]
     O tempo é em segundos ou, em cena de reel, uma palavra da fala: cena-4.js::fatia ou cena-4.js::fatia+0.3
     --celular   reduz cada imagem para 270 px de largura e põe lado a lado
     --referencias PASTA   reduz as imagens e os vídeos da pasta e junta em folhas de até 6
     --video     no lugar das cenas, recebe um vídeo e mostra 6 quadros por segundo, em ordem
     --recorte X,Y,L,A   mostra só um pedaço da primeira imagem, em tamanho real
"""

import re
import subprocess
import sys
import tempfile
from pathlib import Path

PROJETO = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(PROJETO / "back"), str(PROJETO)]

import estudio  # noqa: E402
import ouvir  # noqa: E402
import programas  # noqa: E402
import tempos  # noqa: E402
from banco import banco  # noqa: E402


def fala_da(arquivo):
    """Uma cena de reel se prende às palavras. A foto usa o tempo estimado delas."""
    achado = re.search(r"reels/(\d+)/cenas/cena-(\d+)$", arquivo.replace("\\", "/"))
    if not achado:
        return {}
    cenas = banco.abrir(int(achado[1]))["cenas"]
    return next((tempos.estimar(c["fala"]) for c in cenas if c["numero"] == int(achado[2])), {})


def instante(tempo, fala):
    """'2.5', 'fatia' ou 'fatia+0.3' viram segundos. Sem tempo, vale o que a cena escolheu para a foto."""
    achado = re.fullmatch(r"(.*?)([+-]\d+(?:\.\d+)?)?", tempo)
    palavra, soma = ouvir.simples(achado[1]), float(achado[2] or 0)
    if not tempo or re.fullmatch(r"\d+(\.\d+)?", tempo):
        return float(tempo) if tempo else None
    for dita in fala.get("palavras", []):
        if ouvir.simples(dita["palavra"]) == palavra:
            return dita["inicio"] + soma
    raise estudio.CenaComErro(f"A fala desta cena não tem “{achado[1]}”.")


def folhas_de_referencia(saida, pasta):
    """Junta as referências em folhas pequenas: o Claude olha o jeito de desenhar gastando pouco."""
    ffmpeg, lado = [programas.encontrar_ffmpeg(), "-v", "error", "-y"], 640
    imagens = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".avif"}
    videos = {".mp4", ".mov", ".webm", ".mkv", ".avi"}
    cabe = f"scale={lado}:{lado}:force_original_aspect_ratio=decrease,pad={lado}:{lado}:(ow-iw)/2:(oh-ih)/2:white,format=rgb24"
    with tempfile.TemporaryDirectory() as rascunho:
        total = 0
        for arquivo in sorted(Path(pasta).iterdir()):
            tipo = arquivo.suffix.lower()
            if tipo not in imagens | videos:
                continue
            quantos, filtro = (4, "thumbnail=60," + cabe) if tipo in videos else (1, cabe)
            feito = subprocess.run([*ffmpeg, "-i", str(arquivo), "-vf", filtro, "-frames:v", str(quantos), "-fps_mode", "passthrough",
                                    "-start_number", str(total), f"{rascunho}/%03d.png"], capture_output=True)
            if feito.returncode:
                print(f"Não consegui abrir {arquivo.name}. Tente salvar de novo em JPG ou PNG.")
            total = len(list(Path(rascunho).glob("*.png")))
        if not total:
            print("Não há imagens nem vídeos nessa pasta.")
            return 1
        subprocess.run([*ffmpeg, "-i", f"{rascunho}/%03d.png", "-vf", "tile=3x2:padding=8:color=white", "-fps_mode", "passthrough",
                        str(Path(saida).with_suffix("")) + "-%d.png"], check=True)
    print(f"{total} referências em {(total + 5) // 6} folhas.")
    return 0


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    pedidos = sys.argv[1:]
    if "--referencias" in pedidos:
        pedidos.remove("--referencias")
        return folhas_de_referencia(*pedidos)
    if "--video" in pedidos:
        pedidos.remove("--video")
        saida, video = pedidos
        subprocess.run([programas.encontrar_ffmpeg(), "-v", "error", "-y", "-i", video, "-vf",
                        "fps=6,scale=150:-1:flags=area,tile=14x7", str(Path(saida).with_suffix("")) + "-%d.png"], check=True)
        return 0
    celular = "--celular" in pedidos
    recorte = None
    if "--recorte" in pedidos:
        lugar = pedidos.index("--recorte")
        px, py, largura, altura = pedidos[lugar + 1].split(",")
        recorte = f"crop={largura}:{altura}:{px}:{py}"
        del pedidos[lugar:lugar + 2]
    saida, *cenas = [pedido for pedido in pedidos if pedido != "--celular"]
    programas.encerrar_tudo_junto()
    imagens = []
    with estudio.Estudio() as aberto:
        for cena in cenas:
            arquivo, _, resto = cena.partition(".js")
            codigo = (PROJETO / (arquivo + ".js")).resolve()
            if not any(codigo.is_relative_to(PROJETO / pasta) for pasta in ("estilos", "meus", "reels")):
                print(f"{cena}: a foto só abre desenhos de estilos, meus ou reels. Ponha o teste na pasta do estilo.")
                return 1
            if not codigo.is_file():
                print(f"{cena}: esse arquivo não existe.")
                return 1
            _, cor, tempo, *_ = (resto + "::").split(":")
            try:
                fala = fala_da(arquivo)
                imagens.append(aberto.fotografar(codigo, cor or None, instante(tempo, fala), **fala))
            except estudio.CenaComErro as erro:
                print(f"{cena}: {erro}")
                return 1
    if len(imagens) == 1 and not celular and not recorte:
        Path(saida).write_bytes(imagens[0])
        return 0
    pastas = []
    for numero, imagem in enumerate(imagens):
        pastas.append(Path(f"{saida}.{numero}.png"))
        pastas[-1].write_bytes(imagem)
    entradas = [parte for pasta in pastas for parte in ("-i", str(pasta))]
    cada = recorte or ("scale=270:-1:flags=area" if celular else "scale=540:-1:flags=area")
    filtro = ";".join(f"[{n}]{cada}[v{n}]" for n in range(len(pastas)))
    if len(pastas) > 1:
        filtro += ";" + "".join(f"[v{n}]" for n in range(len(pastas))) + f"hstack={len(pastas)}[v]"
    else:
        filtro = filtro.replace("[v0]", "[v]")
    subprocess.run([programas.encontrar_ffmpeg(), "-v", "error", "-y", *entradas,
                    "-filter_complex", filtro, "-map", "[v]", saida], check=True)
    for pasta in pastas:
        pasta.unlink()
    return 0


if __name__ == "__main__":
    sys.exit(main())
