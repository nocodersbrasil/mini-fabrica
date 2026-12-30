"""Peça: BACK. Fotografa e grava as cenas: abre o código de cada uma no Edge separado."""

import base64
import functools
import json
import queue
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import edge

PROJETO = Path(__file__).resolve().parent.parent
LARGURA, ALTURA = 1080, 1920


def endereco(arquivo):
    """Como a página do estúdio enxerga um arquivo do projeto."""
    return "/" + Path(arquivo).resolve().relative_to(PROJETO).as_posix()


class CenaComErro(Exception):
    """O código da cena não rodou. A mensagem é para o Claude corrigir."""


class _Paginas(SimpleHTTPRequestHandler):
    """Entrega só estilos, desenhos do aluno e reels. A página não acessa mais nada."""

    # Mantém a conexão aberta. Com uma conexão nova por pedido, uma em cada centenas era cortada e a cena falhava.
    protocol_version = "HTTP/1.1"
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def translate_path(self, caminho):
        achado = Path(super().translate_path(caminho)).resolve()
        permitido = any(achado.is_relative_to(PROJETO / pasta) for pasta in ("estilos", "meus", "reels"))
        return str(achado if permitido and achado.is_file() else PROJETO / "nao-existe")

    def do_POST(self):
        """Recebe um quadro desenhado. Só aceita a própria página do estúdio."""
        tamanho = int(self.headers.get("Content-Length") or 0)
        if (self.path != "/quadro" or self.headers.get("Sec-Fetch-Site") != "same-origin"
                or not 0 < tamanho <= LARGURA * ALTURA * 4):
            self.send_error(403)
            return
        self.server.quadros.put(self.rfile.read(tamanho))
        self.send_response(200)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def end_headers(self):
        self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' data: blob:")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *_):
        pass


class _Site(ThreadingHTTPServer):
    request_queue_size = 64
    block_on_close = False  # ao fechar, não espera conexões que o Edge deixou abertas


class Estudio:
    """Use com 'with'. Fecha o Edge e o endereço local no fim."""

    def __enter__(self):
        pagina = functools.partial(_Paginas, directory=str(PROJETO))
        self.site = _Site(("127.0.0.1", 0), pagina)
        self.site.quadros = queue.Queue()
        threading.Thread(target=self.site.serve_forever, daemon=True).start()
        try:
            self.edge = edge.Edge().__enter__()
        except BaseException:
            self.site.shutdown()
            raise
        self.endereco = f"http://127.0.0.1:{self.site.server_address[1]}"
        return self

    def _pagina_nova(self):
        # Página nova a cada cena: uma nunca interfere na outra.
        self.edge.pedir("Page.navigate", url=self.endereco + "/estilos/comum/estudio.html")
        limite = time.monotonic() + 20
        while not self.edge.rodar("window.pronto === true && !!window.fotografar"):
            if time.monotonic() > limite:
                raise CenaComErro("A página de desenho não abriu.")
            time.sleep(0.03)

    def _rodar(self, funcao, *valores):
        try:
            return self.edge.rodar(f"{funcao}({', '.join(json.dumps(valor) for valor in valores)})")
        except RuntimeError as erro:
            raise CenaComErro(str(erro)) from erro

    def fotografar(self, codigo, cor, tempo=None, palavras=(), dura=0):
        """Devolve a imagem PNG de uma cena. 'codigo' é um arquivo .js dentro do projeto."""
        self._pagina_nova()
        cena = {"codigo": endereco(codigo), "cor": cor, "palavras": list(palavras), "dura": dura}
        return base64.b64decode(self._rodar("fotografar", cena, tempo))

    def gravar(self, parte, instantes):
        """Entrega, um a um, os quadros de uma parte do vídeo ou da legenda, em RGBA."""
        self._pagina_nova()
        self._rodar("preparar", parte)
        for instante in instantes:
            self._rodar("quadro", *instante)
            yield self.site.quadros.get(timeout=30)

    def __exit__(self, *_):
        self.edge.__exit__()
        self.site.shutdown()
        self.site.server_close()
