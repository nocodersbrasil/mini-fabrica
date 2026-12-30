"""Segunda parte do instalar.bat: prepara tudo dentro da pasta do projeto.

Roda antes de as bibliotecas existirem, então usa só o que já vem no Python.
Pode rodar quantas vezes quiser: o que já está pronto é aproveitado.
"""

import os
import shutil
import subprocess
import sys
import winreg
from pathlib import Path

PROJETO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJETO / "back"))

import bloqueio  # noqa: E402
import chaves  # noqa: E402
import programas  # noqa: E402
import transcritor  # noqa: E402

VENV = PROJETO / ".venv"
PYTHON_VENV = VENV / "Scripts" / "python.exe"
ESPACO_MINIMO_GB = 2
CAMINHO_MAXIMO = 100  # o Windows aceita 259 letras e as bibliotecas usam até 150


class Parar(Exception):
    """Algo que o aluno precisa resolver antes de continuar."""


def rodar(comando, **opcoes):
    """Roda um programa. Se a proteção do Windows impedir, explica em vez de quebrar."""
    try:
        return subprocess.run(comando, **opcoes)
    except OSError as erro:
        arquivo = bloqueio.arquivo_bloqueado(erro, comando[0])
        if arquivo:
            raise Parar(bloqueio.explicar(arquivo)) from erro
        raise


def titulo(numero, texto):
    print(f"\n[{numero}/7] {texto}", flush=True)


def perguntar(pergunta):
    while True:
        try:
            resposta = input(f"      {pergunta} (S/N): ").strip().lower()
        except EOFError:
            return False
        if resposta in ("s", "sim"):
            return True
        if resposta in ("n", "nao", "não"):
            return False
        print("      Digite S para sim ou N para não.")


def instalar_com_winget(codigo):
    winget = shutil.which("winget")
    if not winget:
        raise Parar(
            "O instalador de programas do Windows (winget) não foi encontrado.\n"
            "Abra a Microsoft Store, atualize o 'Instalador de Aplicativo' e tente de novo."
        )
    rodar([
        winget, "install", "--id", codigo, "-e", "--source", "winget",
        "--accept-package-agreements", "--accept-source-agreements",
    ])


def visual_cpp_instalado():
    chave = r"SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64"
    try:
        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, chave) as aberta:
            return winreg.QueryValueEx(aberta, "Installed")[0] == 1
    except OSError:
        return False


def conferir_pasta():
    if len(str(PROJETO)) > CAMINHO_MAXIMO:
        raise Parar(
            "O caminho desta pasta é comprido demais para o Windows:\n"
            f"{PROJETO}\n"
            "Mova a pasta para um lugar mais curto, como C:\\mini-fabrica, e tente de novo."
        )
    livre = shutil.disk_usage(PROJETO).free / 1024**3
    if not PYTHON_VENV.exists() and livre < ESPACO_MINIMO_GB:
        raise Parar(
            f"Há só {livre:.1f} GB livres no disco e são necessários {ESPACO_MINIMO_GB} GB.\n"
            "Libere espaço e tente de novo."
        )


def preparar_visual_cpp():
    titulo(1, "Conferindo o Visual C++ Runtime")
    if visual_cpp_instalado():
        print("      Já está instalado.")
        return
    print("      É um pacote gratuito da Microsoft com peças que muitos programas usam.")
    print("      O Whisper, que marca o tempo de cada palavra, não abre sem ele.")
    print("      O Windows vai pedir sua autorização durante a instalação.")
    if not perguntar("Posso instalar o Visual C++ Runtime?"):
        raise Parar("Sem o Visual C++ Runtime a Mini fábrica não funciona.\n"
                    "Quando quiser instalar, abra o instalar.bat de novo.")
    instalar_com_winget("Microsoft.VCRedist.2015+.x64")
    if not visual_cpp_instalado():
        raise Parar("O Visual C++ Runtime não foi instalado.\n"
                    "Reinicie o computador e abra o instalar.bat de novo.")
    print("      Instalado.")


def ffmpeg_instalado():
    return bool(programas.encontrar_ffmpeg("ffmpeg") and programas.encontrar_ffmpeg("ffprobe"))


def preparar_ffmpeg():
    titulo(2, "Conferindo o FFmpeg")
    if ffmpeg_instalado():
        print("      Já está instalado.")
        return
    print("      É um programa gratuito que junta os desenhos e a voz num vídeo.")
    if not perguntar("Posso instalar o FFmpeg?"):
        raise Parar("Sem o FFmpeg a Mini fábrica não cria vídeos.\n"
                    "Quando quiser instalar, abra o instalar.bat de novo.")
    instalar_com_winget("Gyan.FFmpeg")
    if not ffmpeg_instalado():
        raise Parar("O FFmpeg não foi instalado.\n"
                    "Confira a internet e abra o instalar.bat de novo.")
    print("      Instalado.")


def ambiente_funciona():
    if not PYTHON_VENV.exists():
        return False
    teste = "import sys, pip; sys.exit(sys.version_info[:2] != (3, 12))"
    try:
        return rodar([str(PYTHON_VENV), "-c", teste], capture_output=True).returncode == 0
    except OSError:
        return False


def preparar_ambiente():
    titulo(3, "Preparando o espaço do projeto (pasta .venv)")
    if ambiente_funciona():
        print("      Já está pronto.")
        return
    comando = [sys.executable, "-m", "venv", "--clear", str(VENV)]
    if rodar(comando).returncode != 0 or not ambiente_funciona():
        raise Parar("Não consegui criar a pasta .venv.\n"
                    "Apague a pasta .venv,\n"
                    "que fica dentro da pasta do projeto, e abra o instalar.bat de novo.")
    print("      Pronto.")


def bibliotecas_prontas():
    """Compara o que está na .venv com as versões do requirements.txt."""
    linhas = (PROJETO / "requirements.txt").read_text(encoding="utf-8").splitlines()
    pedidas = [linha.strip() for linha in linhas if "==" in linha and not linha.startswith("#")]
    teste = (
        "import sys; from importlib.metadata import version\n"
        "for item in sys.argv[1:]:\n"
        "    nome, certa = item.split('==')\n"
        "    if version(nome) != certa: sys.exit(1)"
    )
    return rodar([str(PYTHON_VENV), "-c", teste, *pedidas], capture_output=True).returncode == 0


def instalar_bibliotecas():
    titulo(4, "Instalando as bibliotecas")
    if bibliotecas_prontas():
        print("      Já estão instaladas.")
        return
    print("      Na primeira vez demora alguns minutos. As linhas em inglês são normais.", flush=True)
    pedido = [str(PYTHON_VENV), "-m", "pip", "install", "--disable-pip-version-check",
              "--only-binary=:all:", "-r", str(PROJETO / "requirements.txt")]
    if rodar(pedido).returncode != 0:  # um tropeço da internet no meio é comum: tenta mais uma vez
        print("\n      A internet falhou no meio. Tentando mais uma vez...", flush=True)
        if rodar(pedido).returncode == 0:
            print("      Prontas.")
            return
        raise Parar("As bibliotecas não foram instaladas.\n"
                    "Confira a internet e abra o instalar.bat de novo: ele continua de onde parou.")
    print("      Prontas.")


def testar_video():
    titulo(5, "Testando o Edge e criando um vídeo de 1 segundo")
    codigo = rodar([str(PYTHON_VENV), "-X", "utf8", str(PROJETO / "ferramentas" / "verificar.py")]).returncode
    if codigo == 0:
        return
    if codigo == 6:  # verificar.py já explicou que foi a proteção do Windows
        raise Parar("A Mini fábrica não pode continuar por causa do bloqueio explicado acima.\n"
                    "Mande o print desta tela para o suporte do curso.")
    motivos = {
        3: "Uma biblioteca não abriu. Reinicie o computador e abra o instalar.bat de novo.\n"
           "Se continuar, apague a pasta .venv, que fica dentro da pasta do projeto, e tente outra vez.",
        4: "O Microsoft Edge não foi encontrado. É ele que desenha as cenas.\n"
           "Instale pelo site oficial, microsoft.com/edge, e abra o instalar.bat de novo.",
        5: "O Edge não aceitou desenhar a imagem de teste.\n"
           "Reinicie o computador e abra o instalar.bat de novo.\n"
           "Se este computador é da empresa, o controle do Edge pode ter sido desligado por ela.\n"
           "Nesse caso, use um computador pessoal.",
        7: "O vídeo de teste não foi criado. Confira se há espaço livre no disco\n"
           "e abra o instalar.bat de novo.",
    }
    raise Parar(motivos.get(codigo, "O teste parou antes do fim. "
                                    "Reinicie o computador e tente de novo."))


def procurar_transcritor():
    """Não trava a instalação: roteiro, voz e imagens funcionam sem o Transcritor."""
    titulo(6, "Procurando o Transcritor, do projeto 1")
    pasta = transcritor.encontrar()
    while not pasta:
        print("      Não encontrei. Ele marca o tempo de cada palavra para a animação e a legenda.")
        print("      Cole o caminho da pasta dele, ou só aperte Enter para deixar para depois.")
        try:
            resposta = input("      Pasta do Transcritor: ").strip().strip('"').strip()
        except EOFError:
            resposta = ""
        if not resposta:
            print("      Tudo bem. Quando instalar o Transcritor, abra o instalar.bat de novo.")
            return
        if transcritor.eh_transcritor(Path(resposta)):
            pasta = Path(resposta).resolve()
            transcritor.anotar(pasta)
    print("      Encontrado.")
    if not transcritor.tem_qualidade_melhor(pasta):
        print("      Falta a qualidade Melhor. Abra o Transcritor e transcreva um áudio curto nela:")
        print("      ele baixa o que falta. Até lá, a animação e a legenda ficam em espera.")


def preparar_chave():
    titulo(7, "Conferindo o arquivo da chave do Google")
    if not chaves.ARQUIVO.exists():
        shutil.copyfile(PROJETO / "chaves.exemplo.env", chaves.ARQUIVO)
    if chaves.ler_chave():
        print("      O arquivo já tem uma chave. Para testar, abra o testar-chave.bat.")
        return
    print("      Falta colar a sua chave. Ela é gratuita e serve para criar a voz.")
    print("      1. Crie a chave em https://aistudio.google.com/apikey")
    print("      2. Cole no arquivo chaves.env, depois do sinal de igual, e salve.")
    print("      3. Abra o testar-chave.bat.")
    print("      Se o Google pedir cartão, pare e avise o suporte do curso.")
    print("      Nunca mande a chave para ninguém, nem no chat do Claude.")
    if perguntar("Posso abrir o arquivo chaves.env no Bloco de Notas?"):
        subprocess.Popen(["notepad.exe", str(chaves.ARQUIVO)])


def main():
    os.chdir(PROJETO)
    try:
        conferir_pasta()
        preparar_visual_cpp()
        preparar_ffmpeg()
        preparar_ambiente()
        instalar_bibliotecas()
        testar_video()
        procurar_transcritor()
        preparar_chave()
    except Parar as aviso:
        print("\n" + "=" * 60)
        print("A INSTALAÇÃO PAROU\n")
        print(aviso)
        print("=" * 60)
        return 1
    except KeyboardInterrupt:
        print("\nInstalação interrompida. Abra o instalar.bat de novo para continuar.")
        return 1
    except Exception as erro:
        print("\n" + "=" * 60)
        print("A INSTALAÇÃO PAROU\n")
        print("Aconteceu algo que o instalador não esperava.\n"
              "Confira se há espaço livre no disco e abra o instalar.bat de novo.\n"
              "Se continuar, tire um print desta tela e mande para o suporte do curso.\n")
        print(f"Se pedir ajuda ao Claude, copie esta linha: {type(erro).__name__}: {erro}")
        print("=" * 60)
        return 1

    print("\n" + "=" * 60)
    print("INSTALAÇÃO PRONTA")
    print("Para ver os seus reels, abra o abrir.bat.")
    print("=" * 60)
    return 0


if __name__ == "__main__":
    sys.exit(main())
