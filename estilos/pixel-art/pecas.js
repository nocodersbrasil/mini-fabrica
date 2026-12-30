// Pixel art de verdade: tudo é pintado numa grade de 216 x 384 e só no fim cresce 5 vezes.
// Cada quadradinho guarda o NÚMERO de uma cor da paleta. Não existe cor misturada nem borda suave.
import { LARGURA, ALTURA, sorteio, tela } from "/estilos/comum/base.js";
import * as B from "/estilos/comum/bicicleta.js";

export const PIXEL = 5, L = LARGURA / PIXEL, A = ALTURA / PIXEL;

// ---------- 1. Paleta ----------
// Cabem até 48 cores por imagem: por isso alguns tons de cenário são repetidos de propósito.
// Cada rampa vai do contorno (0) à luz (3 ou mais). A sombra puxa para o frio e a luz para o quente.
const ELENCO = {
  tinta: ["#1d1b33"],
  amarelo: [null, "#d98a1f", "#f7c531", "#ffee8c"],
  pele: [null, "#b56a55", "#d99a6c", "#f6c591"],
  peleM: [null, "#603442", "#8d5a3b", "#bb8050"],
  castanho: ["#3b2233", "#6b3a35", "#9c5f40"],
  petroleo: ["#1f2650", "#17597a", "#1f7a8c", "#52b5ab"],
  marinho: [null, "#1f2650", "#26355e", "#4a639c"],
  vermelho: ["#5c1a35", "#a12638", "#d9412f", "#f7825a"],
  creme: [null, "#bfaeb4", "#f3e6cc", "#fffaf0"],
  metal: [null, "#454c68", "#8790a9", "#d3dbe2"],
  laranja: [null, "#b5532f", "#f08a3c", "#ffbe6b"],
  verde: ["#173d3f", "#2a6650", "#3d8b5f", "#74b86f"],
};

const CENARIOS = {
  aventura: {
    ceu: ["#2f6fc4", "#4a94dc", "#74b8ec", "#a6daf3", "#e2f5e6"], nuvem: [null, "#a9c8ea", "#e4f1f7", "#fffaf0"],
    astro: [null, "#ffd865", "#ffee8c", "#fffaf0"], longe: [null, "#5d8fbd", "#7eb2cf", "#a6daf3"],
    meio: ["#256a70", "#3a8a78", "#5cad78", "#a0d47e"], grama: ["#1c5550", "#33864f", "#74bb4c", "#cdea6c"],
    terra: ["#5a3340", "#96573f", "#d09056", "#f2c884"],
  },
  // O mesmo dia, depois que a noite cai: para cenas noturnas, como a do farol.
  "aventura-noite": {
    ceu: ["#101c4a", "#18306c", "#234a90", "#3468b0", "#5a93cc"], nuvem: [null, "#18306c", "#2e4380", "#5c7dba"],
    astro: [null, "#c9b98e", "#f3e6b8", "#fffaf0"], longe: [null, "#1a2c62", "#234a90", "#3468b0"],
    grama: ["#0f2a3c", "#1c5550", "#33864f", "#74bb4c"], terra: ["#1d1b33", "#34304f", "#54506f", "#837f96"],
    mar: ["#101c4a", "#123560", "#1b5686", "#3489ab", "#8fd6d2"], facho: [null, "#5c7f9e", "#b8b384", "#f8e59c"],
    banho: ["#3a5fc0", 0.04],
  },
  entardecer: {
    ceu: ["#4b2a6b", "#8a3a7a", "#d0566f", "#f58a5e", "#ffd07a"], nuvem: [null, "#8a3a7a", "#e06f72", "#ffd07a"],
    astro: [null, "#ffb648", "#ffe07a", "#fff6c9"], longe: [null, "#74407e", "#a35284", "#e06f72"],
    meio: ["#3f2148", "#514060", "#874668", "#d98060"], grama: ["#2b2348", "#514060", "#947050", "#efb45c"],
    terra: ["#3f2148", "#7a3850", "#bd6850", "#ffb366"],
    mar: ["#2a1540", "#4c2460", "#823c74", "#cf667a", "#ffc08a"], facho: [null, "#e58a64", "#ffc46a", "#fff0a8"],
    banho: ["#ff6a3c", 0.13], contraluz: "#ffb65c",
  },
  neon: {
    ceu: ["#0d0b2b", "#1b1250", "#33197a", "#5b259c", "#a136b0"], nuvem: [null, "#1b1250", "#3a2c98", "#e04cc0"],
    astro: [null, "#d43fa8", "#ff7cc8", "#ffd3ee"], longe: [null, "#1b1250", "#3a2c98", "#7a48d8"],
    meio: ["#150e36", "#18205c", "#22408a", "#2fc4dc"], grama: ["#0b0f35", "#142c5a", "#1b6480", "#35f0d0"],
    terra: ["#150e36", "#2e1c5c", "#543490", "#ff5fc4"],
    mar: ["#0b0830", "#1b1250", "#28309a", "#2f86d8", "#5ff5e6"], facho: [null, "#7a4ab0", "#e09a90", "#fff09c"],
    banho: ["#5a3bd0", 0.1], contraluz: "#ff5fc4",
  },
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// 'noite' só muda a cor "aventura": as outras duas já têm a própria hora do dia.
function paleta(cor, noite) {
  const nome = cor || "aventura", cenario = CENARIOS[noite && CENARIOS[nome + "-noite"] ? nome + "-noite" : nome];
  if (!cenario) throw new Error(`A cor "${cor}" não existe em Pixel art.`);
  const { banho = ["#000000", 0], contraluz, ...rampas } = cenario;
  const cores = [[0, 0, 0]], nomes = [""], numero = {}, luzDoBanho = rgb(banho[0]);
  const guarda = (rampa, tons, forca) => tons.forEach((hex, tom) => {
    if (!hex) return;
    numero[`${rampa}.${tom}`] = cores.length;
    nomes.push(`${rampa}.${tom}`);
    cores.push(rgb(hex).map((v, i) => Math.round(v + (luzDoBanho[i] - v) * forca)));
  });
  for (const [rampa, tons] of Object.entries(ELENCO)) guarda(rampa, tons, banho[1]);
  for (const [rampa, tons] of Object.entries(rampas)) guarda(rampa, tons, 0);
  if (contraluz) guarda("contraluz", [contraluz], 0);
  return { cores, nomes, numero, contraluz: Boolean(contraluz) };
}

// ---------- 2. Formas: dizem se um ponto está dentro delas ----------
const forma = (caixa, dentro) => ({ caixa, dentro });
export const elipse = (cx, cy, rx, ry = rx) => forma([cx - rx, cy - ry, cx + rx, cy + ry], (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);

export function poligono(pontos) {
  const xs = pontos.map((p) => p[0]), ys = pontos.map((p) => p[1]);
  return forma([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], (x, y) => {
    let dentro = false;
    for (let i = 0, j = pontos.length - 1; i < pontos.length; j = i++) {
      const [ax, ay] = pontos[i], [bx, by] = pontos[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) dentro = !dentro;
    }
    return dentro;
  });
}

// Tubo de ponta redonda, que pode afinar: serve para braço, perna, cano do quadro e folha de capim.
export function tubo(a, b, ra, rb = ra) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d2 = dx * dx + dy * dy || 1;
  const caixa = [Math.min(a[0] - ra, b[0] - rb), Math.min(a[1] - ra, b[1] - rb), Math.max(a[0] + ra, b[0] + rb), Math.max(a[1] + ra, b[1] + rb)];
  return forma(caixa, (x, y) => {
    const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / d2)), r = ra + (rb - ra) * k;
    return (x - a[0] - dx * k) ** 2 + (y - a[1] - dy * k) ** 2 <= r * r;
  });
}

export function junta(...formas) {
  const c = formas.map((f) => f.caixa);
  return forma([0, 1, 2, 3].map((i) => Math[i < 2 ? "min" : "max"](...c.map((k) => k[i]))), (x, y) => formas.some((f) => f.dentro(x, y)));
}
export const corta = (f, regra) => forma(f.caixa, (x, y) => f.dentro(x, y) && regra(x, y));
export const caminho = (pontos, ra, rb = ra) => junta(...pontos.slice(1).map((p, i) => {
  const n = pontos.length - 1;
  return tubo(pontos[i], p, ra + ((rb - ra) * i) / n, ra + ((rb - ra) * (i + 1)) / n);
}));

// ---------- 3. Pintor ----------
const PONTILHADO = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const pontilha = (x, y) => PONTILHADO[(y & 3) * 4 + (x & 3)];

// Letras usadas nos desenhos feitos à mão. 1, 2 e 3 são os tons da pele de quem está sendo desenhado.
const LETRAS = {
  k: "tinta.0", w: "creme.3", c: "creme.2", C: "creme.1", y: "amarelo.2", Y: "amarelo.3", o: "amarelo.1",
  r: "vermelho.2", R: "vermelho.1", V: "vermelho.0", p: "vermelho.3", b: "castanho.1", B: "castanho.2", K: "castanho.0",
  n: "metal.1", m: "metal.2", M: "metal.3", g: "grama.3", G: "grama.2", h: "grama.1", H: "grama.0",
};
// Cor do contorno de cada material: um escuro da mesma família, nunca preto em tudo.
const CONTORNOS = {
  amarelo: "castanho.1", pele: "castanho.1", peleM: "castanho.0", laranja: "castanho.1", creme: "metal.1",
  metal: "tinta.0", marinho: "tinta.0", tinta: "tinta.0", castanho: "castanho.0", nuvem: "nuvem.1", astro: "astro.1", facho: "facho.1", contraluz: "tinta.0",
};

class Pintor {
  constructor(cores, luz) {
    this.cores = cores;
    this.luz = luz;   // para onde fica a luz
    this.grade = new Uint8Array(L * A);
  }

  camada() { return new Pintor(this.cores, this.luz); }

  numero(cor) {
    const n = this.cores.numero[cor];
    if (!n) throw new Error(`Cor fora da paleta: ${cor}`);
    return n;
  }

  ponto(x, y, cor) {
    x = Math.floor(x); y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < L && y < A) this.grade[y * L + x] = typeof cor === "number" ? cor : this.numero(cor);
  }

  // cor "vermelho.2" pinta liso; "vermelho" pinta com volume: 'claro' e 'sombra' são as larguras, em pixels.
  // Também aceita uma função (x, y, tom) que devolve o nome da cor.
  pinta({ caixa, dentro }, cor, { claro = 0, sombra = 0, luz = this.luz } = {}) {
    const [x0, y0, x1, y1] = [Math.max(0, Math.floor(caixa[0])), Math.max(0, Math.floor(caixa[1])), Math.min(L - 1, Math.ceil(caixa[2])), Math.min(A - 1, Math.ceil(caixa[3]))];
    const escolhe = typeof cor === "function" ? cor : cor.includes(".") ? () => cor : (x, y, tom) => `${cor}.${tom}`;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      if (!dentro(px, py)) continue;
      let tom = 2;
      if (sombra && !dentro(px - luz[0] * sombra, py - luz[1] * sombra)) tom = 1;
      else if (claro && !dentro(px + luz[0] * claro, py + luz[1] * claro)) tom = 3;
      const nome = escolhe(x, y, tom);
      if (nome) this.grade[y * L + x] = this.numero(nome);
    }
    return this;
  }

  // Passagem de uma cor para outra em pontilhado. quanto(x, y) vai de 0 (primeira cor) a 1 (última).
  degrade({ caixa, dentro }, lista, quanto, faixa = 0.5) {
    const n = lista.map((c) => this.numero(c)), ultimo = n.length - 1;
    for (let y = Math.max(0, Math.floor(caixa[1])); y < Math.min(A, caixa[3]); y++) for (let x = Math.max(0, Math.floor(caixa[0])); x < Math.min(L, caixa[2]); x++) {
      if (!dentro(x + 0.5, y + 0.5)) continue;
      const v = Math.max(0, Math.min(ultimo, quanto(x, y) * ultimo)), i = Math.min(ultimo - 1, Math.floor(v));
      this.grade[y * L + x] = n[i + ((v - i - 0.5) / faixa + 0.5 > pontilha(x, y) ? 1 : 0)];
    }
  }

  // Desenho feito à mão: cada letra é um pixel.
  mapa(linhas, x, y, { letras = {}, espelha = false } = {}) {
    linhas.forEach((linha, j) => [...linha].forEach((letra, i) => {
      if (letra !== "." && letra !== " ") this.ponto(x + (espelha ? linha.length - 1 - i : i), y + j, letras[letra] || LETRAS[letra]);
    }));
    return this;
  }

  // Linha de 1 pixel, sem degrau dobrado.
  linha(a, b, cor) {
    const n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (let i = 0; i <= n; i++) this.ponto(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, cor);
  }

  // Contorno de 1 pixel em volta do que está nesta camada, na cor escura de cada material.
  contorno() {
    const antes = this.grade.slice(), { nomes, numero } = this.cores;
    for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
      const i = y * L + x;
      if (antes[i]) continue;
      const vizinho = (y > 0 && antes[i - L]) || (x > 0 && antes[i - 1]) || (x < L - 1 && antes[i + 1]) || (y < A - 1 && antes[i + L]);
      if (!vizinho) continue;
      const rampa = nomes[vizinho].split(".")[0];
      this.grade[i] = numero[CONTORNOS[rampa] || `${rampa}.0`];
    }
    return this;
  }

  // No pôr do sol e na noite neon, a borda virada para a luz acende.
  contraluz([dx, dy] = [Math.sign(this.luz[0]), 0]) {
    if (!this.cores.contraluz) return this;
    const antes = this.grade.slice(), n = this.numero("contraluz.0");
    for (let y = 1; y < A - 1; y++) for (let x = 1; x < L - 1; x++) if (antes[y * L + x] && !antes[(y + dy) * L + x + dx]) this.grade[y * L + x] = n;
    return this;
  }

  cola(camada) {
    for (let i = 0; i < this.grade.length; i++) if (camada.grade[i]) this.grade[i] = camada.grade[i];
    return this;
  }

  // Pinta numa camada à parte, põe contorno e cola aqui.
  peca(desenha, { contorno = true } = {}) {
    const c = this.camada();
    desenha(c);
    return this.cola(contorno ? c.contorno() : c);
  }

  // Luz de um facho: o céu vira cor de facho e o chão sobe um tom. O elenco não muda, a não ser que o facho cubra tudo.
  // forca(x, y) vai de 0 a 1, em pontilhado.
  ilumina({ caixa, dentro }, nivel, forca = () => 1, cobre = false) {
    const { nomes, numero } = this.cores;
    for (let y = Math.max(0, Math.floor(caixa[1])); y < Math.min(A, caixa[3]); y++) for (let x = Math.max(0, Math.floor(caixa[0])); x < Math.min(L, caixa[2]); x++) {
      if (!dentro(x + 0.5, y + 0.5) || forca(x, y) <= pontilha(x, y)) continue;
      const i = y * L + x, [rampa, tom] = nomes[this.grade[i]].split(".");
      if (!cobre && (rampa in ELENCO || rampa === "contraluz")) continue;
      const novo = cobre || ["ceu", "nuvem", "facho", "astro"].includes(rampa) ? `facho.${rampa === "facho" ? Math.max(tom, nivel) : nivel}` : `${rampa}.${+tom + 1}`;
      if (numero[novo]) this.grade[i] = numero[novo];
    }
  }

  // Leva a grade para a imagem final, sem suavizar.
  mostra(x) {
    const pequena = tela(L, A), p = pequena.getContext("2d"), imagem = p.createImageData(L, A);
    this.grade.forEach((n, i) => imagem.data.set([...this.cores.cores[n], 255], i * 4));
    p.putImageData(imagem, 0, 0);
    x.imageSmoothingEnabled = false;
    x.drawImage(pequena, 0, 0, L, A, 0, 0, LARGURA, ALTURA);
  }
}

export const novaTela = (cor, { noite = false, luz = [0.7, -0.7] } = {}) => new Pintor(paleta(cor, noite), luz);

// ---------- 4. Cenário ----------
export const TUDO = forma([0, 0, L, A], () => true);

export function nuvem(t, x, y, largura, semente = 1, rampa = "nuvem") {
  const s = sorteio(semente), n = Math.max(3, Math.round(largura / 11)), gomos = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, meio = 1 - Math.abs(u - 0.5) * 1.5;
    const r = largura * (0.09 + 0.12 * meio + 0.04 * s());
    gomos.push([x + (u - 0.5) * largura * 0.86, y - r * (0.35 + 0.55 * meio), r]);
  }
  const chata = (f) => corta(f, (px, py) => py < y);
  const passada = (encolhe, desloca, tom) => t.pinta(chata(junta(...gomos.map(([a, b, r]) => elipse(a + t.luz[0] * r * desloca, b + t.luz[1] * r * desloca, Math.max(1, r * encolhe))))), `${rampa}.${tom}`);
  passada(1, 0, 1); passada(0.82, 0.2, 2); passada(0.5, 0.52, 3);
}

// Montanhas de duas faces: a virada para a luz é clara. picos = [[x, y, largura], ...]
export function montanhas(t, picos, base, rampa = "longe") {
  for (const [px, py, larg] of picos) {
    const alto = base - py;
    t.pinta(poligono([[px, py], [px + larg / 2, base], [px - larg / 2, base]]), (x, y) => {
      const quina = px + Math.round(Math.sin((y - py) * 0.42) * 2.4 + Math.sin((y - py) * 0.17) * 3), lado = (x - quina) * Math.sign(t.luz[0]);
      const altura = (y - py) / alto;
      if (lado > 0) return altura < 0.34 + 0.07 * Math.sin(x * 0.9) ? `${rampa}.3` : `${rampa}.2`;
      return lado > -3 && altura > 0.3 && altura < 0.6 ? `${rampa}.2` : `${rampa}.1`;
    });
  }
}

// Morro ou barranco: altura(x) devolve o y do topo. 'funda' é quanto a luz entra antes de escurecer.
export function morro(t, altura, rampa, { funda = 40, escuro = 1, claro = 2 } = {}) {
  for (let x = 0; x < L; x++) {
    const topo = Math.round(altura(x)), rampaLuz = (altura(x + 3) - altura(x - 3)) * Math.sign(t.luz[0]) * 0.06;
    for (let y = Math.max(0, topo); y < A; y++) {
      const d = y - topo, v = d / funda - rampaLuz + 0.1;
      let tom = d < 1 ? 3 : v > pontilha(x, y) * 0.55 + 0.35 ? claro - 1 : claro;
      if (d >= 1 && v > pontilha(x, y) * 0.6 + 1.2) tom = claro - 2;
      t.ponto(x, y, `${rampa}.${d < 1 ? 3 : Math.max(escuro, tom)}`);
    }
  }
}

export function arvore(t, x, y, tamanho, rampa = "meio") {
  const r = tamanho / 2;
  t.pinta(tubo([x, y], [x, y - r], Math.max(0.8, r * 0.14)), "castanho.0");
  const copa = [[-0.55, -1.0, 0.62], [0.55, -1.05, 0.6], [0, -1.55, 0.72]];
  for (const [tom, enc, des] of [[0, 1.12, 0], [1, 0.95, 0.06], [2, 0.66, 0.26], [3, 0.3, 0.55]])
    t.pinta(junta(...copa.map(([a, b, k]) => elipse(x + a * r + t.luz[0] * des * r * k, y + b * r + t.luz[1] * des * r * k, k * r * enc))), `${rampa}.${tom}`);
}

export function moita(t, x, y, largura, semente = 3, rampa = "grama") {
  const s = sorteio(semente), n = Math.max(3, Math.round(largura / 8));
  const gomos = Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n, r = largura * (0.12 + 0.08 * (1 - Math.abs(u - 0.5) * 2) + 0.04 * s());
    return [x + (u - 0.5) * largura * 0.8, y - r * (0.5 + 0.9 * (1 - Math.abs(u - 0.5) * 2)), r];
  });
  for (const [tom, enc, des] of [[0, 1, 0], [1, 0.84, 0.12], [2, 0.56, 0.34], [3, 0.22, 0.7]])
    t.pinta(corta(junta(...gomos.map(([a, b, r]) => elipse(a + t.luz[0] * r * des, b + t.luz[1] * r * des, r * enc))), (px, py) => py < y + 1), `${rampa}.${tom}`);
}

export function pedra(t, x, y, r) {
  t.peca((c) => c.pinta(corta(junta(elipse(x, y, r, r * 0.8), elipse(x + r * 0.7, y + r * 0.1, r * 0.6, r * 0.5)), (px, py) => py < y + r * 0.45), "metal", { claro: r * 0.32, sombra: r * 0.5 }));
}

export function capim(t, x, y, altura, curva, cor) {
  const pontos = [0, 0.25, 0.5, 0.75, 1].map((k) => [x + curva * k * k, y - altura * k]);
  t.pinta(caminho(pontos, Math.max(1, altura * 0.07), 0.5), cor);
}

const TUFO = ["g...g..", "Gg.gG.g", ".GgG.gG", ".hGGGGh"], FLOR = [".ww..", "wwyww", ".yyw.", "wwyww", ".ww..", "..h..", ".hh.."], FLORZINHA = [".r.r.", "rpprr", ".ryr.", "..r..", "..h..", "..hh."];
export const tufo = (t, x, y, espelha) => t.mapa(TUFO, x - 3, y - 4, { espelha });
export const flor = (t, x, y, tipo = 0) => t.mapa(tipo ? FLORZINHA : FLOR, x - 2, y - 6);

// Onda do mar: crista fina e barriga redonda. 'tom' é a cor do corpo; clareia(x, y) soma um tom onde a luz bate.
export function onda(t, y, { alto = 11, largo = 90, fase = 0, tom = 1, clareia = () => 0 }) {
  for (let x = 0; x < L; x++) {
    const u = x / largo + fase, v = u + 0.09 * Math.sin(u * Math.PI * 2), topo = Math.round(y - alto * (1 - Math.abs(Math.sin(v * Math.PI))) ** 1.25);
    for (let py = topo; py < A; py++) {
      const d = py - topo, mais = clareia(x, py) > pontilha(x, py) ? 1 : 0;
      let n = d < 1 ? tom + 2 : d < 4 ? tom + 1 : d < 30 + pontilha(x, py) * 14 ? tom : tom - 1;
      n = Math.max(0, Math.min(4, n + mais));
      t.ponto(x, py, `mar.${n}`);
    }
  }
}
export const marola = (t, x, y, largo, cor) => {
  for (let i = 0; i < largo; i++) {
    const u = i / (largo - 1);
    t.ponto(x + i, y + Math.round(Math.sin(u * Math.PI) * 2), cor);
    if (u > 0.3 && u < 0.7) t.ponto(x + i, y + Math.round(Math.sin(u * Math.PI) * 2) + 1, cor);
  }
};

// Estouro de quadrinho: marca o lugar de uma pancada.
export function estouro(t, x, y, raio, semente = 5) {
  const s = sorteio(semente), pontas = 11, sorte = Array.from({ length: pontas }, () => 0.82 + s() * 0.36);
  const estrela = (k) => poligono(Array.from({ length: pontas * 2 }, (_, i) => {
    const a = (i / pontas) * Math.PI - 1.4, r = raio * k * (i % 2 ? 0.58 : sorte[i / 2]);
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  }));
  t.peca((c) => { c.pinta(estrela(1), "amarelo.1"); c.pinta(estrela(0.84), "amarelo.2"); c.pinta(estrela(0.62), "amarelo.3"); });
}

// ---------- 5. Rostos ----------
// Olho e sobrancelha são os da direita da imagem; o outro lado é o espelho.
const OLHOS = {
  surpreso: { linhas: ["..kkkkk..", ".kwwwwwk.", "kwwwwwwwk", "kwwkkwwwk", "kwwkkwwwk", "kwwkkwwwk", "kwwwwwwwk", "kCwwwwwCk", ".kCwwwCk.", "..kkkkk.."], y: -4, sobrancelha: [".bbbbb.", "bb...bb"], sy: -7 },
  feliz: { linhas: ["..kkk..", ".kkkkk.", "kk...kk", "k.....k"], y: 0, sobrancelha: [".bbbbb.", "bb...bb"], sy: -6 },
  triste: { linhas: ["kkkkk..", "wwkkkk.", "wkkkkwk", "wkkwkwk", "wkkkkwk", ".wkkww."], y: -1, sobrancelha: ["bbb....", ".bbbb..", "...bbbb", ".....bb"], sy: -7 },
  aflito: { linhas: [".kkkkk.", "kwwwwwk", "kwkkwwk", "kwkkwwk", "kwwwwwk", ".kkkkk."], y: -2, sobrancelha: ["bb.....", "bbbb...", "..bbbb.", "....bbb"], sy: -8 },
  atento: { linhas: [".kkk.", "kkwkk", "kkkkk", "kkkkk", "kkkkk", ".kkk."], y: -2, sobrancelha: [".bbbb.", "bb..bb"], sy: -7 },
};
const BOCAS = {
  surpreso: ["..kkkkk..", ".kwwwwwk.", "kVVVVVVVk", "kVVVVVVVk", "kVVRRRVVk", "kVRpppRVk", ".kRpppRk.", "..kkkkk.."],
  feliz: ["kkkkkkkkkkk", "kwwwwwwwwwk", "kVVVVVVVVVk", ".kVVRppRVk.", "..kRpppRk..", "...kkkkk..."],
  triste: ["...kkk...", ".kkkkkkk.", "kk.....kk", "k.......k"],
  aflito: [".kkkkkkkkk.", "kwwkwwkwwwk", "kkkkkkkkkkk", "kwwkwwkwwwk", ".kkkkkkkkk."],
  atento: ["k.....k", ".kkkkk."],
};

// lado = 0 de frente; 1 virado para a direita (olho de longe mais estreito).
function rosto(c, x, y, humor, pele, lado = 0) {
  const { linhas, y: oy, sobrancelha, sy } = OLHOS[humor], letras = { 1: `${pele}.1`, 2: `${pele}.2`, 3: `${pele}.3`, b: pele === "pele" ? "castanho.0" : "tinta.0" };
  const larg = linhas[0].length, meia = larg >> 1, boca = BOCAS[humor];
  const longe = lado ? linhas.map((l) => l.slice(0, 1) + l.slice(2, -2) + l.slice(-1)) : linhas;
  const [xe, xd] = lado ? [x + 1, x + 12] : [x - 7, x + 7], xb = lado ? x + 7 : x;
  // de perfil os dois olhos olham para a frente
  c.mapa(linhas, xe - meia, y + oy, { letras, espelha: true }).mapa(longe, xd - meia + lado, y + oy, { letras, espelha: Boolean(lado) });
  c.mapa(sobrancelha, xe - 3, y + sy, { letras, espelha: true }).mapa(lado ? sobrancelha.map((l) => l.slice(0, 6)) : sobrancelha, xd - 3 + lado, y + sy, { letras });
  c.mapa(["3.", "31", "11"], xb - (lado ? 0 : 1), y + 4, { letras });
  if (!lado || humor !== "surpreso") c.mapa(["ppp", "ppp"], xe - 4, y + 7).mapa(["ppp", "ppp"], xd + (lado ? 0 : 2), y + 7);
  c.mapa(boca, xb - (boca[0].length >> 1), y + (humor === "surpreso" ? 8 : 9));
  if (humor === "aflito") c.mapa([".M.", ".M.", "MwM", "MMm", ".m."], x - 15, y - 3);
}

// ---------- 6. Mãos e braços ----------
const MAOS = {
  aberta: [
    ".....33.......", ".....32...33..", ".....32...32..", ".....32..332.3", "33...32..32.33", "332..322322332", ".332.32222222.",
    "..3322222222..", "...3222222221.", "...3222222211.", "....322222211.", ".....3222211..", "......22211...",
  ],
  punho: [".33323.", "3232321", "3222221", "3121211", ".22111."],
  caida: [".3222.", "322221", "322221", "322221", ".32121", "..2121"],
};

// Braço de quem está de frente. 'angulo' vai de 0 (caído) a 3,1 (para cima); lado = -1 esquerda, 1 direita da imagem.
function braco(c, ombro, angulo, lado, { manga, pele, inteira = false, mao }) {
  const vai = (p, a, d) => [p[0] + lado * Math.sin(a) * d, p[1] + Math.cos(a) * d], sobe = angulo > 1.5;
  const cotovelo = vai(ombro, angulo - (sobe ? 0.35 : 0.1), 14), pulso = vai(cotovelo, angulo + (sobe ? 0.4 : -0.15), 12);
  const tipo = mao || (sobe ? "aberta" : angulo > 0.8 ? "punho" : "caida"), linhas = MAOS[tipo], larg = linhas[0].length;
  const letras = { 1: `${pele}.1`, 2: `${pele}.2`, 3: `${pele}.3` }, fim = angulo + (sobe ? 0.4 : -0.15);
  const centro = vai(pulso, fim, tipo === "aberta" ? 6 : 3);   // a mão começa onde o braço acaba
  const hx = Math.round(centro[0] - larg / 2), hy = Math.round(centro[1] - linhas.length / 2);
  c.peca((k) => {
    if (!inteira) k.pinta(caminho([ombro, cotovelo, pulso], 3.6, 2.9), pele, { claro: 1.5, sombra: 2 });
    k.mapa(linhas, hx, hy, { letras, espelha: lado < 0 });
  });
  c.peca((k) => {
    if (inteira) {
      k.pinta(caminho([ombro, cotovelo, pulso], 4.6, 4.4), manga, { claro: 2, sombra: 3 });
      k.pinta(corta(tubo(vai(cotovelo, fim, 9), pulso, 4.6), (x, y) => (x - pulso[0]) * Math.sin(fim) * lado + (y - pulso[1]) * Math.cos(fim) > -2.5), `${manga}.1`);
    } else k.pinta(tubo(ombro, vai(ombro, angulo - (sobe ? 0.35 : 0.1), 8.5), 4.4, 4.8), manga, { claro: 2, sombra: 3 });
  });
  return [hx + larg / 2, hy + 3];
}

// ---------- 7. Cabeças ----------
function cabecaCapacete(c, x, y, humor, lado) {
  if (lado) {
    c.peca((k) => k.pinta(elipse(x - 8, y + 1, 9, 12), "castanho.0").pinta(corta(elipse(x - 10, y + 2, 5, 8), (px) => px < x - 11), "castanho.1"));
    c.peca((k) => { k.pinta(junta(elipse(x + 3, y + 2, 15, 14), elipse(x + 7, y + 9, 9, 8.5)), "pele", { claro: 2, sombra: 4 }); });
    c.pinta(corta(elipse(x - 6, y - 1, 6, 9), (px) => px < x - 2), "castanho.0");
    c.peca((k) => k.mapa([".332.", "31122", "31122", "31221", ".221."], x - 9, y + 1, { letras: { 1: "pele.1", 2: "pele.2", 3: "pele.3" } }));
  } else {
    c.peca((k) => k.pinta(junta(elipse(x - 15, y + 3, 3, 4), elipse(x + 15, y + 3, 3, 4)), "pele", { sombra: 2 }));
    c.peca((k) => { k.pinta(elipse(x, y + 2, 15, 14.5), "pele", { claro: 2, sombra: 5 }); });
    c.pinta(corta(elipse(x, y + 2, 15, 14.5), (px, py) => Math.abs(px - x) > 12 && py < y + 1), "castanho.0");
  }
  rosto(c, x, y, humor, "pele", lado);
  // fita do capacete, dos dois lados da orelha até o queixo
  if (lado) { c.pinta(caminho([[x - 9, y - 5], [x - 4, y + 9], [x + 3, y + 17]], 0.8), "tinta.0"); }
  else for (const s of [-1, 1]) { c.linha([x + s * 13, y - 4], [x + s * 11.5, y + 9], "tinta.0"); c.linha([x + s * 11.5, y + 9], [x + s * 4, y + 16], "tinta.0"); }

  const borda = lado ? (px) => y - 7.5 - (px - x) * 0.13 : (px) => y - 9 + 5 * ((px - x) / 19) ** 2;
  const casco = corta(elipse(x - lado * 2, y - 7, lado ? 20.5 : 19.5, 15.5), (px, py) => py < borda(px));
  c.peca((k) => {
    k.pinta(casco, "amarelo", { claro: 3, sombra: 6 });
    k.pinta(corta(casco, (px, py) => py > borda(px) - 1.6), "amarelo.1");
    if (lado) k.pinta(poligono([[x + 11, y - 13], [x + 23, y - 11], [x + 23, y - 8.5], [x + 10, y - 9]]), "amarelo.1");
    const furos = lado
      ? [[[-16, -11], [-11, -15]], [[-7, -18], [1, -19.5]], [[7, -18.5], [12, -15.5]], [[-9, -11], [-2, -13]], [[4, -13], [10, -11.8]]]
      : [[[0, -19], [0, -14]], [[-7, -18], [-8, -13]], [[7, -18], [8, -13]], [[-13, -14], [-14, -10.5]], [[13, -14], [14, -10.5]]];
    for (const [a, b] of furos) {
      k.pinta(tubo([x + a[0], y + a[1] + 1], [x + b[0], y + b[1] + 1], 1.5), "amarelo.3");
      k.pinta(tubo([x + a[0], y + a[1]], [x + b[0], y + b[1]], 1.4), "tinta.0");
    }
  });
}

function cabecaBandana(c, x, y, humor) {
  c.peca((k) => k.pinta(elipse(x, y - 21, 8, 7), "tinta.0").pinta(elipse(x + 2 * Math.sign(k.luz[0]), y - 23.5, 3.2, 1.8), "marinho.3"));
  c.peca((k) => k.pinta(elipse(x, y - 2, 18, 16.5), "tinta.0"));
  c.peca((k) => k.pinta(junta(elipse(x - 15, y + 4, 3, 4), elipse(x + 15, y + 4, 3, 4)), "peleM", { sombra: 2 }).mapa(["Y"], x - 16, y + 8).mapa(["Y"], x + 15, y + 8));
  c.peca((k) => k.pinta(elipse(x, y + 2, 15, 14.5), "peleM", { claro: 2, sombra: 5 }));
  rosto(c, x, y, humor, "peleM");
  const faixa = (px) => y - 8 + 4 * ((px - x) / 17) ** 2;
  c.pinta(corta(elipse(x, y - 2, 18, 17), (px, py) => py < faixa(px) - 6), "tinta.0");
  c.pinta(corta(elipse(x + 3, y - 5, 12, 12), (px, py) => py < faixa(px) - 7.5 && py > faixa(px) - 9.5), "marinho.3");
  c.peca((k) => {
    k.pinta(corta(elipse(x, y - 2, 18.6, 18), (px, py) => py < faixa(px) && py > faixa(px) - 6), "laranja", { claro: 2, sombra: 3 });
    k.mapa(["..22", "2221", "2211", "..21"], x + 17, y - 9, { letras: { 1: "laranja.1", 2: "laranja.2" } });
  });
  for (const dx of [-10, -3, 4, 11]) c.mapa([".c.", "c.c", ".c."], x + dx - 1, Math.round(faixa(x + dx)) - 5);
}

function cabecaCapuz(c, x, y, humor) {
  c.peca((k) => k.pinta(junta(elipse(x, y - 1, 20, 19.5), elipse(x, y + 9, 16, 11)), "amarelo", { claro: 3, sombra: 6 }));
  c.pinta(elipse(x, y + 2, 16.5, 16), "castanho.1");
  c.pinta(elipse(x, y + 3, 14.5, 14), "pele", { claro: 2, sombra: 4 });
  c.pinta(corta(elipse(x, y + 3, 14.5, 14), (px, py) => py < y - 7 + 0.02 * (px - x) ** 2), "castanho.0");
  rosto(c, x, y + 1, humor, "pele");
  // aba do capuz, que faz sombra na testa
  c.peca((k) => k.pinta(corta(elipse(x, y - 4, 19.5, 14), (px, py) => py < y - 8 + 0.022 * (px - x) ** 2 && py > y - 14 + 0.03 * (px - x) ** 2), "amarelo", { claro: 2, sombra: 2 }));
}

// ---------- 8. Gente de frente ----------
const GENTE = {
  ciclista: { cabeca: cabecaCapacete, pele: "pele", manga: "petroleo" },
  mecanica: { cabeca: cabecaBandana, pele: "peleM", manga: "creme" },
  menino: { cabeca: cabecaCapuz, pele: "pele", manga: "amarelo", inteira: true },
};

// (x, y) é o chão entre os pés; a pessoa tem uns 108 pixels da grade. Devolve o lugar das mãos.
// 'sentado' desenha só do quadril para cima, para quem está dentro de um barco ou atrás de um balcão.
export function pessoa(t, { quem, x, y, humor = "feliz", esq = 0.25, dir = 0.25, maoEsq, maoDir, sentado = false }) {
  const g = GENTE[quem], corpo = t.camada(), ombro = y - 64, cx = x;
  const pernas = { ciclista: ["marinho", "pele", "vermelho"], mecanica: ["verde", "verde", "castanho"] }[quem];
  if (!sentado) for (const s of [-1, 1]) {
    corpo.peca((k) => {
      const dx = cx + s * 6.5;
      k.pinta(tubo([dx, y - 34], [dx + s, y - 6], quem === "ciclista" ? 3.7 : 6.2, quem === "ciclista" ? 3.3 : 6), pernas[1], { claro: 1.5, sombra: 2.5 });
      if (quem === "ciclista") {
        k.pinta(poligono([[dx + s - 4, y - 11], [dx + s + 4, y - 11], [dx + s + 4, y - 6], [dx + s - 4, y - 6]]), "creme", { sombra: 2 });
        k.pinta(tubo([dx, y - 34], [dx, y - 25], 6.8), pernas[0], { claro: 2, sombra: 3 });
      } else k.pinta(poligono([[dx + s - 6, y - 9], [dx + s + 6, y - 9], [dx + s + 6, y - 6.5], [dx + s - 6, y - 6.5]]), "verde.1");
    });
    corpo.peca((k) => {
      const dx = cx + s * 8.5;
      k.pinta(corta(elipse(dx, y - 1, 7.5, 6), (px, py) => py < y - 1), quem === "ciclista" ? "vermelho" : (a, b, tom) => `castanho.${Math.min(2, tom)}`, { claro: 2, sombra: 2 });
      if (quem === "ciclista") k.mapa(["wwww", ".ww."], dx - 2, y - 5);
      k.pinta(poligono([[dx - 7.5, y - 1], [dx + 7.5, y - 1], [dx + 7.5, y + 1], [dx - 7.5, y + 1]]), quem === "ciclista" ? "creme.2" : "castanho.0");
    });
  }
  corpo.peca((k) => k.pinta(tubo([cx, ombro - 5], [cx, ombro + 2], 4.5), `${g.pele}.1`));
  const tronco = poligono([[cx - 8, ombro - 3], [cx + 8, ombro - 3], [cx + 14, ombro + 1], [cx + 13, ombro + 16], [cx + 13, ombro + 32], [cx - 13, ombro + 32], [cx - 13, ombro + 16], [cx - 14, ombro + 1]]);
  corpo.peca((k) => {
    k.pinta(tronco, g.manga, { claro: 2.5, sombra: 5 });
    if (quem === "ciclista") k.pinta(corta(tronco, (px, py) => py > ombro + 11 && py < ombro + 16), "creme", { sombra: 4 });
    if (quem === "mecanica") {
      k.pinta(corta(tronco, (px, py) => (py > ombro + 9 && Math.abs(px - cx) < 9.5) || py > ombro + 19 || (Math.abs(Math.abs(px - cx) - 7.5) < 1.8 && py < ombro + 11)), "verde", { claro: 2, sombra: 4 });
      k.mapa(["oy", "oo"], cx - 9, ombro + 9).mapa(["oy", "oo"], cx + 7, ombro + 9);
      k.pinta(poligono([[cx - 5, ombro + 13], [cx + 5, ombro + 13], [cx + 5, ombro + 20], [cx - 5, ombro + 20]]), "verde.1");
      k.pinta(poligono([[cx - 4, ombro + 15], [cx + 4, ombro + 15], [cx + 4, ombro + 19], [cx - 4, ombro + 19]]), "verde.2");
      k.linha([cx - 13, ombro + 27], [cx + 12, ombro + 27], "verde.1");
    }
    if (quem === "menino") { k.linha([cx, ombro + 4], [cx, ombro + 31], "castanho.1"); for (const b of [10, 18, 26]) k.mapa(["BB", "bB"], cx + 3, ombro + b); }
  });
  const opcoes = { manga: g.manga, pele: g.pele, inteira: g.inteira };
  const maos = [braco(corpo, [cx - 12, ombro + 3], esq, -1, { ...opcoes, mao: maoEsq }), braco(corpo, [cx + 12, ombro + 3], dir, 1, { ...opcoes, mao: maoDir })];
  g.cabeca(corpo, cx, ombro - 19, humor, 0);
  t.cola(corpo.contraluz());
  return { esq: maos[0], dir: maos[1] };
}

// ---------- 9. Bicicleta e ciclista de lado ----------
export const ESCALA = 0.1;   // pixels da grade por milímetro: a bike ocupa 171 dos 216

// Devolve a função que leva as medidas da bike (mm) para a grade. (x, y) é o eixo de trás.
export function lugarDaBike({ x, y, angulo = 0 }) {
  const c = Math.cos(angulo) * ESCALA, s = Math.sin(angulo) * ESCALA;
  return ([a, b]) => [x + a * c - b * s, y + a * s + b * c];
}

function roda(t, [cx, cy], giro) {
  const r = B.RODA * ESCALA;
  for (let i = 0; i < 16; i++) {   // raios saem de lado do cubo, como numa roda montada
    const a = giro + (i / 16) * Math.PI * 2, b = a + (i % 2 ? 0.55 : -0.55);
    t.linha([cx + Math.cos(b) * 2.5, cy + Math.sin(b) * 2.5], [cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5)], i % 2 ? "metal.2" : "metal.3");
  }
  const anel = (de, ate) => corta(elipse(cx, cy, ate), (x, y) => Math.hypot(x - cx, y - cy) > de);
  const paraLuz = (x, y) => ((x - cx) * t.luz[0] + (y - cy) * t.luz[1]) / Math.hypot(x - cx, y - cy);
  t.pinta(anel(r - 4.2, r), "tinta.0");
  t.pinta(anel(r - 2.6, r - 1.2), (x, y) => (paraLuz(x, y) > 0.35 ? "metal.1" : null));
  t.pinta(anel(r - 6.2, r - 4.2), (x, y) => (paraLuz(x, y) > -0.2 ? "metal.3" : "metal.2"));
  t.peca((k) => k.pinta(elipse(cx, cy, 2.4), "metal", { claro: 1 }));
}

function pedivela(t, q, angulo, longe) {
  const p = q(B.pedal(angulo)), c = q(B.CENTRAL);
  t.peca((k) => k.pinta(tubo(c, p, 1.6, 1.3), longe ? "metal.1" : "metal", { claro: 1 }));
  t.peca((k) => k.pinta(tubo([p[0] - 4, p[1]], [p[0] + 4, p[1]], 1.3), longe ? "tinta.0" : "metal.1"));
}

function quadro(t, q) {
  const Q = B.QUADRO, cano = (pontos, r, cor = "vermelho") => t.peca((k) => k.pinta(caminho(pontos.map(q), r), cor, { claro: r * 0.9, sombra: r }));
  cano(Q.canoteSelim, 1.4, "metal");
  cano(Q.garfo, 1.8); cano(Q.apoioSelim, 1.3); cano(Q.baseCorrente, 1.3);
  cano(Q.tuboSuperior, 2); cano(Q.tuboInferior, 2.4); cano(Q.tuboSelim, 2);
  cano([Q.caixaAlta, Q.caixaBaixa], 2.6);
  cano(Q.mesa, 1.6, "metal");
  t.peca((k) => k.pinta(tubo(q(Q.guidao), q(Q.guidao), 1.8), "metal.1"));
  t.peca((k) => k.pinta(tubo(q([866, -577]), q([815, -612]), 2), (x, y, tom) => `castanho.${Math.min(2, tom)}`, { sombra: 2 }));
  const [sx, sy] = Q.selim;
  t.peca((k) => k.pinta(poligono([[-122, -32], [-60, -28], [40, -14], [140, -12], [146, 8], [40, 14], [-40, 34], [-110, 26]].map(([a, b]) => q([sx + a, sy + b]))), (x, y, tom) => `castanho.${tom === 1 ? 0 : tom === 3 ? 2 : 1}`, { claro: 1.4, sombra: 1.6 }));
}

// Engrenagem em miniatura: discos um dentro do outro e um pixel claro por dente, um sim, um não.
function engrenagem(t, [cx, cy], raio, discos) {
  const pontos = Math.round(raio * 3.1) * 2, borda = (i, r) => [cx + Math.cos((i / pontos) * Math.PI * 2) * r, cy + Math.sin((i / pontos) * Math.PI * 2) * r];
  t.pinta(elipse(cx, cy, raio + 1.3), "tinta.0");
  for (let i = 0; i < pontos; i += 2) t.ponto(...borda(i, raio + 0.6), "metal.3");
  for (const [r, cor] of discos) t.pinta(elipse(cx, cy, r), cor);
}

function transmissao(t, q, { pula, engrenada, anda }) {
  const guia = q(B.ROLDANAS.guia.centro), tensora = q(B.ROLDANAS.tensora.centro), coroa = B.COROA.raio * ESCALA;
  t.peca((k) => k.pinta(caminho([q([8, 34]), guia, tensora], 1.8), "metal.1"));
  engrenagem(t, q(B.EIXO_TRAS), B.raioDe(32) * ESCALA, [[6.4, "metal.2"], [4.9, "metal.1"], [3.6, "metal.2"], [2, "tinta.0"], [1.1, "metal.3"]]);
  engrenagem(t, q(B.CENTRAL), coroa, [[coroa, "metal.3"], [coroa - 2.2, "tinta.0"]]);
  for (let i = 0; i < 5; i++) { const [cx, cy] = q(B.CENTRAL), a = i * 1.257 - 1 + anda / B.COROA.raio; t.pinta(tubo([cx, cy], [cx + Math.cos(a) * 5.4, cy + Math.sin(a) * 5.4], 0.8), "metal.2"); }
  // O pulo: a corrente sobe em arco por cima do cassete e deixa os dentes à mostra.
  // O arco é maior que o de verdade, para ser visto no celular.
  const arco = (a, b) => (b < 10 ? pula * Math.exp(-(((a + 8) / 72) ** 2)) * Math.min(1, (10 - b) / 45) : 0);
  const solta = B.pinos(B.corrente({ dentes: engrenada }), 4).map(([a, b]) => [a - 26 * arco(a, b), b - 130 * arco(a, b)]);
  const elos = B.pinos(solta, 25, anda).map(q), elo = (i, r) => tubo(elos[i], elos[(i + 1) % elos.length], r);
  elos.forEach((_, i) => t.pinta(elo(i, 1.75), "tinta.0"));
  elos.forEach((_, i) => t.pinta(elo(i, 0.95), i % 2 ? "metal.3" : "metal.2"));
  for (const r of [guia, tensora]) t.pinta(elipse(...r, 1.2), "metal.1");
}

function tenis(t, [px, py], angulo) {   // (px, py) é o tornozelo
  const c = Math.cos(angulo), s = Math.sin(angulo), v = ([a, b]) => [px + a * c - b * s, py + a * s + b * c];
  t.peca((k) => {
    k.pinta(poligono([[-5, -3], [2, -4], [5, -0.5], [10, 1], [11, 4], [-5.5, 4]].map(v)), "vermelho", { claro: 1.6, sombra: 2 });
    k.pinta(tubo(v([-4.5, 4.6]), v([10.4, 4.6]), 1.2), "creme.2");
    k.linha(v([2, -1.5]), v([5, 1]), "creme.3");
  });
}

function perna(t, { quadril, joelho, pe }, angulo, longe) {
  const meio = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], liso = (cor) => (longe ? `${cor}.1` : cor);
  t.peca((k) => {
    k.pinta(tubo(joelho, pe, 4.2, 2.9), liso("pele"), { claro: 1.8, sombra: 2.5 });
    k.pinta(tubo(meio(joelho, pe, 0.8), pe, 3.1), liso("creme"), { sombra: 2 });
  });
  tenis(t, pe, angulo);
  t.peca((k) => k.pinta(tubo(quadril, meio(quadril, joelho, 0.86), 8.2, 6.4), liso("marinho"), { claro: 2.2, sombra: 3 }));
}

function bracoDeLado(t, ombro, mao, longe) {
  const cotovelo = B.dobra(ombro, mao, 30, 30, 1), k9 = [ombro[0] + (cotovelo[0] - ombro[0]) * 0.55, ombro[1] + (cotovelo[1] - ombro[1]) * 0.55];
  const liso = (cor) => (longe ? `${cor}.1` : cor);
  t.peca((k) => k.pinta(caminho([ombro, cotovelo, mao], 4, 2.8), liso("pele"), { claro: 1.6, sombra: 2.2 }));
  t.peca((k) => k.pinta(tubo(ombro, k9, 5.6, 5.4), liso("petroleo"), { claro: 2, sombra: 3 }));
  t.peca((k) => k.mapa(MAOS.punho, mao[0] - 3, mao[1] - 3, { letras: { 1: "pele.1", 2: longe ? "pele.1" : "pele.2", 3: longe ? "pele.2" : "pele.3" } }));
}

// Bicicleta sozinha ou com o ciclista.
// x, y: eixo de trás na grade; angulo: inclinação (negativo sobe para a direita); pedala: ângulo do pedal da frente;
// anda: quanto a corrente já correu, em mm (vem de andar(), em bicicleta.js; a coroa gira junto);
// pula: 0 corrente encaixada, 1 saltando; pancada: raio do estouro (0 = sem);
// ciclista: null ou { humor, levanta: [mm, mm], empina: [mm, mm] (só o quadril), peSolto: [mm, mm] ou null }.
export function bicicleta(t, { x, y, angulo = 0, pedala = 0.35, giro = 0.2, anda = 0, pula = 0, engrenada = 28, pancada = 0, ciclista = null }) {
  const q = lugarDaBike({ x, y, angulo }), grupo = t.camada();
  let pose = null;
  if (ciclista) {
    const { levanta = [0, 0], empina = [0, 0], peSolto = [-30, -66] } = ciclista;
    pose = B.ciclista({ pedala, levanta });
    pose.quadril = [pose.quadril[0] + empina[0], pose.quadril[1] + empina[1]];
    pose.pernas = [peSolto, [-30, -66]].map(([a, b], i) => {
      const [px, py] = B.pedal(pedala + i * Math.PI), pe = [px + a, py + b];
      return { quadril: pose.quadril, joelho: B.dobra(pose.quadril, pe, 440, 440, -1), pe };
    });
    pose = { quadril: q(pose.quadril), ombro: q(pose.ombro), cabeca: q(pose.cabeca).map(Math.round), mao: q(pose.braco.mao), pernas: pose.pernas.map((p) => ({ quadril: q(p.quadril), joelho: q(p.joelho), pe: q(p.pe) })) };
    bracoDeLado(grupo, [pose.ombro[0] + 6, pose.ombro[1] + 1], [pose.mao[0] + 5, pose.mao[1] - 1], true);
    perna(grupo, pose.pernas[1], angulo, true);
  }
  pedivela(grupo, q, pedala + Math.PI, true);
  roda(grupo, q(B.EIXO_TRAS), giro);
  roda(grupo, q(B.EIXO_FRENTE), giro + 0.1);
  if (pancada) estouro(grupo, ...q([-12, -30]), pancada);
  quadro(grupo, q);
  transmissao(grupo, q, { pula, engrenada, anda });
  pedivela(grupo, q, pedala, false);
  if (pose) {
    const { quadril, ombro, cabeca, mao } = pose, eixo = [ombro[0] - quadril[0], ombro[1] - quadril[1]], d2 = eixo[0] ** 2 + eixo[1] ** 2;
    grupo.peca((k) => k.pinta(tubo([ombro[0] + 1, ombro[1] - 4], [cabeca[0] - 1, cabeca[1] + 10], 5), "pele.1"));
    grupo.peca((k) => k.pinta(tubo(quadril, ombro, 9.6, 10.4), (px, py, tom) => {
      const altura = ((px - quadril[0]) * eixo[0] + (py - quadril[1]) * eixo[1]) / d2;
      return `${altura > 0.56 && altura < 0.71 ? "creme" : "petroleo"}.${tom}`;
    }, { claro: 2.5, sombra: 6 }));
    perna(grupo, pose.pernas[0], angulo + (ciclista.peSolto ? -0.45 : 0), false);
    cabecaCapacete(grupo, cabeca[0], cabeca[1], ciclista.humor || "atento", 1);
    bracoDeLado(grupo, [ombro[0], ombro[1] + 2], mao, false);
  }
  t.cola(grupo.contraluz());
  return { q, ...pose };
}
