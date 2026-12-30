"""Peça: BACK. Abre um Edge separado e invisível, que desenha as cenas.

Usa sempre um perfil temporário, nunca o do usuário nem os logins dele. O controle só
aceita conexão deste computador, numa porta sorteada, e nada dentro dele acessa a internet.
"""

import json
import os
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

import websocket

import programas

PREFIXO = "mini-fabrica-edge-"


class SemEdge(Exception):
    """O Edge não está instalado neste computador."""


class EdgeNaoRespondeu(Exception):
    """O Edge existe, mas não aceitou ser controlado."""


def _apagar(pasta):
    for _ in range(50):  # o Edge demora um pouco para soltar os arquivos
        shutil.rmtree(pasta, ignore_errors=True)
        if not pasta.exists():
            return
        time.sleep(0.1)


def limpar_sobras():
    """Apaga perfis deixados por uma execução que foi interrompida à força."""
    for pasta in Path(tempfile.gettempdir()).glob(PREFIXO + "*"):
        dono = pasta.name.removeprefix(PREFIXO).split("-")[0]
        if dono.isdigit() and not programas.processo_vivo(int(dono)):
            shutil.rmtree(pasta, ignore_errors=True)


class Edge:
    def __enter__(self):
        programa = programas.encontrar_edge()
        if not programa:
            raise SemEdge()
        limpar_sobras()
        self.conexao = self.sessao = self.processo = None
        self.numero = 0
        self.perfil = Path(tempfile.mkdtemp(prefix=f"{PREFIXO}{os.getpid()}-"))
        try:
            self.processo = subprocess.Popen([
                programa, "--headless=new", "--disable-gpu", f"--user-data-dir={self.perfil}",
                "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1",
                "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1",
                "--no-first-run", "--no-default-browser-check", "--disable-sync",
                "--disable-extensions", "--disable-background-networking",
                "--disable-component-update", "--force-color-profile=srgb", "about:blank",
            ], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            self._conectar()
        except BaseException:
            self.__exit__()
            raise
        return self

    def _conectar(self):
        aviso = self.perfil / "DevToolsActivePort"  # o Edge escreve aqui a porta sorteada
        limite = time.monotonic() + 30
        partes = []
        while len(partes) != 2:
            if time.monotonic() > limite:
                raise EdgeNaoRespondeu()
            time.sleep(0.05)
            try:
                partes = aviso.read_text(encoding="utf-8").split()
            except OSError:
                pass
        # Conferir letra por letra as imagens recebidas deixava a gravação 5 vezes mais lenta.
        self.conexao = websocket.create_connection(
            f"ws://127.0.0.1:{partes[0]}{partes[1]}", timeout=120,
            suppress_origin=True, skip_utf8_validation=True)
        alvo = self.pedir("Target.createTarget", url="about:blank")["targetId"]
        self.sessao = self.pedir("Target.attachToTarget", targetId=alvo, flatten=True)["sessionId"]

    def pedir(self, metodo, **dados):
        self.numero += 1
        mensagem = {"id": self.numero, "method": metodo, "params": dados}
        if self.sessao:
            mensagem["sessionId"] = self.sessao
        self.conexao.send(json.dumps(mensagem))
        while True:
            resposta = json.loads(self.conexao.recv())
            if resposta.get("id") == self.numero:
                if "error" in resposta:
                    raise RuntimeError(resposta["error"].get("message"))
                return resposta["result"]

    def rodar(self, codigo):
        """Roda um trecho de JavaScript na página e devolve o resultado."""
        resposta = self.pedir("Runtime.evaluate", expression=codigo,
                              awaitPromise=True, returnByValue=True)
        if "exceptionDetails" in resposta:
            detalhe = resposta["exceptionDetails"]
            raise RuntimeError(detalhe.get("exception", {}).get("description") or detalhe.get("text"))
        return resposta["result"].get("value")

    def __exit__(self, *_):
        if self.conexao:
            try:
                self.sessao = None
                self.pedir("Browser.close")
            except (OSError, RuntimeError, websocket.WebSocketException):
                pass
            self.conexao.close()
        if self.processo:
            try:
                self.processo.wait(10 if self.conexao else 0)
            except subprocess.TimeoutExpired:
                subprocess.run(["taskkill", "/PID", str(self.processo.pid), "/T", "/F"],
                               capture_output=True)
        _apagar(self.perfil)
