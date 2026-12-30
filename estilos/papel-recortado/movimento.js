// Movimento do estilo PAPEL RECORTADO: papel mexido à mão, foto por foto.
// 12 desenhos por segundo. As peças andam em puxões, passam um pouco do ponto e voltam.
import { sorteio } from "/estilos/comum/base.js";

export const DESENHOS_POR_SEGUNDO = 12;
export const passo = (t) => Math.floor(t * DESENHOS_POR_SEGUNDO + 1e-6);

const limita = (p) => Math.min(1, Math.max(0, p));
export const parte = (t, de, ate) => limita((t - de) / (ate - de));
export const solta = (p) => 1 - Math.pow(1 - p, 3);
export const passa = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2));  // passa do ponto e volta

// Um caminho comprido feito em n empurrões, com uma paradinha entre eles.
export function puxoes(p, n) {
  if (p >= 1) return 1;
  const k = Math.floor(p * n), f = p * n - k;
  return (k + solta(Math.min(1, f / 0.68))) / n;
}

// Poses marcadas: [[tempo, valor], ...]. Cada pose é alcançada num gesto curto e depois fica parada.
export function poses(t, lista, gesto = 0.34) {
  let v = lista[0][1];
  for (const [quando, valor] of lista.slice(1)) {
    if (t < quando) break;
    v = v + (valor - v) * passa(parte(t, quando, quando + gesto));
  }
  return v;
}
export const troca = (t, lista) => lista.reduce((v, [quando, valor]) => (t >= quando ? valor : v), lista[0][1]);

// Soma de tudo que foi andado até agora. 'velocidade(segundo, desenho)' diz quanto anda em cada desenho.
// Zero é uma parada; valores diferentes seguidos são os puxões da mão.
export function percurso(t, velocidade) {
  let total = 0;
  for (let k = 0; k < passo(t); k++) total += velocidade(k / DESENHOS_POR_SEGUNDO, k);
  return total;
}

// A mão nunca devolve a peça ao mesmo lugar. Peça tocada muda a cada desenho; peça parada, só de vez em quando.
export function mao(t, id, mexendo = false, forca = 1) {
  const q = mexendo ? passo(t) : Math.floor((passo(t) + id * 3) / 7);
  const r = sorteio(id * 7919 + q * 104729 + 13);
  r();
  return { dx: (r() - 0.5) * 4.4 * forca, dy: (r() - 0.5) * 3.6 * forca, rot: (r() - 0.5) * 0.014 * forca };
}
