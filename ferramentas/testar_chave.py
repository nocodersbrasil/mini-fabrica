"""Testa a chave do Google, com três respostas possíveis. Não mostra a chave nem gasta pedido de voz."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "back"))

import chaves  # noqa: E402

RESPOSTAS = {
    True: ("Funciona", 0),
    False: ("Não funciona", 1),
    None: ("Não consegui testar: confira a internet", 2),
}

texto, codigo = RESPOSTAS[chaves.testar_chave()]
print(texto)
sys.exit(codigo)
