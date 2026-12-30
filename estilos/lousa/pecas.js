// Peças do estilo Lousa. Tudo é desenhado em duas camadas:
//   giz: o risco. A transparência guarda a PRESSÃO da mão; o grão do quadro decide onde o giz pega.
//   pó:  o esfumado com o dedo, macio, numa tela quatro vezes menor.
// No fim, 'mostrar' assenta as duas camadas no quadro de uma vez só, com o mesmo grão em tudo.
import { LARGURA as W, ALTURA as H, sorteio, tela } from "/estilos/comum/base.js";
import * as B from "/estilos/comum/bicicleta.js";

const VOLTA = Math.PI * 2;
const BRANCO = "#fffaf0", CARVAO = "#17191d";

// ---------- Cores ----------

export const PALETAS = {
  verde: {
    quadro: "#2a5143", ceu: "#86cfe8", nuvem: "#fbf8ee", nuvemSombra: "#8fbdd0", sol: "#ffd65a",
    morros: ["#78b4cf", "#5fb8a4", "#8ccb68"], grama: "#8fbf62", gramaEscura: "#457f4b", terra: "#c98f5c", estrada: "#dcc7a2",
    flores: ["#ff9db0", "#ffe27a", "#ffffff"], mar: ["#7cc4d8", "#5fb0d0", "#4a9cc6", "#3b86b4", "#3176a4"], noite: "#5e9fd0", rocha: "#a58d86",
  },
  preto: {
    quadro: "#26272a", ceu: "#8fdcd4", nuvem: "#fff1dc", nuvemSombra: "#e58f86", sol: "#ffe07a",
    morros: ["#a58ad0", "#e07f95", "#eda94f"], grama: "#a9bf55", gramaEscura: "#5d8a4a", terra: "#b9714c", estrada: "#ecd0a4",
    flores: ["#ff8f7a", "#ffffff", "#c9a5f0"], mar: ["#7fd0c4", "#5dbcb2", "#46a6a2", "#378e90", "#2e7c80"], noite: "#8a86c8", rocha: "#a98a7c",
  },
  noite: {
    quadro: "#1d2c50", ceu: "#8fa6f5", nuvem: "#eef0ff", nuvemSombra: "#8e9be0", sol: "#ffe9a0",
    morros: ["#8a86dc", "#5f9ddc", "#4fc0b2"], grama: "#5cc79a", gramaEscura: "#2f8a80", terra: "#9a80b8", estrada: "#cfc8e6",
    flores: ["#ffa8d0", "#fff0a0", "#ffffff"], mar: ["#92b4f2", "#7499e8", "#5c84d8", "#4b70c2", "#3f60ac"], noite: "#7f95ea", rocha: "#9690b8",
  },
};

const numeros = (cor) => [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
export function mistura(a, b, k) {
  const [p, q] = [numeros(a), numeros(b)];
  return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, "0")).join("");
}
export const clara = (cor, k = 0.5) => mistura(cor, BRANCO, k);
export const escura = (cor, k = 0.45) => mistura(cor, CARVAO, k);

// ---------- Formas (listas de pontos) ----------

export function elipse(cx, cy, rx, ry = rx, giro = 0, n = 44) {
  const co = Math.cos(giro), se = Math.sin(giro);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * VOLTA, px = Math.cos(a) * rx, py = Math.sin(a) * ry;
    return [cx + px * co - py * se, cy + px * se + py * co];
  });
}

// Curva macia que passa por todos os pontos.
export function suave(pontos, fechada = true, partes = 9) {
  const n = pontos.length, saida = [], pega = (i) => (fechada ? pontos[(i + n) % n] : pontos[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (fechada ? n : n - 1); i++) {
    const [a, b, c, d] = [pega(i - 1), pega(i), pega(i + 1), pega(i + 2)];
    for (let k = 0; k < partes; k++) {
      const t = k / partes, eixo = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      saida.push([eixo(0), eixo(1)]);
    }
  }
  if (!fechada) saida.push(pontos[n - 1]);
  return saida;
}

// Tubo redondo em volta de uma curva: braço, perna, cano do quadro. 'raios' tem um valor por ponto.
export function tubo(pontos, raios) {
  const meio = pontos.length > 2 ? suave(pontos, false) : [pontos[0], entre(pontos[0], pontos[1], 0.5), pontos[1]], n = meio.length - 1;
  const raio = (i) => {
    const p = (i / n) * (raios.length - 1), k = Math.min(raios.length - 2, Math.floor(p));
    return raios[k] + (raios[k + 1] - raios[k]) * (p - k);
  };
  const angulo = (i) => {
    const [a, b] = [meio[Math.max(0, i - 1)], meio[Math.min(n, i + 1)]];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  const ponto = (i, giro) => [meio[i][0] + Math.cos(angulo(i) + giro) * raio(i), meio[i][1] + Math.sin(angulo(i) + giro) * raio(i)];
  const ida = meio.map((_, i) => ponto(i, -Math.PI / 2)), volta = meio.map((_, i) => ponto(i, Math.PI / 2)).reverse();
  const ponta = (i, de) => Array.from({ length: 7 }, (_, k) => ponto(i, de + ((k + 1) / 8) * Math.PI));
  return [...ida, ...ponta(n, -Math.PI / 2), ...volta, ...ponta(0, Math.PI / 2)];
}

export const entre = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const mais = (a, dx, dy) => [a[0] + dx, a[1] + dy];

// ---------- O quadro ----------

let graoPronto;
// Relevo da superfície, de 0 (saliência, o giz pega fácil) a 255 (buraco). É o mesmo para tudo.
function grao() {
  if (graoPronto) return graoPronto;
  const r = sorteio(7), soma = new Float32Array(W * H);
  for (const [lado, peso] of [[1.4, 0.7], [2.7, 0.85], [6.5, 0.42], [21, 0.24]]) {
    const colunas = Math.ceil(W / lado) + 2, rede = Float32Array.from({ length: colunas * (Math.ceil(H / lado) + 2) }, r);
    for (let y = 0, i = 0; y < H; y++) {
      const ly = y / lado, cy = ly | 0, fy = ly - cy;
      for (let x = 0; x < W; x++, i++) {
        const lx = x / lado, cx = lx | 0, fx = lx - cx, k = cy * colunas + cx;
        soma[i] += peso * ((rede[k] * (1 - fx) + rede[k + 1] * fx) * (1 - fy) + (rede[k + colunas] * (1 - fx) + rede[k + colunas + 1] * fx) * fy);
      }
    }
  }
  // Espalha por igual: assim, meia pressão cobre metade do quadro.
  const casas = 1024, conta = new Float64Array(casas), casa = (v) => Math.min(casas - 1, (v / 2.21 * casas) | 0);
  for (const v of soma) conta[casa(v)]++;
  for (let i = 1; i < casas; i++) conta[i] += conta[i - 1];
  graoPronto = Uint8Array.from(soma, (v) => (conta[casa(v)] / (W * H)) * 255);
  return graoPronto;
}

function pintarQuadro(base) {
  const x = tela(W, H).getContext("2d", { willReadFrequently: true }), r = sorteio(11);
  const luz = x.createRadialGradient(W * 0.4, H * 0.32, 100, W * 0.5, H * 0.45, H * 0.72);
  luz.addColorStop(0, clara(base, 0.09)); luz.addColorStop(0.55, base); luz.addColorStop(1, escura(base, 0.42));
  x.fillStyle = luz; x.fillRect(0, 0, W, H);
  // passadas de apagador: feixes de riscos paralelos quase invisíveis
  for (let i = 0; i < 46; i++) {
    const cx = r() * W, cy = r() * H, comprido = 180 + r() * 420, giro = -0.35 + r() * 0.5 + (r() < 0.25 ? 1.2 : 0), curva = (r() - 0.5) * 160;
    x.save(); x.translate(cx, cy); x.rotate(giro);
    for (let k = -9; k <= 9; k++) {
      x.strokeStyle = `rgba(255,250,235,${r() * 0.036})`; x.lineWidth = 3 + r() * 6;
      x.beginPath(); x.moveTo(-comprido / 2, k * 5); x.quadraticCurveTo(0, k * 5 + curva, comprido / 2, k * 5); x.stroke();
    }
    x.restore();
  }
  const pe = x.createLinearGradient(0, 1500, 0, 1830);   // pó que escorreu e juntou embaixo
  pe.addColorStop(0, "rgba(255,250,235,0)"); pe.addColorStop(1, "rgba(255,250,235,.13)");
  x.fillStyle = pe; x.fillRect(0, 1500, W, 330);
  const imagem = x.getImageData(0, 0, W, H), d = imagem.data, g = grao();
  for (let i = 0; i < g.length; i++) { const v = (128 - g[i]) * 0.07; d[i * 4] += v; d[i * 4 + 1] += v; d[i * 4 + 2] += v; }
  return d;
}

const CANALETA = 1826;
function pintarMoldura() {
  const c = tela(W, H), x = c.getContext("2d"), r = sorteio(21), L = 24;
  const madeira = (px, py, l, a, deitada, tom) => {
    x.save(); x.beginPath(); x.rect(px, py, l, a); x.clip();
    x.fillStyle = tom; x.fillRect(px, py, l, a);
    for (let i = 0; i < (deitada ? a : l) * 1.3; i++) {
      x.strokeStyle = r() < 0.5 ? `rgba(60,30,12,${r() * 0.28})` : `rgba(255,214,160,${r() * 0.2})`; x.lineWidth = 0.6 + r() * 1.6;
      const s = r() * (deitada ? a : l), o = r() * 5;
      x.beginPath();
      if (deitada) { x.moveTo(px, py + s); x.bezierCurveTo(px + l * 0.3, py + s + o, px + l * 0.6, py + s - o, px + l, py + s); }
      else { x.moveTo(px + s, py); x.bezierCurveTo(px + s + o, py + a * 0.3, px + s - o, py + a * 0.6, px + s, py + a); }
      x.stroke();
    }
    x.restore();
  };
  const sombra = (px, py, l, a, x2, y2, forca) => {
    const g = x.createLinearGradient(px, py, x2, y2);
    g.addColorStop(0, `rgba(0,0,0,${forca})`); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(px, py, l, a);
  };
  sombra(0, L, W, 34, 0, L + 34, 0.5); sombra(L, 0, 26, H, L + 26, 0, 0.42); sombra(W - L - 10, 0, 10, H, W - L - 10, 0, 0.3);
  madeira(0, 0, L, H, false, "#9c6a3f"); madeira(W - L, 0, L, H, false, "#8a5a34"); madeira(0, 0, W, L, true, "#a87547");
  x.fillStyle = "rgba(255,225,180,.45)"; x.fillRect(0, 0, W, 2.5); x.fillRect(0, 0, 2.5, H);
  x.fillStyle = "rgba(40,18,6,.55)"; x.fillRect(L - 3, L, 3, H); x.fillRect(W - L, L, 2, H); x.fillRect(L, L - 3, W - 2 * L, 3);
  // canaleta: o fundo, onde o giz descansa, e a frente
  const sombraDaBorda = x.createLinearGradient(0, CANALETA, 0, CANALETA - 40);
  sombraDaBorda.addColorStop(0, "rgba(0,0,0,.5)"); sombraDaBorda.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = sombraDaBorda; x.fillRect(L, CANALETA - 40, W - 2 * L, 40);
  madeira(0, CANALETA, W, 40, true, "#7d5231"); sombra(0, CANALETA, W, 24, 0, CANALETA + 24, 0.5);
  const bastao = (px, l, cor, giro) => {
    x.save(); x.translate(px, CANALETA + 25); x.rotate(giro);
    x.fillStyle = "rgba(20,8,2,.5)"; x.fillRect(-l / 2 + 5, 2, l, 13);
    const g = x.createLinearGradient(0, -11, 0, 10);
    g.addColorStop(0, clara(cor, 0.6)); g.addColorStop(0.45, cor); g.addColorStop(1, escura(cor, 0.35));
    x.fillStyle = g; x.beginPath(); x.roundRect(-l / 2, -11, l, 21, 5); x.fill();
    x.fillStyle = clara(cor, 0.45); x.beginPath(); x.ellipse(l / 2 - 3, 0, 5, 9.5, 0, 0, VOLTA); x.fill();
    x.restore();
  };
  bastao(150, 118, "#f4efe2", 0.02); bastao(292, 84, "#ffd45c", -0.05); bastao(392, 58, "#f0806a", 0.04); bastao(476, 74, "#7cc0e4", -0.02);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,250,238,${r() * 0.4})`; x.fillRect(60 + r() * 960, CANALETA + 20 + r() * 18, 1 + r() * 4, 1 + r() * 2); }
  x.fillStyle = "rgba(20,8,2,.5)"; x.fillRect(736, CANALETA + 6, 232, 34);   // apagador
  x.fillStyle = "#59606a"; x.beginPath(); x.roundRect(730, CANALETA + 2, 226, 34, 4); x.fill();
  for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(245,240,228,${r() * 0.4})`; x.fillRect(732 + r() * 220, CANALETA + 12 + r() * 23, 1 + r() * 3, 2); }
  madeira(724, CANALETA - 26, 238, 32, true, "#c78f56"); x.fillStyle = "rgba(255,235,200,.6)"; x.fillRect(724, CANALETA - 26, 238, 3);
  madeira(0, CANALETA + 38, W, H - CANALETA - 38, true, "#a26f43");
  x.fillStyle = "rgba(255,230,190,.55)"; x.fillRect(0, CANALETA + 38, W, 3.5); sombra(0, H - 22, W, 22, 0, H - 50, 0.4);
  return c;
}

const guardados = {};
// Um quadro limpo. 'luz' aponta para onde a luz está. 'forca' (0 a 1) enfraquece a mão: use menos no que está longe.
export function criarQuadro(cor, luz = [-0.6, -0.8]) {
  const nome = PALETAS[cor] ? cor : "verde", paleta = PALETAS[nome];
  guardados[nome] ||= pintarQuadro(paleta.quadro);
  guardados.moldura ||= pintarMoldura();
  const nova = (l, a) => tela(l, a).getContext("2d", { willReadFrequently: true });
  return { paleta, luz, forca: 1, versao: 0, fundo: guardados[nome], moldura: guardados.moldura, giz: nova(W, H), po: nova(W / 4, H / 4), junta: nova(W, H) };
}

// Apaga tudo e começa um desenho. O risco troca de versão 4 vezes por segundo, para o giz parecer vivo.
export function limpar(q, t = 0) {
  for (const c of [q.giz, q.po]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, H); }
  q.po.scale(0.25, 0.25);
  q.forca = 1; q.versao = Math.floor(t * 4 + 1e-6) % 3;
}

// Assenta o pó e o giz no grão do quadro e mostra o resultado.
export function mostrar(q, x) {
  const c = q.junta, g = grao(), f = q.fundo;
  c.clearRect(0, 0, W, H); c.imageSmoothingQuality = "high"; c.drawImage(q.po.canvas, 0, 0, W, H);
  const imagem = c.getImageData(0, 0, W, H), d = imagem.data, z = q.giz.getImageData(0, 0, W, H).data;
  for (let i = 0, j = 0; j < g.length; i += 4, j++) {
    const s = g[j], macio = (d[i + 3] / 255) * (1.1 - s * 0.0017), pressao = z[i + 3];
    let pega = 0;
    if (pressao > 4) pega = Math.max(0, Math.min(1, (pressao * 0.98 - s * 0.93) / 70 + 0.3)) * (0.66 + pressao * 0.00133);
    const relevo = 1.05 - s * 0.0006;
    for (let k = 0; k < 3; k++) {
      const base = f[i + k] + (d[i + k] - f[i + k]) * Math.min(1, macio);
      d[i + k] = base + (z[i + k] * relevo - base) * pega;
    }
    d[i + 3] = 255;
  }
  c.putImageData(imagem, 0, 0);
  x.drawImage(c.canvas, 0, 0); x.drawImage(q.moldura, 0, 0);
}

// ---------- A mão com o giz ----------

const nosDois = (q, faz) => { faz(q.giz, false); faz(q.po, true); };

// Desenha em outro lugar, tamanho ou giro. O grão e a direção da luz continuam os do quadro.
export function em(q, { x = 0, y = 0, escala = 1, giro = 0, espelha = false }, desenha) {
  nosDois(q, (c) => { c.save(); c.translate(x, y); c.rotate(giro); c.scale(espelha ? -escala : escala, escala); });
  desenha();
  nosDois(q, (c) => c.restore());
}

// Tamanho de 1 px nas medidas de agora, e a luz vista daqui.
function daqui(q) {
  const m = q.giz.getTransform(), det = m.a * m.d - m.b * m.c, [lx, ly] = q.luz;
  const v = [(m.d * lx - m.c * ly) / det, (m.a * ly - m.b * lx) / det], n = Math.hypot(...v);
  return { px: 1 / Math.hypot(m.a, m.b), luz: [v[0] / n, v[1] / n] };
}

function sorteDe(q, pontos, cor) {
  // Peça que muda de forma (perna, raio da roda): o sorteio segue a ordem do desenho, para o giz só mudar 4 vezes por segundo.
  if (q.presa) return sorteio(q.presa++ * 104729 + q.versao * 7919);
  const [a, b] = pontos[0], c = pontos[pontos.length >> 1];
  return sorteio(Math.round(a * 13 + b * 71 + c[0] * 37 + c[1] * 17) * 31 + parseInt(cor.slice(1), 16) + q.versao * 7919);
}

function caminho(poligonos, furos = []) {
  const p = new Path2D();
  const junta = (pontos, sentido) => {
    let area = 0;
    pontos.forEach(([a, b], i) => { const [c, d] = pontos[(i + 1) % pontos.length]; area += a * d - c * b; });
    (area > 0 === sentido ? pontos : [...pontos].reverse()).forEach(([a, b], i) => (i ? p.lineTo(a, b) : p.moveTo(a, b)));
    p.closePath();
  };
  poligonos.forEach((v) => junta(v, true)); furos.forEach((v) => junta(v, false));
  return p;
}

const lista = (desenho) => (typeof desenho[0][0] === "number" ? [desenho] : desenho);

// Apaga um pedaço (com o pano). 'sobra' deixa um resto do que havia.
export function apagar(q, desenho, sobra = 0, folga = 0) {
  const p = caminho(lista(desenho)), { px } = daqui(q);
  nosDois(q, (c) => {
    c.save(); c.globalCompositeOperation = "destination-out"; c.globalAlpha = 1 - sobra; c.fill(p);
    if (folga) { c.lineWidth = folga * 2 * px; c.lineJoin = "round"; c.stroke(p); }
    c.restore();
  });
}

// Traço de giz. 'largura' nas medidas do desenho. A mão aperta mais nas pontas e onde bate a luz ('iluminado').
export function linha(q, pontos, cor, largura = 5, { pressao = 0.9, fechada = false, iluminado = false, poeira = 0.13 } = {}) {
  const { px, luz } = daqui(q), r = sorteDe(q, pontos, cor), c = q.giz, passo = Math.max(3.5 * px, largura * 0.55);
  const todos = fechada ? [...pontos, pontos[0]] : pontos, trilha = [todos[0]];
  let sobra = passo, total = 0;
  for (let i = 1; i < todos.length; i++) {
    const [a, b] = [todos[i - 1], todos[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    total += d;
    let s = sobra;
    for (; s < d; s += passo) trilha.push(entre(a, b, s / d));
    sobra = s - d;
  }
  trilha.push(todos[todos.length - 1]);
  if (poeira) {
    const p = q.po; p.save(); p.strokeStyle = cor; p.globalAlpha = poeira * q.forca; p.lineWidth = largura * 2 + 9 * px; p.lineCap = p.lineJoin = "round";
    p.beginPath(); todos.forEach(([a, b], i) => (i ? p.lineTo(a, b) : p.moveTo(a, b))); p.stroke(); p.restore();
  }
  const [f1, f2, f3] = [r() * 9, r() * 9, r() * 9], n = trilha.length - 1;
  c.save(); c.strokeStyle = c.fillStyle = cor; c.lineCap = "butt";
  for (let i = 0; i < n; i++) {
    const [a, b] = [trilha[i], trilha[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, onde = i * passo / px;
    let forte = 0.86 + 0.1 * Math.sin(onde * 0.045 + f1) + 0.08 * Math.sin(onde * 0.13 + f2);
    if (!fechada && (i < 2 || i > n - 3)) forte += 0.2;
    if (iluminado) forte *= 0.88 + 0.24 * (((b[1] - a[1]) * luz[0] - (b[0] - a[0]) * luz[1]) * iluminado) / d;
    c.globalAlpha = Math.max(0.05, Math.min(1, pressao * forte)) * q.forca;
    c.lineWidth = largura * (0.88 + 0.16 * Math.sin(onde * 0.07 + f3) + r() * 0.12);
    const e = (0.6 * px) / d;
    c.beginPath(); c.moveTo(a[0] - (b[0] - a[0]) * e, a[1] - (b[1] - a[1]) * e); c.lineTo(b[0] + (b[0] - a[0]) * e, b[1] + (b[1] - a[1]) * e); c.stroke();
  }
  if (poeira) for (let i = 0; i < total / px / 34; i++) {   // farelos
    const [a, b] = trilha[(r() * n) | 0], t = (0.7 + r() * 1.3) * px;
    c.globalAlpha = 0.6 * q.forca; c.fillRect(a + (r() - 0.5) * (largura + 16 * px), b + (r() - 0.35) * (largura + 18 * px), t, t);
  }
  c.restore();
}

// Hachura com o lado do giz, em golpes sobrepostos. Preenche a caixa [x, y, largura, altura] da máscara atual.
function hachurar(q, [bx, by, bl, ba], cor, r, { angulo, risco, pressao, vao = 0.8 }) {
  const { px } = daqui(q), c = q.giz, l = risco * px, justo = Math.hypot(bl, ba) / 2 + l, golpe = l * 13;
  const raio = q.presa ? Math.ceil(justo / (l * 8)) * l * 8 : justo;
  c.save(); c.translate(bx + bl / 2, by + ba / 2); c.rotate(angulo); c.strokeStyle = cor; c.lineCap = "butt";
  for (let s = -raio; s < raio; s += l * vao) {
    for (let u = -raio - r() * golpe; u < raio;) {
      const ate = u + golpe * (0.6 + r() * 0.8), y = s + (r() - 0.5) * l * 0.7, torto = (r() - 0.5) * l * 1.2, forte = pressao * (0.5 + r() * 0.62) * q.forca;
      for (const [desce, grossa, peso] of [[0, 1, 0.62], [(r() - 0.5) * l * 0.5, 0.42, 0.6]]) {
        c.globalAlpha = Math.min(1, forte * peso); c.lineWidth = l * grossa * (0.85 + r() * 0.3);
        c.beginPath(); c.moveTo(u, y + desce); c.quadraticCurveTo((u + ate) / 2, y + desce + torto, ate, y + desce); c.stroke();
      }
      u = ate - l * r() * 1.5;
    }
  }
  c.restore();
}

function caixa(poligonos) {
  let [a, b, c, d] = [1e9, 1e9, -1e9, -1e9];
  for (const p of poligonos) for (const [px, py] of p) { a = Math.min(a, px); b = Math.min(b, py); c = Math.max(c, px); d = Math.max(d, py); }
  return [a, b, c - a, d - b];
}

// A peça principal: uma área pintada com volume. Limpa o que estava atrás, contorna, esfuma, hachura,
// escurece o lado da sombra e clareia o da luz. Aceita uma forma ou várias que se juntam numa só.
// Medidas em px da tela, para o giz ter sempre a mesma grossura.
export function forma(q, desenho, cor, {
  furos = [], contorno = 4, corContorno = clara(cor, 0.6), cheio = 0.86, base = 0.34, angulo = -0.95, risco = 12, volume = 10,
  sombra = escura(cor, 0.5), brilho = clara(cor, 0.5), halo = 4, esfumado = 0.62,
} = {}) {
  const poligonos = lista(desenho), p = caminho(poligonos, furos), { px, luz } = daqui(q), r = sorteDe(q, poligonos[0], cor), onde = caixa(poligonos);
  nosDois(q, (c) => {
    c.save(); c.globalCompositeOperation = "destination-out"; c.lineJoin = "round"; c.globalAlpha = 0.92;
    if (contorno + halo > 0) { c.lineWidth = 2 * (contorno + halo) * px; c.stroke(p); }
    c.restore();
  });
  if (contorno) for (const v of [...poligonos, ...furos]) {
    let area = 0;
    v.forEach(([a, b], i) => { const [c, d] = v[(i + 1) % v.length]; area += a * d - c * b; });
    linha(q, v, corContorno, contorno * 2 * px, { fechada: true, iluminado: (area > 0 ? 1 : -1) * (furos.includes(v) ? -1 : 1), pressao: 1.12 });
  }
  const aLuz = new Path2D(), aSombra = new Path2D(), [bx, by, bl, ba] = onde, m = 60 * px;
  aLuz.addPath(p, new DOMMatrix().translate(luz[0] * volume * px, luz[1] * volume * px));
  aSombra.rect(bx - m, by - m, bl + 2 * m, ba + 2 * m);
  aSombra.addPath(p, new DOMMatrix().translate(-luz[0] * volume * 0.7 * px, -luz[1] * volume * 0.7 * px));
  nosDois(q, (c, po) => {
    c.save(); c.globalCompositeOperation = "destination-out"; c.fill(p); c.restore();
    c.save(); c.clip(p);
    c.fillStyle = volume ? sombra : cor; c.globalAlpha = (po ? esfumado : base * 0.8) * q.forca; c.fill(p);
    if (volume) {
      if (!po) hachurar(q, onde, sombra, r, { angulo: angulo + 0.25, risco, pressao: cheio * 0.75 });
      c.clip(aLuz);
      c.save(); c.globalCompositeOperation = "destination-out"; c.globalAlpha = 0.85; c.fill(p); c.restore();
    }
    c.fillStyle = cor; c.globalAlpha = (po ? esfumado : base) * q.forca; c.fill(p);
    if (!po) hachurar(q, onde, cor, r, { angulo, risco, pressao: cheio });
    c.restore();
    if (volume && poligonos.length === 1 && !po) {   // luz raspada na borda iluminada
      c.save(); c.clip(p); c.clip(aSombra, "evenodd");
      hachurar(q, onde, brilho, r, { angulo: angulo - 0.2, risco: risco * 0.7, pressao: cheio * 0.8 }); c.restore();
    }
  });
}

// Mancha lisa e firme, para detalhe pequeno: olho, dente, elo.
export function mancha(q, desenho, cor, pressao = 1, furos = []) {
  const p = caminho(lista(desenho), furos);
  nosDois(q, (c, po) => {
    c.save(); c.globalCompositeOperation = "destination-out"; c.fill(p); c.globalCompositeOperation = "source-over";
    c.fillStyle = cor; c.globalAlpha = pressao * q.forca * (po ? 0.85 : 1); c.fill(p); c.restore();
  });
}

// Esfumado solto, com o dedo: uma nuvem de pó redonda.
export function esfumar(q, x, y, raio, cor, forca = 0.5, achata = 1) {
  const c = q.po, g = c.createRadialGradient(0, 0, 0, 0, 0, raio), [a, b, d] = numeros(cor);
  for (const [k, v] of [[0, 1], [0.35, 0.72], [0.7, 0.24], [1, 0]]) g.addColorStop(k, `rgba(${a},${b},${d},${v * forca * q.forca})`);
  c.save(); c.translate(x, y); c.scale(1, achata); c.fillStyle = g; c.fillRect(-raio, -raio, raio * 2, raio * 2); c.restore();
}

// Hachura solta dentro de uma forma, sem apagar o que está embaixo: sombra no chão, reflexo, faixa de luz.
export function hachura(q, desenho, cor, { pressao = 0.5, angulo = -0.4, risco = 14, vao = 0.9, esfumado = 0 } = {}) {
  const poligonos = lista(desenho), p = caminho(poligonos);
  if (esfumado) { q.po.save(); q.po.fillStyle = cor; q.po.globalAlpha = esfumado * q.forca; q.po.fill(p); q.po.restore(); }
  q.giz.save(); q.giz.clip(p); hachurar(q, caixa(poligonos), cor, sorteDe(q, poligonos[0], cor), { angulo, risco, pressao, vao }); q.giz.restore();
}

// ---------- Cenário ----------

export function ceu(q, { cor = q.paleta.ceu, ate = 1200, forca = 0.5 } = {}) {
  const g = q.po.createLinearGradient(0, 0, 0, ate), [a, b, c] = numeros(cor);
  g.addColorStop(0, `rgba(${a},${b},${c},${forca})`); g.addColorStop(1, `rgba(${a},${b},${c},${forca * 0.45})`);
  q.po.fillStyle = g; q.po.fillRect(0, 0, W, ate);
  hachura(q, [[0, 0], [W, 0], [W, ate], [0, ate]], cor, { pressao: forca * 0.62, angulo: -0.32, risco: 40, vao: 1.05 });
}

export function sol(q, x, y, raio, cor = q.paleta.sol) {
  esfumar(q, x, y, raio * 4.6, cor, 0.55);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * VOLTA + 0.08, longe = i % 2 ? 1.62 : 2.05;
    linha(q, [[x + Math.cos(a) * raio * 1.3, y + Math.sin(a) * raio * 1.3], [x + Math.cos(a) * raio * longe, y + Math.sin(a) * raio * longe]], i % 2 ? clara(cor, 0.4) : cor, i % 2 ? 8 : 12, { pressao: 0.85 });
  }
  forma(q, elipse(x, y, raio), cor, { volume: 12, sombra: mistura(cor, "#f2903c", 0.6), brilho: BRANCO, corContorno: BRANCO, risco: 14 });
}

export function lua(q, x, y, raio) {
  esfumar(q, x, y, raio * 3.4, q.paleta.noite, 0.75);
  for (const [k, p] of [[1.55, 0.35], [2.15, 0.2]]) linha(q, elipse(x, y, raio * k), clara(q.paleta.noite, 0.5), 9, { fechada: true, pressao: p });
  forma(q, elipse(x, y, raio), "#f3e6b8", { volume: 26, sombra: "#a99c86", brilho: BRANCO, corContorno: BRANCO, risco: 15 });
  for (const [a, b, r] of [[-0.33, -0.25, 0.18], [0.3, 0.12, 0.25], [-0.17, 0.44, 0.13]]) hachura(q, elipse(x + a * raio, y + b * raio, r * raio), "#8f8574", { pressao: 0.75, risco: 8, esfumado: 0.5 });
}

export function estrela(q, x, y, raio, cor = "#fff3b0") {
  esfumar(q, x, y, raio * 2.6, cor, 0.4);
  mancha(q, Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * VOLTA - Math.PI / 2, r = i % 2 ? raio * 0.42 : raio; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), cor, 0.95);
}

export function nuvem(q, x, y, largura, semente = 1, { cor = q.paleta.nuvem, sombra = q.paleta.nuvemSombra, cheio = 0.75 } = {}) {
  const r = sorteio(semente), n = 5, l = largura / 2, bolas = [tubo([[x - l * 0.78, y], [x + l * 0.78, y]], [l * 0.17, l * 0.17])];
  for (let i = 0; i < n; i++) {
    const k = (i / (n - 1)) * 2 - 1, alto = l * (0.2 + 0.24 * (1 - k * k) + r() * 0.08);
    bolas.push(elipse(x + k * l * 0.68, y - alto * 0.5, alto * 1.12, alto));
  }
  esfumar(q, x, y, l * 1.35, cor, 0.3, 0.55);
  forma(q, bolas, cor, { volume: 24, sombra, risco: 17, cheio, corContorno: BRANCO, halo: 0, angulo: -0.35 });
}

// Morro: 'topo' é a linha de cima, da esquerda para a direita. Quanto mais longe, menor deve ser q.forca.
export function morro(q, topo, cor, { ate = 1500, angulo = 0.5, risco = 22, contorno = 4, cheio = 0.7, volume = 26, suavizar = true } = {}) {
  const linhaDeCima = suavizar ? suave(topo, false) : topo;
  forma(q, [...linhaDeCima, [topo[topo.length - 1][0], ate], [topo[0][0], ate]], cor, { angulo, risco, cheio, volume, contorno, sombra: escura(cor, 0.4), halo: 2, esfumado: 0.46, base: 0.26 });
}

export function arvore(q, x, y, tamanho, cor = q.paleta.gramaEscura) {
  const t = tamanho;
  forma(q, tubo([[x, y], [x, y - t * 0.5]], [t * 0.055, t * 0.04]), "#a8764c", { contorno: 2, risco: 6, volume: 3, halo: 1 });
  forma(q, [elipse(x, y - t * 0.78, t * 0.27, t * 0.25), elipse(x - t * 0.19, y - t * 0.55, t * 0.2, t * 0.17), elipse(x + t * 0.2, y - t * 0.56, t * 0.21, t * 0.18)], cor, { contorno: 2.5, risco: 8, volume: t * 0.09, halo: 2 });
}

export function casa(q, x, y, l, { parede = "#f6ead2", telhado = "#e0705a" } = {}) {
  const m = l / 2, f = { contorno: 2, risco: 7, volume: 6, halo: 1 };
  forma(q, [[x - m, y], [x + m, y], [x + m, y - l * 0.6], [x - m, y - l * 0.6]], parede, f);
  forma(q, [[x - m * 1.25, y - l * 0.56], [x + m * 1.25, y - l * 0.56], [x, y - l * 1.12]], telhado, f);
  mancha(q, [[x - l * 0.09, y], [x + l * 0.11, y], [x + l * 0.11, y - l * 0.33], [x - l * 0.09, y - l * 0.33]], "#6a4a3c", 0.9);
}

export function tufo(q, x, y, tamanho, cor = q.paleta.grama, semente = 1) {
  const r = sorteio(semente);
  for (let i = 0; i < 6; i++) {
    const k = (i / 5) * 2 - 1, a = tamanho * (0.7 + r() * 0.5) * (1 - Math.abs(k) * 0.35);
    linha(q, suave([[x + k * tamanho * 0.22, y], [x + k * tamanho * 0.34, y - a * 0.6], [x + k * tamanho * 0.75, y - a]], false, 5), i % 2 ? cor : clara(cor, 0.35), 5, { pressao: 0.95, poeira: 0.06 });
  }
}

export function flor(q, x, y, tamanho, cor) {
  linha(q, suave([[x, y], [x + tamanho * 0.12, y - tamanho * 0.8], [x, y - tamanho * 1.5]], false, 5), q.paleta.grama, 5);
  mancha(q, Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * VOLTA - 1.57; return elipse(x + Math.cos(a) * tamanho * 0.32, y - tamanho * 1.6 + Math.sin(a) * tamanho * 0.32, tamanho * 0.25, tamanho * 0.25, 0, 14); }), cor, 0.92);
  mancha(q, elipse(x, y - tamanho * 1.6, tamanho * 0.17), "#f2a33c", 1);
}

export function pedra(q, x, y, r, cor = "#b9ae9c") {
  forma(q, suave([[x - r, y + r * 0.3], [x - r * 0.6, y - r * 0.6], [x + r * 0.3, y - r * 0.75], [x + r, y + r * 0.1], [x + r * 0.5, y + r * 0.6], [x - r * 0.5, y + r * 0.6]]), cor, { contorno: 2, risco: 5, volume: r * 0.4, halo: 2 });
}

// Onda do mar com crista de espuma. 'passo' é a distância entre as cristas.
export function onda(q, y, fase, cor, { altura = 60, passo = 460, ate = 1840 } = {}) {
  const crista = [];
  for (let x = -20; x <= W + 20; x += 10) {
    const k = ((((x + fase) / passo) % 1) + 1) % 1;   // sobe devagar e quebra depressa
    crista.push([x, y - altura * (k < 0.72 ? Math.pow(k / 0.72, 2.1) : Math.pow((1 - k) / 0.28, 1.7))]);
  }
  forma(q, [...crista, [W + 20, ate], [-20, ate]], cor, { angulo: 0.1, risco: 24, volume: 20, brilho: clara(cor, 0.6), contorno: 0, halo: 0, cheio: 0.6, base: 0.2, esfumado: 0.42 });
  linha(q, crista, BRANCO, 10, { pressao: 0.95 });
  linha(q, crista.map(([a, b]) => [a, b + 24]), clara(cor, 0.5), 7, { pressao: 0.62 });
  const r = sorteio(Math.round(y));
  for (let i = 0; i < 7; i++) { const x = r() * W, l = 60 + r() * 120, d = y + 40 + r() * 80; linha(q, suave([[x, d], [x + l / 2, d + 9], [x + l, d - 4]], false), clara(cor, 0.4), 5, { pressao: 0.55 }); }
}

// Estouro de giz em volta de um ponto. O meio fica livre para se ver o que bateu.
// 'livre' [de, até] é um pedaço da volta sem raios (em radianos), para não cobrir uma peça importante.
export function impacto(q, x, y, dentro, fora, { cores = ["#ffd23e", "#ff7a4d", BRANCO], livre = [0, 0], n = 16 } = {}) {
  esfumar(q, x, y, fora * 1.2, cores[0], 0.85);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * VOLTA + 0.12, longe = i % 2 ? dentro + (fora - dentro) * 0.55 : fora, l = i % 2 ? 0.1 : 0.17, volta = (a - livre[0] + VOLTA) % VOLTA;
    if (volta < livre[1] - livre[0]) continue;
    const ponto = (r, d) => [x + Math.cos(a + d) * r, y + Math.sin(a + d) * r];
    mancha(q, [ponto(dentro, -l), ponto(longe, 0), ponto(dentro, l)], cores[i % 2 ? 1 : 0], 0.95);
    if (!(i % 2)) linha(q, [ponto(dentro * 1.02, 0), ponto(dentro + (longe - dentro) * 0.6, 0)], cores[2], 6, { poeira: 0 });
  }
}

export function poeira(q, x, y, raio, cor = q.paleta.estrada) {
  esfumar(q, x, y, raio * 1.5, cor, 0.6);
  hachura(q, elipse(x, y, raio, raio * 0.8), cor, { pressao: 0.7, risco: 9, angulo: 0.6 });
  linha(q, Array.from({ length: 26 }, (_, i) => { const a = 2.6 + i * 0.24, r = raio * (1 - i * 0.026); return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85]; }), clara(cor, 0.6), 7, { pressao: 1 });
}

// ---------- Bicicleta (medidas em mm, ver bicicleta.js) ----------

const ACO = "#c3c8cc", ACO_ESCURO = "#7d848b", QUADRO = "#d9412f", COURO = "#8a5732";

export function engrenagem(q, dentes, { centro = [0, 0], gasto = 0, giro = 0, sentido = 1, cor = ACO, fundo = null, linhaCor = BRANCO } = {}) {
  const contorno = B.engrenagem(dentes, { centro, gasto, giro, sentido }), raio = B.raioDe(dentes);
  mancha(q, contorno, cor, 0.95, fundo ? [elipse(...centro, raio * fundo)] : []);
  linha(q, contorno, linhaCor, 2.4, { fechada: true, pressao: 1, poeira: 0 });
}

// Corrente elo por elo, com pinos. 'caminho' vem de bicicleta.js.
// 'grossa' engrossa os elos: use perto de 1,8 quando a corrente é o assunto da cena, para ela ser vista no celular.
export function corrente(q, caminhoDela, cor = "#fff4d8", grossa = 1, anda = 0) {
  const p = B.pinos(caminhoDela, B.PASSO, anda), elos = p.map((a, i) => [a, p[(i + 1) % p.length]]);
  const elo = ([a, b], h) => tubo([a, entre(a, b, 0.5), b], [h, h * 0.72, h]);
  mancha(q, elos.map((e) => elo(e, 7.6 * grossa)), CARVAO, 0.95);
  elos.forEach((e, i) => { if (i % 2) mancha(q, elo(e, 3.9 * grossa), mistura(cor, "#8d8468", 0.55)); });
  elos.forEach((e, i) => { if (!(i % 2)) mancha(q, elo(e, 5.4 * grossa), cor); });
  mancha(q, p.map(([a, b]) => elipse(a, b, 1.7 * grossa, 1.7 * grossa, 0, 8)), CARVAO, 0.9);
}

export function roda(q, [cx, cy], giro = 0, refletor = false) {
  const R = B.RODA;
  apagar(q, elipse(cx, cy, R), 0.85);
  for (let i = 0; i < 28; i++) {   // raios cruzados, presos na borda do cubo
    const a = giro + (i / 28) * VOLTA, s = a + (i % 2 ? 1.15 : -1.15);
    linha(q, [[cx + Math.cos(s) * 21, cy + Math.sin(s) * 21], [cx + Math.cos(a) * (R - 52), cy + Math.sin(a) * (R - 52)]], "#eef0ea", 2.6, { pressao: 0.8, poeira: 0 });
  }
  if (refletor) em(q, { x: cx, y: cy, giro }, () => mancha(q, tubo([[R - 128, -26], [R - 122, 0], [R - 128, 26]], [13, 15, 13]), "#ff9a3c"));   // mostra que a roda gira
  forma(q, elipse(cx, cy, R - 34, R - 34, 0, 90), "#efe9da", { furos: [elipse(cx, cy, R - 58, R - 58, 0, 90)], contorno: 0, halo: 1, volume: 4, risco: 6, sombra: "#9b958a" });
  forma(q, elipse(cx, cy, R - 4, R - 4, 0, 90), "#3a3d44", { furos: [elipse(cx, cy, R - 36, R - 36, 0, 90)], contorno: 2.2, corContorno: "#c9ccd0", halo: 3, volume: 5, risco: 7, cheio: 0.95, sombra: "#1b1d21", brilho: "#8b9098" });
  for (let i = 0; i < 64; i++) { const a = giro + (i / 64) * VOLTA; linha(q, [[cx + Math.cos(a) * (R - 13), cy + Math.sin(a) * (R - 13)], [cx + Math.cos(a + 0.02) * (R - 2), cy + Math.sin(a + 0.02) * (R - 2)]], "#a5a9af", 4, { pressao: 0.85, poeira: 0 }); }
  forma(q, elipse(cx, cy, 24), ACO, { contorno: 1.2, volume: 3, risco: 5, halo: 0 });
}

function pedivela(q, angulo, longe) {
  const p = B.pedal(angulo), cor = longe ? ACO_ESCURO : ACO, f = { contorno: 1.4, risco: 5, volume: 3, halo: 1 };
  forma(q, tubo([B.CENTRAL, p], [19, 13]), cor, f);
  forma(q, [mais(p, -50, -11), mais(p, 50, -11), mais(p, 50, 11), mais(p, -50, 11)], longe ? "#5d636b" : "#80878f", f);
}

const cano = (q, pontos, r, cor = QUADRO, extra = {}) => forma(q, tubo(pontos, r), cor, { contorno: 2.4, risco: 6, volume: 4, halo: 2, cheio: 0.95, corContorno: clara(cor, 0.65), sombra: escura(cor, 0.4), ...extra });

// Em movimento: { ...B.andar(mm, marcha), marcha }. Com 'anda', a corrente corre e as engrenagens giram junto.
// A bicicleta inteira, apontando para a direita. 'pula' levanta a corrente do cassete; 'gasto' é o desgaste dos dentes.
export function bicicleta(q, { pedala = 0.35, pula = 0, salto = 0, giro = 0.1, gasto = 0, corCorrente, grossa, anda = null, marcha = B.NO_CASSETE } = {}) {
  const viva = anda !== null, Q = B.QUADRO, fio = B.corrente({ dentes: marcha, pula, salto }), firme = { poeira: 0, pressao: 1 };
  pedivela(q, pedala + Math.PI, true);
  roda(q, B.EIXO_TRAS, giro, viva); roda(q, B.EIXO_FRENTE, giro + 0.4, viva);
  // cassete, da engrenagem maior (atrás) para a menor, e a corrente por cima
  B.CASSETE.dentes.forEach((n, i) => engrenagem(q, n, { gasto, sentido: -1, giro: i * 0.13 + (viva ? giro : 0), cor: i % 2 ? "#6f767e" : "#99a0a6", linhaCor: i % 2 ? "#b9bec2" : "#eef0ee" }));
  corrente(q, fio, corCorrente, grossa, anda || 0);
  // quadro: dois triângulos, garfo curvado para a frente
  cano(q, Q.apoioSelim, [9, 9]); cano(q, Q.baseCorrente, [10, 13]);
  cano(q, Q.canoteSelim, [13, 13], ACO);
  cano(q, Q.tuboInferior, [23, 23]); cano(q, Q.tuboSuperior, [18, 18]); cano(q, Q.tuboSelim, [19, 18]);
  cano(q, Q.garfo, [18, 14, 9]); cano(q, [Q.caixaAlta, Q.caixaBaixa], [24, 25]);
  for (const [a, b] of [[Q.caixaAlta, 25], [Q.caixaBaixa, 26]]) cano(q, [mais(a, -b, 4), mais(a, b, -4)], [6, 6], ACO, { contorno: 1 });
  linha(q, [[330, -372], [560, -412], [790, -452]], clara(QUADRO, 0.75), 5, firme);
  // freios de aro, com os cabos
  for (const [a, b] of [[[893, -334], [915, -262]], [[222, -322], [186, -262]]]) { cano(q, [a, b], [8, 8], ACO, { contorno: 1 }); cano(q, [b, mais(b, a[0] > 500 ? 16 : -16, -6)], [9, 9], "#4c5158", { contorno: 1 }); }
  linha(q, suave([[866, -590], [935, -560], [930, -430], [893, -336]], false), "#20242a", 6, { pressao: 1, poeira: 0 });
  linha(q, suave([[866, -590], [935, -560], [930, -430], [893, -336]], false), "#cfd3d6", 2.4, { pressao: 0.8, poeira: 0 });
  cano(q, Q.mesa, [14, 13, 13], "#4c5158"); cano(q, Q.guidao, [12, 12], ACO);
  linha(q, suave([[868, -590], [905, -566], [918, -528]], false), ACO, 9, firme);
  cano(q, [mais(Q.punho, 26, 8), mais(Q.punho, -34, -8)], [18, 18], COURO);
  forma(q, suave([[88, -604], [120, -628], [200, -616], [330, -612], [372, -598], [350, -586], [250, -574], [180, -556], [104, -568]]), COURO, { contorno: 3, volume: 6, risco: 8 });
  // coroa, corrente em volta dela e o câmbio com as duas roldanas
  engrenagem(q, B.COROA.dentes, { centro: B.CENTRAL, gasto, giro: viva ? pedala : 0, cor: "#8b9299", fundo: 0.76 });
  for (let i = 0; i < 5; i++) { const a = pedala + (i / 5) * VOLTA; cano(q, [B.CENTRAL, [B.CENTRAL[0] + Math.cos(a) * 58, B.CENTRAL[1] + Math.sin(a) * 58]], [11, 8], ACO_ESCURO, { contorno: 1, halo: 0 }); }
  const { guia, tensora } = B.ROLDANAS;
  cano(q, [[10, 22], [34, 56], guia.centro], [13, 14, 12], "#565c64", { contorno: 1.4 });
  cano(q, [guia.centro, tensora.centro], [13, 13], "#565c64", { contorno: 1.4 });
  for (const { centro } of [guia, tensora]) engrenagem(q, 11, { centro, cor: "#33373d", linhaCor: "#e6e8e6" });
  recortando(q, [[120, -90], [620, -90], [620, 240], [120, 240]], () => corrente(q, fio, corCorrente, grossa, anda || 0));
  recortando(q, [[-40, 62], [120, 62], [120, 240], [-40, 240]], () => corrente(q, fio, corCorrente, grossa, anda || 0));
  for (const { centro } of [guia, tensora]) mancha(q, elipse(...centro, 6), BRANCO);
  pedivela(q, pedala, false);
  forma(q, elipse(...B.CENTRAL, 20), ACO, { contorno: 1.4, volume: 3, risco: 5, halo: 0 });
  mancha(q, elipse(0, 0, 9), CARVAO); mancha(q, elipse(1030, 0, 9), CARVAO);
}

function recortando(q, poligono, desenha) {
  const p = caminho([poligono]);
  nosDois(q, (c) => { c.save(); c.clip(p); }); desenha(); nosDois(q, (c) => c.restore());
}

// ---------- Elenco ----------

export const ELENCO = {
  ciclista: { pele: "#d99a6c", cabelo: "#5a3522", camisa: "#1f7a8c", faixa: "#f6eccf", calca: "#26355e", curta: true, sapato: "#d8382c", chapeu: "capacete", corChapeu: "#f7c531" },
  mecanica: { pele: "#8d5a3b", cabelo: "#241c20", camisa: "#f3e6cc", calca: "#3d8b5f", macacao: true, sapato: "#7a4a2e", chapeu: "bandana", corChapeu: "#f08a3c" },
  menino: { pele: "#d99a74", cabelo: "#5a3522", camisa: "#f5b82e", calca: "#4d78b0", casaco: true, sapato: "#c9473f", chapeu: "capuz", corChapeu: "#f7bd35" },
  faroleiro: { pele: "#f0c3a0", cabelo: "#f7f3ec", camisa: "#4a72c4", calca: "#3a4470", casaco: true, sapato: "#5a4a48", chapeu: "quepe", corChapeu: "#3f62b0", barba: true },
};
// No quadro escuro, roupa escura precisa de um giz um pouco mais claro para aparecer.
const visivel = (cor) => { const [a, b, c] = numeros(cor); return a * 0.3 + b * 0.59 + c * 0.11 < 95 ? mistura(cor, "#8fb4ff", 0.16) : cor; };

// Rosto. Medidas para uma cabeça de raio 100. 'olhos' e 'meio' mudam entre a frente e o perfil.
function rosto(q, humor, pele, { olhos, meio, perfil }) {
  const traco = escura(pele, 0.78), firme = { pressao: 1, poeira: 0 }, sobrancelha = "#2e1c16";
  const sobe = { triste: [-2, 13], surpreso: [16, 16], feliz: [8, 5], assobio: [8, 5], aflito: [4, 24] }[humor];   // [ponta de fora, ponta de dentro]
  olhos.forEach((ox, i) => {
    const s = i ? 1 : -1, aperta = perfil && i ? 0.82 : 1;
    if (humor === "feliz" || humor === "assobio") linha(q, suave([[ox - 19 * aperta, 4], [ox, -17], [ox + 19 * aperta, 4]], false), traco, 9.5, firme);
    else {
      const [rx, ry, menina] = { triste: [16, 18, 9.5], surpreso: [23, 29, 8.5], aflito: [20, 23, 8] }[humor], desce = humor === "triste" ? 5 : 0;
      mancha(q, elipse(ox, -4, (rx + 3.5) * aperta, ry + 3.5), traco); mancha(q, elipse(ox, -4, rx * aperta, ry), "#ffffff");
      const px = ox + (perfil ? 4 : 0);
      mancha(q, elipse(px, -3 + desce, menina, menina * 1.15), "#15100f"); mancha(q, elipse(px + 3, -7 + desce, 3), "#ffffff");
      if (humor === "triste") mancha(q, [[ox - 21, -26], [ox + 21, -26], [ox + 21, s > 0 ? -7 : -15], [ox - 21, s > 0 ? -15 : -7]], pele, 0.95);
    }
    const y = humor === "surpreso" ? -37 : -29;
    linha(q, suave([[ox + s * 21 * aperta, y - sobe[0] + 6], [ox, y - (sobe[0] + sobe[1]) / 2 - 3], [ox - s * 19 * aperta, y - sobe[1] + 5]], false), sobrancelha, 9, firme);
  });
  esfumar(q, olhos[0] - 14, 33, 24, "#ff6f61", 0.75); esfumar(q, olhos[1] + (perfil ? 6 : 14), 33, perfil ? 17 : 24, "#ff6f61", 0.75);
  if (!perfil) {   // de perfil, o nariz é o próprio contorno
    linha(q, suave([[meio - 9, 20], [meio + 1, 27], [meio + 9, 19]], false), escura(pele, 0.45), 6.5, firme);
    linha(q, [[meio - 3, 12], [meio + 3, 13]], clara(pele, 0.75), 6, firme);
  }
  if (humor === "surpreso") {
    mancha(q, elipse(meio, 60, 20, 25), traco); mancha(q, elipse(meio, 60, 16, 21), "#5c1a20"); mancha(q, elipse(meio, 72, 11, 8), "#f07a70");
    mancha(q, [[meio - 11, 43], [meio + 11, 43], [meio + 9, 49], [meio - 9, 49]], "#ffffff");
  } else if (humor === "feliz") {
    const boca = suave([[meio - 34, 41], [meio, 45], [meio + 34, 41], [meio + 23, 68], [meio, 77], [meio - 23, 68]]);
    mancha(q, boca, "#5c1a20"); mancha(q, suave([[meio - 27, 45], [meio, 49], [meio + 27, 45], [meio + 21, 54], [meio, 57], [meio - 21, 54]]), "#ffffff"); mancha(q, elipse(meio, 69, 13, 6), "#f07a70");
    linha(q, boca, traco, 4, { ...firme, fechada: true });
  } else if (humor === "assobio") {   // biquinho
    mancha(q, elipse(meio + 14, 58, 17, 16), escura(pele, 0.42)); mancha(q, elipse(meio + 14, 58, 13, 12.5), "#d9756a"); mancha(q, elipse(meio + 16, 58, 6.5, 7.5), "#3a1216");
  } else if (humor === "aflito") {
    const boca = suave([[meio - 30, 62], [meio - 16, 47], [meio + 16, 47], [meio + 30, 62], [meio + 18, 71], [meio - 18, 71]]);
    mancha(q, boca, "#ffffff"); linha(q, boca, traco, 6, { ...firme, fechada: true });
    linha(q, [[meio - 25, 60], [meio + 25, 60]], traco, 3.5, firme); for (const d of [-12, 0, 12]) linha(q, [[meio + d, 49], [meio + d, 70]], traco, 3, firme);
  } else linha(q, suave([[meio - 22, 65], [meio, 52], [meio + 22, 65]], false), traco, 9, firme);
}

export function gota(q, x, y, t, giro = 0) {
  em(q, { x, y, escala: t / 20, giro }, () => forma(q, suave([[0, -26], [11, 0], [9, 13], [0, 18], [-9, 13], [-11, 0]]), "#8fd6f5", { contorno: 1.6, volume: 3, risco: 5, corContorno: BRANCO }));
}

// Cabeça com chapéu, centrada em (0,0), raio perto de 100. 'perfil' olha para a direita.
export function cabeca(q, quem, { humor = "feliz", perfil = false } = {}) {
  const { pele, cabelo, chapeu, corChapeu, barba } = ELENCO[quem], c = visivel(corChapeu), carne = { risco: 10, volume: 13, contorno: 3, sombra: mistura(pele, "#6e2f2a", 0.5), esfumado: 0.94, base: 0.7 };
  const pelo = { risco: 7, volume: 8, contorno: 2.5, corContorno: mistura(cabelo, "#d9a070", 0.55), brilho: mistura(cabelo, "#d9a070", 0.5), cheio: 0.95, esfumado: 0.95 };
  const firme = { pressao: 1, poeira: 0 };
  if (chapeu === "capuz") {
    forma(q, suave([[-124, 10], [-112, -76], [-54, -130], [8, -140], [72, -122], [118, -68], [124, 12], [100, 88], [40, 124], [-40, 124], [-100, 88]]), c, { volume: 20, risco: 14 });
    forma(q, elipse(0, 4, 103, 106), "#8a5210", { contorno: 0, halo: 0, volume: 0, risco: 9, cheio: 0.95, esfumado: 0.95 });
  }
  if (chapeu === "bandana") {
    forma(q, elipse(0, -138, 47, 44), cabelo, pelo); linha(q, suave([[-26, -150], [-4, -166], [24, -156]], false), mistura(cabelo, "#d9a070", 0.6), 5);
    forma(q, suave([[-104, 26], [-108, -40], [-70, -100], [0, -116], [70, -100], [108, -40], [104, 26], [80, 40], [-80, 40]]), cabelo, pelo);
  }
  if (chapeu === "capacete") forma(q, perfil ? suave([[-104, -30], [-108, 22], [-88, 62], [-50, 74], [-22, 40], [0, -40]]) : suave([[-102, -40], [-105, 26], [-84, 46], [84, 46], [105, 26], [102, -40]]), cabelo, pelo);
  if (chapeu === "quepe") forma(q, suave([[-100, -30], [-106, 20], [-86, 40], [86, 40], [106, 20], [100, -30]]), cabelo, { ...pelo, sombra: "#a9b4c8", corContorno: BRANCO });
  if (!perfil && chapeu !== "capuz") for (const s of [-1, 1]) forma(q, elipse(s * 94, 12, 17, 22), pele, { ...carne, volume: 5 });
  forma(q, perfil ? suave([[-78, -40], [-50, -88], [10, -98], [66, -84], [93, -36], [96, 6], [109, 17], [108, 28], [93, 36], [84, 66], [52, 95], [8, 98], [-42, 80], [-74, 34]])
    : suave([[-90, -20], [-70, -80], [0, -98], [70, -80], [90, -20], [84, 40], [52, 84], [0, 98], [-52, 84], [-84, 40]].map(([a, b]) => (chapeu === "capuz" ? [a * 0.96, b * 0.96] : [a, b]))), pele, carne);
  if (perfil) { forma(q, elipse(-48, 14, 18, 23, -0.15), pele, { ...carne, volume: 5 }); linha(q, suave([[-52, 4], [-42, 12], [-50, 24]], false), escura(pele, 0.5), 5, firme); }
  if (barba) {
    forma(q, suave([[-88, 6], [-70, 34], [-34, 36], [0, 30], [34, 36], [70, 34], [88, 6], [84, 66], [48, 112], [0, 126], [-48, 112], [-84, 66]]), "#fbf7ee", { ...pelo, volume: 14, sombra: "#a9b4c8", corContorno: BRANCO, brilho: BRANCO });
  }
  rosto(q, humor, pele, perfil ? { olhos: [20, 67], meio: 45, perfil } : { olhos: [-34, 34], meio: 0 });
  if (chapeu === "capacete") {
    const fita = { ...firme, pressao: 1 }, preto = "#23262d";
    const tiras = perfil ? [[[-20, -40], [-22, 30], [14, 92]], [[-68, -30], [-40, 46], [-21, 34]]] : [[[-84, -34], [-74, 46], [-16, 98]], [[84, -34], [74, 46], [16, 98]]];
    for (const t of tiras) { linha(q, suave(t, false), preto, 10, fita); linha(q, suave(t, false), "#8b93a0", 2.5, { ...fita, pressao: 0.7 }); }
    mancha(q, elipse(perfil ? 16 : 0, perfil ? 96 : 100, perfil ? 9 : 17, 7), preto);
    // casco: borda escura por baixo, cúpula amarela e aberturas compridas
    const casco = perfil ? [[-124, -28], [-116, -84], [-66, -134], [14, -146], [84, -118], [116, -60], [112, -50], [40, -58], [-30, -42], [-90, -14]]
      : [[-112, -34], [-106, -86], [-60, -136], [0, -148], [60, -136], [106, -86], [112, -34], [60, -60], [0, -64], [-60, -60]];
    forma(q, suave(casco.map(([a, b]) => [a, b + 9])), "#454a55", { contorno: 2, volume: 0, risco: 7, esfumado: 0.95 });
    forma(q, suave(casco), c, { volume: 17, risco: 11, cheio: 0.95, base: 0.7, esfumado: 0.92, sombra: "#c4801c", brilho: "#fff3b8", corContorno: "#fff1b0" });
    const fendas = perfil ? [[[-92, -58], [-70, -88], [-34, -106], 9], [[-22, -112], [16, -120], [54, -108], 9], [[-46, -62], [-14, -78], [24, -80], 10], [[46, -76], [70, -72], [92, -58], 9]]
      : [[[0, -130], [0, -104], [0, -74], 11], [[-40, -122], [-48, -98], [-48, -70], 10], [[40, -122], [48, -98], [48, -70], 10], [[-76, -98], [-84, -80], [-86, -60], 7], [[76, -98], [84, -80], [86, -60], 7]];
    for (const [a, b, d, r] of fendas) { const f = tubo([a, b, d], [r * 0.5, r, r * 0.6]); mancha(q, f, "#33343a"); linha(q, f, "#a86f14", 3, { ...firme, fechada: true }); }
  }
  if (chapeu === "bandana") {
    forma(q, suave([[-90, -36], [-78, -84], [0, -100], [78, -84], [90, -36], [58, -62], [0, -70], [-58, -62]]), cabelo, pelo);
    forma(q, suave([[-100, -52], [-60, -88], [0, -98], [60, -88], [100, -52], [94, -30], [52, -56], [0, -65], [-52, -56], [-94, -30]]), c, { volume: 7, risco: 8, contorno: 2.5 });
    for (const [a, b] of [[-62, -70], [-30, -80], [4, -83], [38, -78], [70, -64]]) mancha(q, elipse(a, b, 5), "#fff0d0");
    forma(q, [suave([[86, -56], [128, -88], [134, -58]]), suave([[90, -48], [130, -44], [116, -18]])], c, { volume: 5, risco: 7, contorno: 2.5 }); forma(q, elipse(92, -52, 13), c, { volume: 4, risco: 6, contorno: 2 });
  }
  if (chapeu === "capuz") forma(q, suave([[-108, -34], [-88, -96], [-20, -128], [50, -120], [104, -62], [112, -26], [66, -62], [0, -76], [-62, -62]]), c, { volume: 13, risco: 11, sombra: "#c4801c", brilho: "#fff3b8" });
  if (chapeu === "quepe") {
    forma(q, suave([[-112, -78], [-104, -120], [-40, -144], [40, -144], [104, -120], [112, -78], [60, -66], [-60, -66]]), c, { volume: 12, risco: 11 });
    forma(q, suave([[-92, -44], [-94, -78], [0, -88], [94, -78], [92, -44], [0, -58]]), escura(c, 0.35), { volume: 5, risco: 8, contorno: 2 });
    forma(q, suave([[-100, -38], [0, -58], [100, -38], [70, -26], [0, -36], [-70, -26]]), "#2b2f3c", { contorno: 2.5, volume: 4, risco: 6 });
    forma(q, elipse(0, -100, 15), "#f2c14e", { contorno: 2, volume: 4, risco: 5 });
  }
}

// Some com o contorno onde a manga encontra o corpo, para o braço nascer do ombro em vez de parecer colado.
function emendar(q, centro, raio, cor, { risco }) {
  forma(q, elipse(...centro, raio), cor, { contorno: 0, halo: 0, volume: 0, risco, base: 0.42, esfumado: 0.74 });
}

// Mão. 'aberta' mostra os dedos em leque; fechada segura um punho ou uma ferramenta. O braço chega de baixo (y positivo).
export function mao(q, pele, { aberta = true, lado = 1 } = {}) {
  const f = { contorno: 2.6, risco: 7, volume: 5, halo: 2, sombra: mistura(pele, "#6e2f2a", 0.5), esfumado: 0.94, base: 0.7 }, s = lado;
  if (aberta === "solta") return forma(q, [elipse(0, -14, 19, 23), tubo([[s * -12, -20], [s * -20, -34]], [8, 7]), tubo([[4, -28], [3, -46]], [14, 9])], pele, f);
  if (!aberta) {
    forma(q, elipse(0, -14, 25, 24), pele, f);
    for (let i = 0; i < 3; i++) linha(q, suave([[-10 + i * 11, -34], [-8 + i * 11, -22], [-10 + i * 11, -12]], false, 5), escura(pele, 0.5), 4, { pressao: 0.95, poeira: 0 });
    return undefined;
  }
  const dedos = [[-0.42, 39], [-0.14, 46], [0.14, 45], [0.42, 37]].map(([a, l]) => tubo([[Math.sin(a) * 17, -20 - Math.cos(a) * 12], [Math.sin(a) * (l + 12), -20 - Math.cos(a) * l]], [8.5, 7.5]));
  return forma(q, [elipse(0, -18, 25, 25), ...dedos, tubo([[s * -14, -10], [s * -40, -24]], [9, 7.5])], pele, f);
}

// De frente, em pé. A origem fica no chão, entre os pés; mede uns 650 de altura.
//   esq, dir: [ombro, cotovelo] de cada braço da imagem (0 = para baixo, 1.57 = para o lado, 2.2 = em V no alto)
//   segura: { esq: () => ..., dir: () => ... } desenha um objeto na mão, com o braço chegando de baixo
export function pessoa(q, quem, { x = 0, y = 0, escala = 1, humor = "feliz", esq = [0.25, 0.1], dir = [0.25, 0.1], inclina = 0, cabecaGira = 0, pernas = true, segura = {}, espelha = false } = {}) {
  const e = ELENCO[quem], camisa = visivel(e.camisa), calca = visivel(e.calca), pano = { risco: 12, volume: 13, contorno: 3.4, esfumado: 0.8, base: 0.48 };
  const pele = { risco: 9, volume: 8, contorno: 3, sombra: mistura(e.pele, "#6e2f2a", 0.5), esfumado: 0.94, base: 0.7 };
  em(q, { x, y, escala, espelha }, () => {
    if (pernas) for (const s of [-1, 1]) {
      if (e.curta) { forma(q, tubo([[s * 38, -190], [s * 42, -100], [s * 43, -34]], [30, 27, 21]), e.pele, pele); forma(q, tubo([[s * 43, -56], [s * 43, -30]], [23, 23]), "#f3ecdc", { ...pele, volume: 5, sombra: "#a5a9b4" }); }
      forma(q, tubo([[s * 36, -212], [s * 41, e.curta ? -160 : -46]], [42, e.curta ? 39 : 33]), calca, pano);
      forma(q, suave([[s * 16, -34], [s * 40, -48], [s * 68, -34], [s * 92, -12], [s * 90, 0], [s * 14, 0]]), e.sapato, { ...pano, volume: 7 });
      mancha(q, tubo([[s * 18, 0], [s * 88, 0]], [6, 6]), "#f3ecdc");
    }
    em(q, { y: -205, giro: inclina }, () => em(q, { y: 205 }, () => {
      const desce = e.casaco ? -168 : -196;
      forma(q, tubo([[0, -400], [0, -372]], [27, 30]), e.pele, pele);
      forma(q, suave([[-44, -392], [0, -384], [44, -392], [84, -366], [82, -280], [e.casaco ? 96 : 80, desce], [0, desce + 7], [e.casaco ? -96 : -80, desce], [-82, -280], [-84, -366]]), camisa, { ...pano, volume: 17 });
      if (e.faixa) mancha(q, suave([[-83, -330], [0, -322], [83, -330], [82, -292], [0, -284], [-82, -292]]), e.faixa, 0.9);
      if (e.macacao) {
        for (const s of [-1, 1]) forma(q, tubo([[s * 30, -386], [s * 36, -318]], [11, 11]), calca, { ...pano, risco: 7, volume: 4 });
        forma(q, suave([[-54, -326], [0, -322], [54, -326], [62, -262], [86, -236], [84, -184], [0, -176], [-84, -184], [-86, -236], [-62, -262]]), calca, pano);
        const bolso = suave([[-28, -296], [28, -296], [25, -256], [0, -248], [-25, -256]]);
        linha(q, bolso, clara(calca, 0.6), 5, { fechada: true }); for (const s of [-1, 1]) mancha(q, elipse(s * 42, -314, 8), "#ffe08a");
      }
      if (e.casaco) { linha(q, [[0, -380], [0, desce + 4]], escura(camisa, 0.5), 7); for (const by of [-340, -290, -240]) forma(q, elipse(20, by, 9), "#f7d873", { contorno: 1.5, volume: 3, risco: 5, halo: 1 }); }
      em(q, { y: -500, giro: cabecaGira }, () => cabeca(q, quem, { humor }));
      for (const [nome, s, [ombro, cotovelo]] of [["esq", -1, esq], ["dir", 1, dir]]) {
        const de = [s * 66, -360], rumo = (a, p, l) => [p[0] + s * Math.sin(a) * l, p[1] + Math.cos(a) * l], meio = rumo(ombro, de, 88), fim = rumo(ombro + cotovelo, meio, 80), a2 = ombro + cotovelo;
        const naMao = { x: fim[0], y: fim[1], giro: Math.PI - s * a2 };
        const alto = Math.cos(a2) < 0.45;
        if (!e.casaco) forma(q, tubo([de, meio, fim], [25, 23, 17]), e.pele, pele);
        forma(q, tubo(e.casaco ? [de, meio, entre(meio, fim, 0.86)] : [de, entre(de, meio, 0.7)], e.casaco ? [32, 30, 27] : [33, 32]), camisa, { ...pano, volume: 9 });
        emendar(q, [s * 68, -352], 27, camisa, pano);
        if (segura[nome]) em(q, naMao, () => segura[nome]());
        em(q, naMao, () => mao(q, e.pele, { aberta: segura[nome] ? false : alto ? true : "solta", lado: s }));
      }
    }));
  });
}

// O ciclista de lado, em cima da bicicleta, nas medidas dela (mm). Use dentro de em(q, { escala: 0.5 ... }).
//   levanta: corpo fora do selim; pes: [perto, longe], null = no pedal; giroPe: giro de cada pé
export function pedalando(q, { humor = "feliz", pedala = 0.35, levanta = [0, 0], pes = [null, null], giroPe = [0, 0], cabecaGira = 0, bike = {} } = {}) {
  const e = ELENCO.ciclista, p = B.ciclista({ pedala, levanta, pes }), camisa = visivel(e.camisa), calca = visivel(e.calca);
  const pano = { risco: 11, volume: 11, contorno: 3.2, esfumado: 0.8, base: 0.48 }, pele = { risco: 8, volume: 8, contorno: 3, sombra: mistura(e.pele, "#6e2f2a", 0.5), esfumado: 0.94, base: 0.7 };
  const perna = ({ quadril, joelho, pe }, longe, giro) => {
    const tom = (c) => (longe ? escura(c, 0.34) : c);
    forma(q, tubo([quadril, joelho, pe], [70, 57, 33]), tom(e.pele), pele);
    forma(q, tubo([entre(pe, joelho, 0.2), entre(pe, joelho, 0.02)], [41, 39]), tom("#f3ecdc"), { ...pele, volume: 5, sombra: "#a5a9b4" });
    forma(q, tubo([quadril, entre(quadril, joelho, 0.74)], [96, 78]), tom(calca), pano);
    em(q, { x: pe[0], y: pe[1], giro }, () => {
      forma(q, suave([[-56, 6], [-60, -30], [-34, -48], [8, -44], [44, -22], [96, -12], [112, 8], [60, 12], [0, 12]]), tom(e.sapato), { ...pano, volume: 6, risco: 7 });
      mancha(q, tubo([[-52, 13], [104, 13]], [8, 8]), tom("#f6efdf"));
      for (const d of [6, 24, 42]) linha(q, [[d, -36 + d * 0.3], [d + 13, -24 + d * 0.3]], tom("#ffffff"), 6, { pressao: 1, poeira: 0 });
    });
  };
  const braco = (dx, longe) => {
    const [o, c, m] = [p.braco.ombro, p.braco.cotovelo, p.braco.mao].map((v) => mais(v, dx, longe ? -8 : 0)), tom = (v) => (longe ? escura(v, 0.34) : v);
    forma(q, tubo([o, c, m], [47, 41, 29]), tom(e.pele), pele);
    forma(q, tubo([o, entre(o, c, 0.62)], [63, 58]), tom(camisa), { ...pano, volume: 8 });
    if (!longe) emendar(q, mais(o, -16, 14), 62, camisa, pano);
    forma(q, [elipse(m[0], m[1] - 4, 39, 32, 0.2)], tom(e.pele), { ...pele, volume: 5 });
    if (!longe) for (let i = 0; i < 4; i++) forma(q, tubo([[m[0] - 24 + i * 17, m[1] - 22], [m[0] - 28 + i * 17, m[1] + 24]], [10, 9]), e.pele, { ...pele, contorno: 1.4, volume: 2, risco: 5, halo: 0 });
  };
  q.presa = bike.anda == null ? 0 : 1;
  perna(p.pernas[1], true, giroPe[1]); braco(44, true);
  bicicleta(q, { pedala, ...bike });
  const { quadril: h, ombro: o } = p, meio = mais(entre(h, o, 0.5), -26, -14);
  forma(q, tubo([o, entre(o, p.cabeca, 0.5)], [52, 50]), e.pele, pele);
  perna(p.pernas[0], false, giroPe[0]);
  forma(q, tubo([mais(h, -8, -34), meio, o], [100, 112, 84]), camisa, { ...pano, volume: 15 });
  const a = Math.atan2(o[1] - meio[1], o[0] - meio[0]), faixa = (k, l) => { const c = entre(meio, o, k); return [[c[0] + Math.sin(a) * l, c[1] - Math.cos(a) * l], c, [c[0] - Math.sin(a) * l, c[1] + Math.cos(a) * l]]; };
  mancha(q, [...faixa(0.2, 104), ...faixa(0.52, 97).reverse()], e.faixa, 0.9);
  em(q, { x: p.cabeca[0], y: p.cabeca[1], escala: p.raioCabeca / 100, giro: cabecaGira }, () => cabeca(q, "ciclista", { humor, perfil: true }));
  braco(0, false);
  q.presa = 0;
}
