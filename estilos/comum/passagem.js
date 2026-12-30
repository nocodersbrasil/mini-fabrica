// Troca de cena para estilos que não têm a própria: a nova entra por cima, da direita para a esquerda.
import { LARGURA } from "/estilos/comum/base.js";

export function passar(x, antes, depois, avanco) {
  x.drawImage(antes, 0, 0);
  x.drawImage(depois, Math.round(Math.pow(1 - avanco, 3) * LARGURA), 0);
}
