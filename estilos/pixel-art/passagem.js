// Troca de cena em PIXEL ART: a cena nova aparece em blocos, na mesma grade do desenho, da esquerda para a direita.
import { LARGURA, ALTURA, sorteio } from "/estilos/comum/base.js";
const BLOCO = 120;

export function passar(x, antes, depois, avanco, numero) {
  x.drawImage(antes, 0, 0);
  const r = sorteio(numero * 97);
  for (let b = 0; b < ALTURA; b += BLOCO) for (let a = 0; a < LARGURA; a += BLOCO)
    if ((a / LARGURA) * 0.6 + r() * 0.32 < avanco) x.drawImage(depois, a, b, BLOCO, BLOCO, a, b, BLOCO, BLOCO);
}
