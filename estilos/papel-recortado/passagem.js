// Troca de cena em PAPEL RECORTADO: uma folha que desliza por cima ou a cena antiga que se dobra e sai.
// A cena nova está sempre inteira por baixo ou por cima: nunca aparece tela vazia.
import { LARGURA as W, ALTURA as H } from "/estilos/comum/base.js";

const PUXOES = [0.2, 0.5, 0.7, 0.9, 0.97, 1];   // quanto já andou em cada desenho: a mão empurra, segura e ajeita
const quanto = (avanco) => PUXOES[Math.min(PUXOES.length - 1, Math.floor(avanco * PUXOES.length))];

function desliza(x, antes, depois, p) {
  x.drawImage(antes, 0, 0);
  const falta = (1 - p) * (W + 60);
  x.save();
  x.translate(falta, 0);
  x.rotate((1 - p) * 0.05);
  x.shadowColor = "rgba(6,10,34,.55)"; x.shadowBlur = 46; x.shadowOffsetX = -16; x.shadowOffsetY = 8;
  x.drawImage(depois, 0, 0);
  x.restore();
}

// Dobra a folha antiga em duas partes, como uma sanfona presa na borda esquerda.
function dobra(x, antes, depois, p) {
  x.drawImage(depois, 0, 0);
  if (p >= 1) return;
  const giro = p * Math.PI * 0.5, largura = (W / 2) * Math.cos(giro), fundo = Math.sin(giro), TIRAS = 45;
  x.save();
  x.shadowColor = "rgba(6,10,34,.5)"; x.shadowBlur = 50; x.shadowOffsetX = 22;
  x.fillStyle = "#d9cbb5"; x.fillRect(-60, 0, largura * 2 + 58, H);
  x.restore();
  for (let lado = 0; lado < 2; lado++) for (let i = 0; i < TIRAS; i++) {
    const f = i / TIRAS, perto = lado ? 1 - f : f, alto = H * (1 + 0.16 * fundo * perto);   // o vinco vem na direção de quem olha
    const de = lado * (W / 2) + f * (W / 2), px = lado * largura + f * largura;
    x.drawImage(antes, de, 0, W / 2 / TIRAS, H, px, (H - alto) / 2, largura / TIRAS + 0.8, alto);
  }
  for (const [px, forca] of [[0, 0.12], [largura, 0.5]]) { x.fillStyle = `rgba(20,16,40,${forca * fundo})`; x.fillRect(px, 0, largura, H); }
  x.fillStyle = `rgba(255,255,255,${0.5 * fundo})`; x.fillRect(largura - 2, 0, 4, H);
}

export function passar(x, antes, depois, avanco, numero) {
  (numero % 2 ? desliza : dobra)(x, antes, depois, quanto(avanco));
}
