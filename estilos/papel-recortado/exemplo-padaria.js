// Cena de exemplo: a padeira sozinha e o cheiro do pão, em 8 segundos.
// 'animar' diz onde cada peça está em cada instante; 'desenhar' monta o papel.
import { LARGURA as W, ALTURA as H, tela, recorte, bolha, folha, peca, por, nuvem, fio, boneco, sorteio } from "/estilos/papel-recortado/pecas.js";
import { DESENHOS_POR_SEGUNDO as DPS, passo, parte, solta, passa, puxoes, poses, troca, mao } from "/estilos/papel-recortado/movimento.js";

export const DURACAO = 8;
export const FOTO = 7.25;
const ESC = 2.2;                 // tamanho das duas pessoas
const PADEIRA = [360, 1240], CLIENTE = [826, 1282], SOL = [850, 330];
const maoEsq = (px, py, a) => [px - ESC * (37 + 98 * Math.sin(a)), py - ESC * (100 - 98 * Math.cos(a))];
const GANCHO = maoEsq(...PADEIRA, 2.2);

function animar(t) {
  const festa = t > 6.45 ? Math.sin((t - 6.45) * 9) : 0;
  const anda = puxoes(parte(t, 4.4, 5.8), 5), passos = parte(t, 4.4, 5.8) * 5;
  return {
    padeira: {
      humor: troca(t, [[0, "triste"], [0.42, "surpreso"], [1.0, "feliz"], [4.75, "surpreso"], [5.45, "feliz"]]),
      esq: poses(t, [[0, 0.16], [1.0, 0.3], [1.55, 2.2], [2.5, 0.35], [4.8, 1.2], [5.5, 0.6], [6.1, 2.1]]) + festa * 0.12,
      dir: poses(t, [[0, 0.16], [2.6, 0.4], [3.0, 1.75], [4.0, 0.5], [4.8, 1.3], [5.5, 0.7], [6.1, 2.2]]) + festa * 0.07,
      inclina: poses(t, [[0, 0.13], [0.5, 0.18], [1.0, -0.1], [1.6, -0.13], [2.6, 0.08], [3.4, 0.13], [4.75, 0.05], [5.5, -0.05], [6.1, 0.1], [6.9, -0.05], [7.4, 0.08]]),
    },
    abaixa: poses(t, [[0, 0], [0.42, 12], [0.95, 105], [1.5, 0]]) - Math.abs(festa) * 20,
    naMao: t >= 1.2 && t < 2.35, preso: t >= 2.35,
    lampRot: t < 2.35 ? 0.1 * Math.sin(t * 9) : 0.34 * Math.exp(-(t - 2.35) * 1.1) * Math.sin((t - 2.35) * 7) + 0.03 * Math.sin(t * 3),
    acende: passa(parte(t, 2.55, 2.85)),
    bandeira: (i) => passa(parte(t, 2.75 + i * 0.07, 3.05 + i * 0.07)),
    fita: [0, 1, 2].map((i) => [puxoes(parte(t, 4.6 + i * 0.1, 5.5 + i * 0.1), 4), puxoes(parte(t, 2.95 + i * 0.16, 4.1 + i * 0.16), 5)]),
    cliente: {
      px: CLIENTE[0] + (1 - anda) * 420, pulo: passos < 5 ? Math.abs(Math.sin(passos * Math.PI)) * 30 : Math.abs(festa) * 24,
      ginga: passos > 0 && passos < 5 ? (Math.floor(passos) % 2 ? 0.05 : -0.05) : 0,
      esq: poses(t, [[0, 0.5], [5.0, 0.9], [5.4, 0.3], [6.1, 2.3]]) + festa * 0.07, dir: poses(t, [[0, 0.3], [6.1, 0.2]]) + festa * 0.08,
      inclina: poses(t, [[0, -0.1], [5.3, 0.06], [6.1, -0.1], [6.9, 0.05], [7.4, -0.08]]),
    },
    nuvens: puxoes(parte(t, 3.9, 5.2), 4), nuvensMexem: t > 3.9 && t < 5.2,
    ceu: [0, 1].map((i) => puxoes(parte(t, 4.0 + i * 0.25, 4.7 + i * 0.25), 3)),
    sol: passa(parte(t, 4.5, 5.2)), giroSol: Math.floor(Math.max(0, t - 4.5) * 3) * 0.06,
    casa: (i) => parte(t, 4.2 + i * 0.2, 4.65 + i * 0.2),
    chao: puxoes(parte(t, 4.4, 5.2), 3),
    luz: Math.round(parte(t, 4.2, 5.2) * 5) / 5,
  };
}

export function montar() {
  const reto = { suave: false };
  const ret = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];

  // Céu: duas folhas onduladas
  const ceus = [[250, ["#a3adbd", "#a9dcea"]], [560, ["#959fb1", "#cdebe6"]]].map(([y, [n, d]], i) => peca(W + 80, 1300, 40, 0, (x, c) =>
    folha(x, recorte([[-40, y], [150, y - 40], [380, y + 10], [620, y - 45], [860, y + 5], [W + 40, y - 40], [W + 40, 1300], [-40, 1300]], { semente: 20 + i }), c(n, d), { altura: 16 })));
  const sol = peca(400, 400, 200, 200, (x) => {
    const raios = Array.from({ length: 32 }, (_, i) => [Math.cos(i * Math.PI / 16) * (i % 2 ? 142 : 190), Math.sin(i * Math.PI / 16) * (i % 2 ? 142 : 190)]);
    folha(x, recorte(raios, { ...reto, semente: 33 }), "#ffb84d", { altura: 12 });
    folha(x, bolha(0, 0, 126, 126, 34, 0.012), "#ffd769", { altura: 9 });
    folha(x, bolha(0, 0, 94, 94, 35, 0.014), "#ffe79a", { altura: 5 });
  });
  const cn = ["#7d8799", "#8d97a8"], cd = ["#ffe9d6", "#ffffff"];
  const nuvens = [
    { p: nuvem(600, 320, 61, cn, cd), x: 820, y: 290, vai: 620 }, { p: nuvem(520, 270, 62, cn, cd), x: 250, y: 210, vai: -90 },
    { p: nuvem(400, 210, 63, cn, cd), x: 900, y: 520, vai: 420 },
  ];

  // Rua: casas viradas como cartões
  const casa = (w, h, s, parede, telhado, cinza) => peca(w + 60, h + 160, w / 2 + 30, h + 150, (x, c) => {
    folha(x, recorte(ret(-w / 2, -h, w / 2, 0), { ...reto, semente: s }), c(cinza, parede), { altura: 14 });
    folha(x, recorte([[-w / 2 - 22, -h + 12], [-w / 2 + 30, -h - 110], [w / 2 - 30, -h - 110], [w / 2 + 22, -h + 12]], { ...reto, semente: s + 1 }), c("#596074", telhado), { altura: 9 });
    for (let y = -h + 60; y < -190; y += 150) for (const px of [-w / 4, w / 4]) {
      folha(x, recorte(ret(px - 32, y, px + 32, y + 92), { ...reto, semente: s + 2 }), c("#8b91a0", "#fff6e6"), { altura: 5 });
      folha(x, recorte(ret(px - 23, y + 9, px + 23, y + 82), { ...reto, semente: s + 3 }), c("#4c5468", "#6fb7c4"), { altura: 0 });
      folha(x, recorte(ret(px - 38, y + 86, px + 38, y + 100), { ...reto, semente: s + 4 }), c("#646b7e", telhado), { altura: 4 });
    }
    folha(x, recorte([[-34, 0], [-34, -118], [0, -142], [34, -118], [34, 0]], { ...reto, semente: s + 5 }), c("#535a6e", telhado), { altura: 5 });
  });
  const casas = [
    { p: casa(270, 440, 200, "#8fcbb9", "#3f8f86", "#7b8293"), x: 1010, y: 1200 }, { p: casa(250, 560, 210, "#f7b98b", "#d9694f", "#878d9d"), x: 810, y: 1212 },
    { p: casa(240, 500, 220, "#f6d987", "#c9793d", "#747b8d"), x: 60, y: 1200 },
  ];
  const chao = peca(W + 80, 780, 40, 0, (x, c) => {
    folha(x, recorte(ret(-40, 0, W + 40, 780), { ...reto, semente: 230, tremor: 3 }), c("#8d93a2", "#f4d7a4"), { altura: 14 });
    const r = sorteio(12);
    for (let l = 0; l < 3; l++) for (let k = 0; k < 7; k++) {
      const px = -20 + k * 175 + (l % 2) * 80 + r() * 16, y = 30 + l * 92;
      folha(x, recorte(ret(px, y, px + 150, y + 70), { ...reto, semente: 231 + k + l * 9, tremor: 4 }), c("#9ba1af", "#fbe5bd"), { altura: 3 });
    }
    folha(x, recorte(ret(-40, 330, W + 40, 780), { ...reto, semente: 260, tremor: 4 }), c("#5d6478", "#d99a6c"), { altura: 14 });
    folha(x, recorte(ret(-40, 318, W + 40, 356), { ...reto, semente: 261, tremor: 3 }), c("#a9aebb", "#fff1d6"), { altura: 8 });
  });

  // Barraca
  const fundo = peca(720, 760, 360, 760, (x, c) => {
    folha(x, recorte(ret(-335, -740, 335, 0), { ...reto, semente: 300 }), c("#3d3b55", "#6a4358"), { altura: 14 });
    for (let k = -2; k <= 2; k++) folha(x, recorte(ret(k * 134 - 60, -735, k * 134 + 60, 0), { ...reto, semente: 301 + k + 2 }), c("#454461", "#784c61"), { altura: 3 });
  });
  const postes = peca(740, 800, 370, 800, (x, c) => { for (const px of [-346, 346]) folha(x, recorte(ret(px - 14, -780, px + 14, 0), { ...reto, semente: 310 }), c("#8a7a78", "#c98a55"), { altura: 8 }); });
  const toldo = peca(820, 290, 410, 0, (x, c) => {
    const n = 8, topo = 650 / n, base = 800 / n;
    for (let k = 0; k < n; k++) {
      const a = -325 + k * topo, b = -400 + k * base, cor = k % 2 ? c("#cfcbd0", "#fff6e6") : c("#a5525c", "#e2574c");
      const arco = Array.from({ length: 7 }, (_, i) => [b + base - (i * base) / 6, 205 + Math.sin((i * Math.PI) / 6) * 44]);
      folha(x, recorte([[a, 0], [a + topo, 0], ...arco], { ...reto, semente: 320 + k }), cor, { altura: 9 });
    }
    folha(x, recorte(ret(-338, -12, 338, 16), { ...reto, semente: 330 }), c("#7c3d49", "#b8434b"), { altura: 7 });
  });
  const pao = (x, px, py, w, h, s, cor, rot = 0) => {
    x.save(); x.translate(px, py); x.rotate(rot);
    folha(x, bolha(0, 0, w, h, s, 0.03, 12), cor, { altura: 6 });
    for (const k of [-0.45, 0, 0.45]) folha(x, recorte([[k * w - 9, -h * 0.55], [k * w + 5, -h * 0.6], [k * w + 13, h * 0.2], [k * w + 1, h * 0.25]], { semente: s + 2 }), "#ffe2ad", { altura: 0 });
    x.restore();
  };
  const balcao = peca(780, 470, 390, 100, (x, c) => {
    folha(x, recorte(ret(-352, 20, 352, 350), { ...reto, semente: 340 }), c("#7d6a70", "#c98a55"), { altura: 18 });
    for (let k = 0; k < 6; k++) folha(x, recorte(ret(-346 + k * 116, 34, -236 + k * 116, 344), { ...reto, semente: 341 + k }), c("#8a767a", "#dda066"), { altura: 3 });
    for (const [px, py, w, h, s] of [[-165, -18, 62, 32, 350], [60, -18, 62, 32, 352], [-55, -20, 66, 34, 354], [165, -18, 58, 32, 356], [262, -16, 50, 30, 358]]) pao(x, px, py, w, h, s, s % 4 ? "#d98a3f" : "#e79c4a");
    folha(x, recorte(ret(-374, 8, 374, 46), { ...reto, semente: 360 }), c("#a08c8c", "#f0bd80"), { altura: 12 });
  });
  const lanterna = [0, 1].map((on) => peca(130, 190, 65, 8, (x) => {
    folha(x, recorte([[-4, 0], [4, 0], [4, 32], [-4, 32]], reto), "#3a2a2f", { altura: 2 });
    folha(x, bolha(0, 90, 58, 62, 370, 0.015), on ? "#ff7a4d" : "#b0626a", { altura: 8 });
    folha(x, bolha(0, 90, 38, 61, 371, 0.015), on ? "#ffb648" : "#c08a6a", { altura: 3 });
    folha(x, bolha(0, 90, 16, 60, 372, 0.015), on ? "#fff0b0" : "#cfae88", { altura: 3 });
    for (const y of [28, 142]) folha(x, recorte(ret(-30, y, 30, y + 14), { ...reto, semente: 373 }), "#2f8f83", { altura: 4 });
    for (const px of [-14, 0, 14]) folha(x, recorte(ret(px - 4, 156, px + 4, 182), { ...reto, semente: 374 }), "#f2c14e", { altura: 2 });
  }));
  const coresFesta = ["#f2c14e", "#2f9f93", "#ef7f5a", "#5f8fd0", "#f08fa8"];
  const flamulas = coresFesta.map((cor, i) => peca(70, 80, 35, 4, (x) => folha(x, recorte([[-31, 0], [31, 0], [0, 66]], { ...reto, semente: 380 + i }), cor, { altura: 6 })));
  const confete = coresFesta.map((cor, i) => peca(30, 24, 15, 12, (x) => folha(x, recorte(ret(-12, -8, 12, 8), { ...reto, semente: 390 + i }), cor, { altura: 4 })));
  const rc = sorteio(5), confetes = Array.from({ length: 34 }, (_, i) => ({ x: 60 + rc() * 960, d: rc() * 1.1, v: 380 + rc() * 260, g: rc() * 6, i: i % 5 }));

  // Pessoas: o boneco do estilo, com cabelo, touca, avental e cachecol por cima
  const padeira = boneco({ casaco: "#fff3df", manga: "#fbe9cd", detalhe: "#e8a04e", pele: "#f7c9a4", calca: "#5b4a68", semente: 400 });
  const cliente = boneco({ casaco: "#2f9f93", manga: "#2a9086", detalhe: "#f2c14e", pele: "#a86f4a", calca: "#33406a", semente: 420 });
  const cabeloTras = peca(140, 130, 70, 70, (x) => { folha(x, bolha(0, 6, 51, 50, 401, 0.03), "#8a4028", { altura: 6 }); for (const s of [-1, 1]) folha(x, bolha(s * 46, 34, 17, 19, 402, 0.04, 9), "#9a4a2e", { altura: 5 }); });
  const touca = peca(150, 130, 75, 110, (x) => {
    folha(x, recorte([[-43, -4], [-40, -28], [0, -40], [40, -28], [43, -4], [24, -21], [0, -24], [-24, -21]], { semente: 403 }), "#9a4a2e", { altura: 3 });
    folha(x, recorte([[-36, -44], [-58, -62], [-46, -88], [-20, -88], [0, -102], [22, -88], [47, -88], [58, -62], [36, -44]], { semente: 404 }), "#fffaf0", { altura: 7 });
    folha(x, recorte([[-41, -28], [0, -35], [41, -28], [39, -52], [0, -58], [-39, -52]], { ...reto, semente: 405 }), "#f3e2c8", { altura: 4 });
  });
  const avental = peca(100, 100, 50, 98, (x) => { folha(x, recorte([[-22, -88], [22, -88], [38, -30], [-38, -30]], { ...reto, semente: 406 }), "#e8694f", { altura: 4 }); });
  const cabeloCli = peca(130, 100, 65, 75, (x) => folha(x, recorte([[-44, 4], [-49, -24], [-34, -50], [-8, -60], [22, -56], [44, -36], [46, 2], [36, -16], [14, -25], [-10, -19], [-32, -20]], { semente: 421 }), "#33232b", { altura: 5 }));
  const cachecol = peca(120, 90, 60, 20, (x) => {
    folha(x, recorte(ret(12, 4, 32, 58), { ...reto, semente: 422 }), "#e2574c", { altura: 4 });
    folha(x, recorte([[-36, -8], [0, 2], [36, -8], [38, 10], [0, 20], [-38, 10]], { semente: 423 }), "#ef6a58", { altura: 5 });
  });
  const pessoa = (x, quem, o, { tras, frente, corpo, yCorpo = 0 }) => {
    const noLugar = (peca_, dy, rot) => { if (!peca_) return; x.save(); x.translate(o.px, o.py); x.rotate(o.rot || 0); x.scale(ESC, ESC); por(x, peca_, { py: dy, rot }); x.restore(); };
    noLugar(tras, -152, o.inclina);
    quem(x, { ...o, escala: ESC });
    noLugar(corpo, yCorpo, 0);
    noLugar(frente, -152, o.inclina);
  };

  const folhinha = peca(70, 50, 35, 25, (x) => folha(x, recorte([[-28, 0], [-8, -15], [14, -13], [30, 2], [10, 13], [-10, 13]], { semente: 430 }), "#c98a4a", { altura: 8 }));
  const vaso = peca(330, 330, 165, 320, (x, c) => {
    for (const [px, h, s] of [[-85, 170, 1], [-20, 225, 2], [55, 180, 3], [105, 140, 4]]) {
      folha(x, recorte([[px * 0.6 - 5, -90], [px - 4, -h], [px + 4, -h], [px * 0.6 + 6, -90]], reto), c("#4d6468", "#4f9a5e"), { altura: 4 });
      for (let k = 0; k < 5; k++) { const a = k * 1.257 + s; folha(x, bolha(px + Math.cos(a) * 24, -h + Math.sin(a) * 24, 18, 18, 440 + k, 0.04, 9), c("#8f7f92", ["#f08fa8", "#f2c14e", "#ef7f5a", "#fff6e6"][s - 1]), { altura: 4 }); }
      folha(x, bolha(px, -h, 13, 13, 446, 0.03, 9), c("#6b6275", "#c9793d"), { altura: 3 });
    }
    folha(x, recorte([[-120, -110], [120, -110], [92, 0], [-92, 0]], { ...reto, semente: 447 }), c("#6d5a68", "#c9583f"), { altura: 12 });
    folha(x, recorte(ret(-130, -122, 130, -88), { ...reto, semente: 448 }), c("#7d6877", "#e2705a"), { altura: 6 });
  });
  const moldura = peca(W + 80, H + 80, 40, 40, (x, c) => folha(x, recorte(ret(-40, -40, W + 40, H + 40), reto), c("#3b4257", "#e8835f"), { brilho: 0.12, altura: 26,
    furo: recorte([[28, 56], [320, 32], [640, 48], [900, 28], [1052, 66], [1042, 520], [1056, 1000], [1042, 1500], [1052, 1864], [740, 1890], [420, 1874], [150, 1892], [30, 1856], [40, 1380], [26, 900], [38, 420]], { semente: 150, tremor: 2.4 }) }));

  // Cheiro do pão: fita de papel ondulada, da ponta 'de' até a ponta 'ate' do caminho
  const CORES_FITA = ["#ffcf7d", "#ff9d6b", "#fff0c9"];
  const fita = (x, i, de, ate, t) => {
    if (ate - de < 0.03) return;
    const cima = [], baixo = [], n = 44;
    for (let k = 0; k <= n; k++) {
      const s = de + ((ate - de) * k) / n, ponta = Math.min(1, k / 7, (n - k) / 7), fase = passo(t) * 0.32;
      const px = 470 + i * 70 + s * 760, py = 1062 - (240 + i * 75) * Math.pow(s, 0.55) + Math.sin(s * 11 + i * 2.1 - fase) * 46 * Math.min(1, s * 4), l = 4 + 20 * ponta;
      cima.push([px, py - l]); baixo.unshift([px, py + l]);
    }
    folha(x, [...cima, ...baixo], CORES_FITA[i], { altura: 9 });
  };

  const sombra = tela(W, H), nx = sombra.getContext("2d");
  const brilho = (x, px, py, r, cor, forca) => {
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${cor},${forca})`); g.addColorStop(0.5, `rgba(${cor},${forca * 0.55})`); g.addColorStop(1, `rgba(${cor},0)`);
    x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  };

  return function desenhar(x, tempo) {
    const t = passo(tempo) / DPS, e = animar(t);
    const p = (id, mexe, peca_, o, forca = 1) => { const m = mao(t, id, mexe, forca); por(x, peca_, { ...o, px: (o.px || 0) + m.dx, py: (o.py || 0) + m.dy, rot: (o.rot || 0) + m.rot }); };
    const duas = (peca_, o) => { por(x, peca_, o); if (e.luz > 0) por(x, peca_, { ...o, dia: 1, alfa: e.luz }); };
    x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.imageSmoothingQuality = "high";
    x.fillStyle = "#b3bccb"; x.fillRect(0, 0, W, H);
    if (e.ceu[0] > 0) { x.fillStyle = "#86cbe2"; x.fillRect(0, (1 - e.ceu[0]) * 1200, W, H); }

    if (e.sol > 0) p(1, e.sol < 1, sol, { px: SOL[0], py: SOL[1] + (1 - e.sol) * 760, rot: e.giroSol });
    ceus.forEach((c, i) => {
      if (e.ceu[i] < 1) por(x, c, { py: e.ceu[i] * 500 });
      if (e.ceu[i] > 0) p(3 + i, e.ceu[i] < 1, c, { py: 210 + i * 40 + (1 - e.ceu[i]) * 900, dia: 1 }, 0.6);
    });
    nuvens.forEach((n, i) => {
      const m = mao(t, 30 + i, e.nuvensMexem, 1.5), px = n.x + n.vai * e.nuvens + m.dx, y = n.y + m.dy;
      fio(x, px - 80, -10, y - 40, 0.35); fio(x, px + 80, -10, y - 40, 0.35);
      duas(n.p, { px, py: y, rot: m.rot * 1.6 });
    });
    casas.forEach((c, i) => {
      const v = e.casa(i), g = Math.cos(v * Math.PI);
      p(10 + i, v > 0 && v < 1, c.p, { px: c.x, py: c.y, sx: Math.max(0.06, Math.abs(g)), sy: 1, dia: g < 0 ? 1 : 0 }, 0.6);
    });
    if (e.chao < 1) por(x, chao, { py: 1190 });
    if (e.chao > 0) p(15, e.chao < 1, chao, { px: (1 - e.chao) * 1180, py: 1190, dia: 1 }, 0.5);

    // barraca, padeira e lanterna
    duas(fundo, { px: 360, py: 1180 });
    const mp = mao(t, 20, t > 0.9 && t < 3.3 || t > 4.7, 1), pd = [PADEIRA[0] + mp.dx, PADEIRA[1] + mp.dy + e.abaixa];
    pessoa(x, padeira, { px: pd[0], py: pd[1], ...e.padeira }, { tras: cabeloTras, frente: touca, corpo: avental });
    duas(postes, { px: 360, py: 1190 });
    const lampPos = e.preso ? GANCHO : maoEsq(...pd, e.padeira.esq);
    fio(x, GANCHO[0], 540, GANCHO[1] + 4, 0.7);
    x.save(); x.beginPath(); x.rect(0, 0, W, 1140); x.clip();   // antes de subir, a lanterna está atrás do balcão
    if (e.naMao || e.preso) p(21, e.naMao, lanterna[e.acende > 0 ? 1 : 0], { px: lampPos[0], py: lampPos[1], rot: e.lampRot, sx: 1 + 0.12 * Math.sin(Math.PI * Math.min(1, e.acende)) });
    x.restore();
    for (let i = 0; i < 9; i++) {
      const b = e.bandeira(i), f = i / 8;
      if (b > 0) p(40 + i, b < 1, flamulas[i % 5], { px: 62 + f * 596, py: 578 + Math.sin(f * Math.PI) * 26, sx: 1, sy: Math.max(0.05, b), rot: 0.06 * Math.sin(Math.floor(t * 4) + i) + (0.5 - f) * 0.16 });
    }
    duas(toldo, { px: 360, py: 345 });
    duas(balcao, { px: 360, py: 1115 });

    if (t < 2.9) { const q = puxoes(parte(t, 0, 2.8), 6); p(50, true, folhinha, { px: 1010 - q * 1100, py: 1262 - Math.abs(Math.sin(q * 11)) * 60, rot: -q * 9, sx: 1.2 }, 1.5); }
    const cheiro = () => e.fita.forEach(([de, ate], i) => fita(x, i, de, ate, t));
    if (t >= 4.4) cheiro();   // o cliente passa na frente da fita
    const c = e.cliente;
    if (t >= 4.4) { const m = mao(t, 60, true, 1); pessoa(x, cliente, { px: c.px + m.dx, py: CLIENTE[1] - c.pulo + m.dy, rot: c.ginga + m.rot, esq: c.esq, dir: c.dir, inclina: c.inclina, humor: "feliz" }, { frente: cabeloCli, corpo: cachecol, yCorpo: -104 }); }
    duas(vaso, { px: 880, py: 1830, sx: 1.1 });
    confetes.forEach((k, i) => {
      const q = t - 6.15 - k.d; if (q < 0) return;
      por(x, confete[k.i], { px: k.x + Math.sin(q * 4 + k.g) * 26, py: -30 + q * k.v * 1.5, rot: k.g + q * 4, sx: 1.2, sy: 1.2 * Math.max(0.2, Math.abs(Math.cos(q * 6 + k.g))) });
    });

    // manhã cinzenta: uma sombra sobre tudo, com abertura no rosto e na lanterna
    const escuro = 1 - e.luz, tremula = 1 + mao(t, 90, true).dx * 0.015;
    const luzL = [lampPos[0], lampPos[1] + 90];
    if (escuro > 0) {
      nx.globalCompositeOperation = "source-over"; nx.clearRect(0, 0, W, H);
      nx.fillStyle = `rgba(84,94,120,${0.2 * escuro})`; nx.fillRect(0, 0, W, H);
      nx.globalCompositeOperation = "destination-out";
      brilho(nx, pd[0], pd[1] - 320, 380, "0,0,0", 1);
      if (e.acende > 0) { brilho(nx, ...luzL, 560 * tremula, "0,0,0", 1); brilho(nx, 420, 1080, 460, "0,0,0", 0.9); }
      x.save(); x.globalCompositeOperation = "multiply"; x.drawImage(sombra, 0, 0); x.restore();
    }
    if (e.acende > 0) {
      x.save(); x.globalCompositeOperation = "soft-light"; brilho(x, ...luzL, 520 * tremula, "255,190,90", 0.8 * (0.3 + 0.7 * escuro));
      x.globalCompositeOperation = "screen"; brilho(x, ...luzL, 190 * tremula, "255,170,80", 0.5 * (0.35 + 0.65 * escuro)); x.restore();
    }
    if (t < 4.4) cheiro();   // por cima da sombra: a cor quente do cheiro guia o olhar
    duas(moldura, {});
  };
}
