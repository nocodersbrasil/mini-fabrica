// Estilo PAPEL RECORTADO: o papel, o cenário e um boneco pronto. O elenco com bicicleta está em elenco.js.
// Tudo é calculado a partir de números fixos: o mesmo instante dá sempre o mesmo desenho.

import { LARGURA, ALTURA, sorteio, tela } from "/estilos/comum/base.js";
export { LARGURA, ALTURA, sorteio, tela };

// As 3 cores do estilo. Mudam o cenário e a luz; as pessoas e os objetos continuam iguais.
export const PALETAS = {
  manha: {
    ceu: ["#86cbe2", "#a9dcea", "#cdebe6"], nuvem: ["#ffe9d6", "#ffffff"], sol: ["#ffb84d", "#ffd769", "#ffe79a"],
    morros: ["#a9d8c4", "#7cc0a0", "#559f80", "#357f67"], terra: ["#f0c68a", "#d99a5c", "#b9774a", "#96593c"],
    folhagem: ["#6fae5c", "#4f9455", "#37784b"], parede: ["#f6dcae", "#e9c48c", "#c98a55"], moldura: "#e8835f",
    sombra: null, luz: "255,226,150",
    noturno: { fundo: "#6a93c4", ceu: ["#4a70a6", "#36588e", "#264374", "#1a3059"], mar: ["#2f5f82", "#275375", "#1f4667", "#183a59", "#122e4a"], moldura: "#101c3c" },
  },
  tarde: {
    ceu: ["#f59a78", "#fbb98a", "#ffdca6"], nuvem: ["#f7a59a", "#ffd3bd"], sol: ["#f9764f", "#ff9a5a", "#ffc37a"],
    morros: ["#e39a94", "#bd6f86", "#8c4f78", "#5f3a66"], terra: ["#eba873", "#c9764f", "#9c5146", "#73394a"],
    folhagem: ["#a3705a", "#7d4f5c", "#5c3a58"], parede: ["#f3bd8c", "#dd9468", "#a85c4c"], moldura: "#6d3560",
    sombra: null, luz: "255,170,96",
    noturno: { fundo: "#d58aa0", ceu: ["#a86a98", "#804c86", "#5b3570", "#3b2355"], mar: ["#84507f", "#6d4073", "#573164", "#432552", "#301a40"], moldura: "#251335" },
  },
  noite: {
    ceu: ["#2b4478", "#3a5890", "#4f72a8"], nuvem: ["#5a6c98", "#7485b0"], sol: ["#dfe3ee", "#f1efe2", "#fffbea"],
    morros: ["#41648f", "#335277", "#26405f", "#1a2e49"], terra: ["#7c7fa3", "#5e6186", "#474a6c", "#333651"],
    folhagem: ["#3f7570", "#2f5d5f", "#22484f"], parede: ["#5d6590", "#4b5279", "#383e60"], moldura: "#141c3a",
    sombra: "rgba(16,20,66,.42)", luz: "255,206,130",
    noturno: { fundo: "#4f9aa2", ceu: ["#2f7480", "#215a69", "#16414f", "#0e2c38"], mar: ["#22606b", "#1b505c", "#15414c", "#0f323c", "#0a252e"], moldura: "#06181f" },
  },
};
export const paleta = (cor) => PALETAS[cor] || PALETAS.manha;

// ---------- Textura: grão fino, manchas suaves e fibras ----------
let _textura = null;
function textura() {
  if (_textura) return _textura;
  const T = 512, c = tela(T, T), x = c.getContext("2d"), r = sorteio(7);
  const grade = (n) => Array.from({ length: n * n }, () => r());
  const oitavas = [[8, 26], [32, 16], [128, 12]].map(([n, forca]) => ({ n, forca, g: grade(n) }));
  const suave = (v) => v * v * (3 - 2 * v);
  const img = x.createImageData(T, T);
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    let v = 128;
    for (const { n, forca, g } of oitavas) {
      const u = (i / T) * n, w = (j / T) * n, a = Math.floor(u), b = Math.floor(w);
      const fu = suave(u - a), fw = suave(w - b), a2 = (a + 1) % n, b2 = (b + 1) % n;
      const m = (g[b * n + a] * (1 - fu) + g[b * n + a2] * fu) * (1 - fw)
              + (g[b2 * n + a] * (1 - fu) + g[b2 * n + a2] * fu) * fw;
      v += (m - 0.5) * 2 * forca;
    }
    v += (r() - 0.5) * 34;
    const k = (j * T + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v;
    img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  for (let n = 0; n < 420; n++) {
    const px = r() * T, py = r() * T, an = r() * 6.28, co = 6 + r() * 16;
    x.strokeStyle = r() > 0.5 ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.12)";
    x.lineWidth = 0.8;
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(an) * co * 0.5 + 3, py + Math.sin(an) * co * 0.5 - 3,
      px + Math.cos(an) * co, py + Math.sin(an) * co);
    x.stroke();
  }
  return (_textura = c);
}

// ---------- Contornos cortados à mão ----------
// Recebe poucos pontos e devolve um contorno com a leve irregularidade da tesoura.
export function recorte(pontos, { suave = true, tremor = 1.6, semente = 1, passo = 13 } = {}) {
  const r = sorteio(semente), n = pontos.length, saida = [];
  for (let i = 0; i < n; i++) {
    const p0 = pontos[(i - 1 + n) % n], p1 = pontos[i], p2 = pontos[(i + 1) % n], p3 = pontos[(i + 2) % n];
    const partes = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / passo));
    for (let k = 0; k < partes; k++) {
      const t = k / partes, q = [0, 1].map((d) => suave
        ? 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t
          + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t * t * t)
        : p1[d] + (p2[d] - p1[d]) * t);
      const canto = !suave && k === 0 ? 0.4 : 1;
      saida.push([q[0] + (r() - 0.5) * tremor * canto, q[1] + (r() - 0.5) * tremor * canto]);
    }
  }
  return saida;
}

export function bolha(cx, cy, rx, ry, semente, onda = 0.05, lados = 14) {
  const r = sorteio(semente);
  return recorte(Array.from({ length: lados }, (_, i) => {
    const a = (i / lados) * Math.PI * 2, k = 1 + (r() - 0.5) * 2 * onda;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  }), { semente: semente + 1 });
}

export function caminho(pontos, furo) {
  const p = new Path2D();
  for (const lista of furo ? [pontos, furo] : [pontos]) {
    lista.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
  }
  return p;
}

// ---------- Folha: cor, textura, espessura do corte e sombra ----------
export function folha(x, pontos, cor, { altura = 8, furo = null, brilho = 0.34, grao = 0.55 } = {}) {
  const p = caminho(pontos, furo);
  x.save();
  x.fillStyle = cor;
  if (altura) {
    x.shadowColor = "rgba(6,10,34,.42)";
    x.shadowBlur = altura * 2;
    x.shadowOffsetX = altura * 0.45;
    x.shadowOffsetY = altura * 0.95;
    x.fill(p, "evenodd");
    x.shadowColor = "rgba(6,10,34,.38)";
    x.shadowBlur = 3;
    x.shadowOffsetX = 1;
    x.shadowOffsetY = 2;
  }
  x.fill(p, "evenodd");
  x.restore();
  x.save();
  x.clip(p, "evenodd");
  x.globalCompositeOperation = "soft-light";
  x.globalAlpha = grao;
  x.fillStyle = x.createPattern(textura(), "repeat");
  x.fill(p, "evenodd");
  x.globalCompositeOperation = "source-over";
  x.globalAlpha = 1;
  x.lineWidth = 3.4;
  x.translate(-1.1, -1.4);
  x.strokeStyle = "rgba(10,10,40,.2)";
  x.stroke(p);
  x.translate(2.2, 2.8);
  x.strokeStyle = `rgba(255,255,255,${brilho})`;
  x.stroke(p);
  x.restore();
}

// ---------- Peça: um conjunto de folhas guardado pronto, em duas luzes ----------
const MARGEM = 44;
export function peca(w, h, ax, ay, desenhar) {
  const luzes = [0, 1].map((qual) => {
    const c = tela(w + MARGEM * 2, h + MARGEM * 2), x = c.getContext("2d");
    x.translate(MARGEM + ax, MARGEM + ay);
    desenhar(x, (noite, dia = noite) => (qual ? dia : noite));
    return c;
  });
  return { luzes, ax: ax + MARGEM, ay: ay + MARGEM };
}

export function por(x, p, { px = 0, py = 0, rot = 0, sx = 1, sy = sx, dia = 0, alfa = 1 } = {}) {
  if (alfa <= 0) return;
  x.save();
  x.translate(px, py);
  if (rot) x.rotate(rot);
  x.scale(sx, sy);
  if (dia < 1) { x.globalAlpha = alfa; x.drawImage(p.luzes[0], -p.ax, -p.ay); }
  if (dia > 0) { x.globalAlpha = alfa * dia; x.drawImage(p.luzes[1], -p.ax, -p.ay); }
  x.restore();
}

// Um cenário parado, desenhado uma vez só. Pode ser maior que a tela, para deslizar: (x0, y0) é o canto dele.
export function camada(x0, y0, x1, y1, desenhar) {
  const c = tela(x1 - x0, y1 - y0), n = c.getContext("2d");
  n.translate(-x0, -y0);
  desenhar(n);
  return (x, dx = 0, dy = 0) => x.drawImage(c, x0 + dx, y0 + dy);
}
export const cenario = (desenhar) => camada(0, 0, LARGURA, ALTURA, desenhar);

// ---------- Cenário reaproveitável ----------
export function nuvem(w, h, semente, noite, dia) {
  const r = sorteio(semente), n = 5, bolas = [];
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), meio = 1 - Math.abs(f - 0.5) * 1.35;
    bolas.push([w * (0.15 + 0.7 * f), h * (0.2 + 0.26 * meio + r() * 0.07)]);
  }
  const contorno = (enc) => {
    const pts = [];
    for (let i = 0; i <= 90; i++) {
      const px = enc + ((w - 2 * enc) * i) / 90;
      let alto = 0;
      for (const [bx, br] of bolas) {
        const d = br - enc * 0.6, q = d * d - (px - bx) * (px - bx);
        if (q > 0) alto = Math.max(alto, Math.sqrt(q) * 1.3);
      }
      if (alto > 2) pts.push([px, h * 0.74 - alto + enc * 0.25]);
    }
    const [ini, fim] = [pts[0][0], pts[pts.length - 1][0]];
    for (let i = 9; i >= 0; i--) pts.push([ini + ((fim - ini) * (i + 0.5)) / 10, h * 0.76 + (i % 2 ? 8 : 0) + enc * 0.1]);
    return recorte(pts, { suave: false, semente, tremor: 1.2 });
  };
  return peca(w, h, w / 2, h / 2, (x, c) => {
    x.translate(-w / 2, -h / 2);
    folha(x, contorno(0), c(noite[0], dia[0]), { altura: 14 });
    folha(x, contorno(w * 0.07), c(noite[1], dia[1]), { altura: 7 });
  });
}

// Faixa de ondas mais larga que a tela, para poder deslizar sem emenda.
export function onda(periodo, alto, semente, noite, dia) {
  const w = LARGURA + periodo * 2 + 160, fundo = 760;
  const linha = (desce, fator) => {
    const pts = [];
    for (let px = -20; px <= w + 20; px += 9) {
      const f = 1 - Math.abs(Math.sin((Math.PI * px) / periodo)), y = Math.pow(f, 1.25) * alto * fator;
      pts.push([px - y * 0.62, desce - y]);
    }
    return recorte([...pts, [w + 20, fundo], [-20, fundo]], { suave: false, tremor: 1.3, semente, passo: 60 });
  };
  return { periodo, ...peca(w, fundo + alto, 0, alto, (x, c) => {
    folha(x, linha(0, 1), c(noite[0], dia[0]), { altura: 16 });
    folha(x, linha(30, 0.94), c(noite[1], dia[1]), { altura: 7 });
    for (let k = 0; k * periodo < w; k++) {
      const bx = k * periodo + periodo * 0.5;
      for (const [d, l] of [[74, 0.27], [116, 0.17]]) {
        const a = periodo * l;
        folha(x, recorte([[bx - a, d], [bx, d + 17], [bx + a, d - 4], [bx, d + 29]], { semente: semente + k }),
          c(noite[0], dia[0]), { altura: 3 });
      }
    }
  }) };
}

export function porOnda(x, o, { py, desliza, alto = 1, dia }) {
  const d = ((desliza % o.periodo) + o.periodo) % o.periodo;
  por(x, o, { px: -o.periodo - 60 + d, py, sx: 1, sy: alto, dia });
}

export function fio(x, px, y0, y1, alfa = 0.5) {
  x.save();
  x.strokeStyle = `rgba(235,240,255,${alfa})`;
  x.lineWidth = 1.6;
  x.shadowColor = "rgba(0,0,20,.5)";
  x.shadowOffsetX = 4;
  x.shadowOffsetY = 5;
  x.shadowBlur = 3;
  x.beginPath();
  x.moveTo(px, y0);
  x.lineTo(px, y1);
  x.stroke();
  x.restore();
}

export function estrela(raio, cor, semente) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? raio * 0.48 : raio;
    return [Math.cos(a) * q, Math.sin(a) * q];
  });
  return peca(raio * 2, raio * 2, raio, raio, (x) =>
    folha(x, recorte(pts, { suave: false, tremor: 1, semente }), cor, { altura: 6 }));
}

// ---------- Personagem reaproveitável: pés em (0,0), cerca de 215 de altura ----------
// Cabeça grande e braços compridos: a expressão e o gesto precisam ser lidos no celular.
export const ret = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const disco = (x, cx, cy, r, cor, semente, altura = 0) => folha(x, bolha(cx, cy, r, r, semente, 0.02, 10), cor, { altura, brilho: 0.15 });
const OMBRO = [37, -100], BRACO = 98;

export function boneco({ casaco, manga = casaco, detalhe, pele, calca, chapeu, corChapeu, forro, barba, semente = 50 }) {
  const corpo = peca(140, 130, 70, 125, (x) => {
    folha(x, recorte(ret(-29, -34, -5, 0), { suave: false, semente }), calca, { altura: 4 });
    folha(x, recorte(ret(5, -34, 29, 0), { suave: false, semente }), calca, { altura: 4 });
    folha(x, recorte([[-34, -112], [34, -112], [53, -24], [0, -17], [-53, -24]], { suave: false, semente }), casaco, { altura: 7 });
    folha(x, recorte(ret(-4, -108, 4, -24), { suave: false, semente }), detalhe, { altura: 2 });
    for (const y of [-86, -64, -42]) disco(x, 15, y, 5, detalhe, semente + 3, 2);
  });
  // Braço com punho, palma, três dedos e polegar. O polegar aponta para a cabeça quando o braço sobe.
  // Com o braço abaixado, a mão fica menor e de dedos juntos: aberta para baixo, ela lembra uma garra.
  const [braco, bracoCaido] = [false, true].map((caido) => peca(80, 140, 40, 15, (x) => {
    if (caido) {
      folha(x, bolha(-11, 86, 4.5, 9, semente + 4, 0.02, 9), pele, { altura: 2, brilho: 0.25 });
      folha(x, recorte([[-10, 74], [10, 74], [10, 94], [0, 103], [-9, 95]], { semente: semente + 5 }), pele, { altura: 3, brilho: 0.25 });
    } else {
      for (const [a, b, r] of [[-9, 106, -0.24], [0, 110, 0], [9, 106, 0.24]]) {
        x.save(); x.translate(a, b); x.rotate(-r); folha(x, bolha(0, 0, 5.6, 13, semente + 4, 0.02, 9), pele, { altura: 3, brilho: 0.25 }); x.restore();
      }
      x.save(); x.translate(-17, 90); x.rotate(0.75); folha(x, bolha(0, 0, 5.8, 12, semente + 4, 0.02, 9), pele, { altura: 3, brilho: 0.25 }); x.restore();
      folha(x, bolha(0, 90, 15, 14, semente + 5, 0.02, 10), pele, { altura: 3, brilho: 0.25 });
    }
    folha(x, recorte([[-13, -9], [13, -9], [19, 66], [-19, 66]], { semente: semente + 6 }), manga, { altura: 7 });
    folha(x, recorte(ret(-21, 62, 21, 78), { suave: false, semente }), detalhe, { altura: 4 });
  }));
  const qualBraco = (angulo) => (Math.abs(angulo) < 0.8 ? bracoCaido : braco);
  const cabeca = (humor) => peca(150, 160, 75, 95, (x) => {
    if (chapeu === "capuz") {
      folha(x, bolha(0, -5, 60, 61, semente + 7, 0.025), corChapeu, { altura: 9 });
      folha(x, bolha(0, 1, 49, 49, semente + 7, 0.02), forro, { altura: 0 });
    }
    folha(x, bolha(0, 3, 42, 42, semente + 8, 0.015), pele, { altura: 6 });
    disco(x, -25, 17, 8, "#ee9384", semente + 9);
    disco(x, 25, 17, 8, "#ee9384", semente + 10);
    x.lineCap = "round";
    x.strokeStyle = x.fillStyle = "#241d33";
    for (const lado of [-15, 15]) {
      x.lineWidth = 5.5;
      x.beginPath();
      if (humor === "feliz") { x.arc(lado, 5, 8, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); }
      else {
        x.ellipse(lado, 2, humor === "surpreso" ? 7.4 : 6, humor === "surpreso" ? 9 : 7, 0, 0, 7); x.fill();
        x.save(); x.fillStyle = "#fff"; x.beginPath(); x.arc(lado + 2, -1, 2.3, 0, 7); x.fill(); x.restore();
      }
    }
    x.lineWidth = 4.6;
    x.beginPath();
    if (humor === "triste") { x.moveTo(-26, -10); x.lineTo(-10, -18); x.moveTo(26, -10); x.lineTo(10, -18); x.stroke(); }
    if (humor === "surpreso") { x.moveTo(-23, -18); x.lineTo(-9, -20); x.moveTo(23, -18); x.lineTo(9, -20); x.stroke(); }
    if (barba) folha(x, recorte([[-41, 6], [-20, 19], [0, 14], [20, 19], [41, 6], [34, 44], [0, 64], [-34, 44]], { semente: semente + 11 }), barba, { altura: 5 });
    const by = barba ? 26 : 19;
    x.beginPath();
    if (humor === "feliz") { x.fillStyle = "#8c2f3a"; x.arc(0, by - 2, 13, 0, Math.PI); x.closePath(); x.fill(); }
    else if (humor === "surpreso") { x.fillStyle = "#6d2230"; x.ellipse(0, by + 5, 7.5, 10, 0, 0, 7); x.fill(); }
    else { x.lineWidth = 4.8; x.arc(0, by + 12, 10, Math.PI * 1.14, Math.PI * 1.86); x.stroke(); }
    if (chapeu === "quepe") {
      folha(x, recorte([[-44, -20], [-48, -54], [0, -66], [48, -54], [44, -20]], { semente: semente + 12 }), corChapeu, { altura: 6 });
      folha(x, recorte([[-47, -24], [47, -24], [54, -11], [0, -17], [-54, -11]], { suave: false, semente }), "#1b2036", { altura: 4 });
      disco(x, 0, -43, 8, "#f2c14e", semente + 13, 2);
    }
    if (chapeu === "capuz") folha(x, recorte([[-56, -20], [-38, -56], [0, -71], [38, -56], [56, -20], [0, -37]], { semente: semente + 14 }), corChapeu, { altura: 5 });
  });
  const cabecas = { triste: cabeca("triste"), surpreso: cabeca("surpreso"), feliz: cabeca("feliz") };
  // Braço: 0 = para baixo; positivo abre para fora e sobe. Não passe de 2,3: a mão encosta na cabeça.
  return (x, { px, py, rot = 0, escala = 1, larg = 1, esq = 0.2, dir = 0.2, humor = "triste", inclina = 0, segura = null }) => {
    x.save();
    x.translate(px, py);
    x.rotate(rot);
    x.scale(escala * larg, escala);
    por(x, qualBraco(esq), { px: -OMBRO[0], py: OMBRO[1], rot: esq, sx: -1, sy: 1 });
    por(x, qualBraco(dir), { px: OMBRO[0], py: OMBRO[1], rot: -dir, sx: 1, sy: 1 });
    if (segura) por(x, segura.peca, { px: -OMBRO[0] - Math.sin(esq) * BRACO, py: OMBRO[1] + Math.cos(esq) * BRACO, rot: segura.rot - rot });
    por(x, corpo);
    por(x, cabecas[humor], { px: 0, py: -152, rot: inclina });
    x.restore();
  };
}

// ---------- Moldura, sol, morros, plantas e luz ----------
export function moldura(cor) {
  const M = 40, furo = [[28, 56], [320, 32], [640, 48], [900, 28], [1052, 66], [1042, 520], [1056, 1000], [1042, 1500], [1052, 1864], [740, 1890], [420, 1874], [150, 1892], [30, 1856], [40, 1380], [26, 900], [38, 420]];
  return peca(LARGURA + M * 2, ALTURA + M * 2, M, M, (x) =>
    folha(x, recorte(ret(-M, -M, LARGURA + M, ALTURA + M), { suave: false }), cor, { brilho: 0.12, altura: 26, furo: recorte(furo, { semente: 150, tremor: 2.4 }) }));
}

// Com 'lua', sai sem os raios.
export const sol = (raio, cores, lua = false) => peca(raio * 2, raio * 2, raio, raio, (x) => {
  const raios = Array.from({ length: 32 }, (_, i) => { const a = (i * Math.PI) / 16, r = raio * (i % 2 ? 0.74 : 1); return [Math.cos(a) * r, Math.sin(a) * r]; });
  if (!lua) folha(x, recorte(raios, { suave: false, semente: 33 }), cores[0], { altura: 12 });
  folha(x, bolha(0, 0, raio * 0.66, raio * 0.66, 34, 0.012), cores[1], { altura: 9 });
  folha(x, bolha(0, 0, raio * 0.49, raio * 0.49, 35, 0.014), cores[2], { altura: 5 });
});

// Folha que vai de um lado ao outro da tela. 'linha' traz os pontos do alto, da esquerda para a direita.
export function faixa(x, linha, cor, { semente = 1, altura = 16, tremor = 2.2, suave = true, fundo = ALTURA + 40 } = {}) {
  const alto = recorte([[linha[0][0], fundo], ...linha, [linha[linha.length - 1][0], fundo]], { suave, semente, tremor }).filter(([, y]) => y <= fundo + 4);
  folha(x, alto, cor, { altura });
}

export function arvore(x, px, py, tam, cores, tronco, semente) {
  folha(x, recorte([[px - tam * 0.07, py], [px - tam * 0.05, py - tam * 0.5], [px + tam * 0.05, py - tam * 0.5], [px + tam * 0.08, py]], { suave: false, semente }), tronco, { altura: 4 });
  [[0, -0.72, 0.36], [-0.17, -0.58, 0.25], [0.18, -0.6, 0.25], [0.02, -0.84, 0.22]].forEach(([a, b, r], i) =>
    folha(x, bolha(px + a * tam, py + b * tam, r * tam, r * tam * 0.92, semente + i, 0.06, 12), cores[i % 2 ? 0 : 1], { altura: 6 }));
}

export function moita(x, px, py, tam, cores, semente) {
  const r = sorteio(semente);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (0.1 + 0.8 * (i / 6)), c = tam * (0.8 + r() * 0.35);
    const ponta = [px + Math.cos(a) * c, py + Math.sin(a) * c], lado = [-Math.sin(a) * tam * 0.13, Math.cos(a) * tam * 0.13];
    const meio = [px + Math.cos(a) * c * 0.55, py + Math.sin(a) * c * 0.55];
    folha(x, recorte([[px, py], [meio[0] + lado[0], meio[1] + lado[1]], ponta, [meio[0] - lado[0], meio[1] - lado[1]]], { semente: semente + i }), cores[i % cores.length], { altura: 6 });
  }
}

// Luz geral da cena: clareia perto de 'onde' e, à noite, escurece o resto.
export function iluminar(x, P, [cx, cy], raio) {
  if (P.sombra) {
    const c = tela(LARGURA, ALTURA), n = c.getContext("2d");
    n.fillStyle = P.sombra;
    n.fillRect(0, 0, LARGURA, ALTURA);
    n.globalCompositeOperation = "destination-out";
    clarao(n, cx, cy, raio, "0,0,0", 0.95);
    x.save(); x.globalCompositeOperation = "multiply"; x.drawImage(c, 0, 0); x.restore();
  }
  x.save();
  x.globalCompositeOperation = "soft-light";
  clarao(x, cx, cy, raio * 1.2, P.luz, 0.55);
  x.restore();
}

export function clarao(x, px, py, r, cor, forca) {
  const g = x.createRadialGradient(px, py, 0, px, py, r);
  g.addColorStop(0, `rgba(${cor},${forca})`);
  g.addColorStop(0.5, `rgba(${cor},${forca * 0.5})`);
  g.addColorStop(1, `rgba(${cor},0)`);
  x.fillStyle = g;
  x.fillRect(px - r, py - r, r * 2, r * 2);
}
