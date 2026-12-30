// Troca de cena na LOUSA: o apagador passa em faixas e, atrás dele, surge o desenho novo.
import { LARGURA as W, ALTURA as H, sorteio } from "/estilos/comum/base.js";
const FAIXAS = 3, ALTO = H / FAIXAS;

export function passar(x, antes, depois, avanco) {
  x.drawImage(antes, 0, 0);
  const onde = avanco * FAIXAS * 1.08, r = sorteio(5);
  for (let i = 0; i < FAIXAS; i++) {
    const p = Math.min(1, Math.max(0, onde - i)), volta = i % 2, ponta = volta ? W * (1 - p) : W * p;
    if (!p) break;
    x.save(); x.beginPath();
    const lados = [];
    for (let k = 0; k <= 24; k++) lados.push([p >= 1 ? (volta ? 0 : W) : ponta + (r() - 0.5) * 50, i * ALTO + (k * ALTO) / 24]);   // borda de pó
    x.moveTo(volta ? W : 0, i * ALTO); lados.forEach((q) => x.lineTo(...q)); x.lineTo(volta ? W : 0, (i + 1) * ALTO); x.clip();
    x.drawImage(depois, 0, 0); x.restore();
    if (p >= 1) continue;
    x.save(); x.translate(ponta, (i + 0.5) * ALTO); x.rotate(volta ? 0.12 : -0.12);
    x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = 24; x.shadowOffsetY = 12;
    x.fillStyle = "#4d5663"; x.fillRect(-70, -190, 140, 380); x.shadowColor = "transparent";
    x.fillStyle = "#b9854f"; x.fillRect(-52, -190, 104, 380); x.fillStyle = "rgba(255,255,255,.18)"; x.fillRect(-52, -190, 18, 380);
    x.restore();
  }
}
