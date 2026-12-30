// Cena padrão do estilo: o barco perdido e o farol, em 8 segundos.
// 'animar' diz onde cada peça está em cada instante; 'desenhar' monta o papel.
import { LARGURA as W, ALTURA as H, tela, recorte, bolha, folha, peca, por, nuvem, onda, porOnda, fio, estrela, boneco, sorteio, paleta } from "/estilos/papel-recortado/pecas.js";
import { DESENHOS_POR_SEGUNDO as DPS, passo, parte, solta, passa, puxoes, poses, troca, mao } from "/estilos/papel-recortado/movimento.js";

export const DURACAO = 8;
export const FOTO = 4.5;     // o instante da imagem parada: o barco foi encontrado
const CEU = [345, 480];
const CHAO = [1010, 1104];   // ponto fixo do conjunto da ilha
const LAMPADA = [842, 454];  // posição da lâmpada com a ilha em tamanho cheio

function animar(t) {
  const calma = solta(parte(t, 3.9, 6.2)), forca = 1 - 0.74 * calma;
  const fase = (t / (1.45 + 1.1 * calma)) * Math.PI * 2;
  const remo = puxoes(parte(t, 5.0, 6.7), 5);   // o barco vem em cinco empurrões
  const ilha = 0.9 + 0.1 * puxoes(parte(t, 4.7, 6.3), 4);
  const festa = Math.sin((t - 6.5) * 9);
  return {
    t, forca, fase, ilha,
    barco: {
      x: 366 - 44 * remo + Math.sin(fase * 0.5) * 10 * forca, y: 1176 + Math.sin(fase) * 30 * forca,
      rot: -0.17 * forca * Math.cos(fase * 1) + 0.02,
    },
    menino: {
      humor: troca(t, [[0, "triste"], [3.62, "surpreso"], [4.35, "feliz"]]),
      esq: poses(t, [[0, 2.12], [0.7, 2.28], [1.3, 1.9], [2.2, 2.1], [3.7, 2.2], [5.1, 1.5], [6.4, 2.2]]) + (t > 6.5 ? festa * 0.12 : 0),
      dir: poses(t, [[0, 0.45], [0.9, 0.7], [1.6, 0.35], [3.7, 1.7], [4.0, 2.2], [5.1, 1.2], [6.3, 2.05]]) + (t > 6.5 ? festa * 0.16 : 0),
      inclina: poses(t, [[0, 0.06], [0.75, -0.13], [1.55, 0.13], [2.5, 0.02], [3.6, 0.12], [4.3, -0.05], [6.3, 0.1]]),
    },
    lampiaoRot: Math.sin(fase + 0.6) * 0.3 * forca,
    faroleiro: {
      humor: troca(t, [[0, "triste"], [1.15, "surpreso"], [2.5, "feliz"]]),
      esq: poses(t, [[0, 0.3], [1.15, 1.95], [1.95, 0.5], [2.6, 1.7], [4.1, 2.15], [4.65, 0.1]]),
      dir: poses(t, [[0, 0.35], [1.15, 1.2], [1.95, 1.9], [2.25, 0.4], [4.1, 2.1], [4.65, 0.1]]),
      inclina: poses(t, [[0, 0.04], [0.6, -0.1], [1.15, -0.04], [2.6, -0.12]]),
      desce: solta(parte(t, 5.0, 5.3)),
    },
    noChao: {
      larg: passa(parte(t, 5.35, 5.65)), anda: puxoes(parte(t, 5.6, 6.5), 4), pulo: Math.abs(Math.sin(parte(t, 5.6, 6.5) * Math.PI * 4)),
      esq: poses(t, [[5.3, 0.5], [6.35, 1.95]]) + (t > 6.5 ? festa * 0.13 : 0), dir: poses(t, [[5.3, 0.5], [6.45, 2.2]]) - (t > 6.5 ? festa * 0.13 : 0),
    },
    acende: passa(parte(t, 2.2, 2.5)),
    leque: [0, 1, 2].map((i) => passa(parte(t, 2.42 + i * 0.12, 2.72 + i * 0.12)) * (1 - solta(parte(t, 4.95 + (2 - i) * 0.1, 5.25 + (2 - i) * 0.1)))),
    mira: [poses(t, [[0, 40], [2.95, 180], [3.3, 450], [3.62, 366]], 0.36), poses(t, [[0, 640], [2.95, 860], [3.3, 1130], [3.62, 1040]], 0.36)],
    chuva: 1 - parte(t, 3.7, 4.7),
    nuvens: 0.12 * puxoes(parte(t, 2.4, 3.2), 2) + 0.88 * puxoes(parte(t, 4.2, 5.7), 4), nuvensMexem: t > 2.4 && t < 5.75,
    lua: puxoes(parte(t, 4.6, 5.3), 3), sol: passa(parte(t, 5.3, 6.1)), giroSol: Math.floor(Math.max(0, t - 5.3) * 3) * 0.06,
    ceu: [0, 1, 2, 3].map((i) => puxoes(parte(t, 4.95 + i * 0.2, 5.5 + i * 0.2), 2)),
    mar: [0, 1, 2, 3, 4].map((i) => puxoes(parte(t, 5.0 + i * 0.17, 5.55 + i * 0.17), 2)),
    vira: parte(t, 5.25, 5.75), luz: Math.round(parte(t, 5.0, 6.0) * 5) / 5,
  };
}

export function montar(cor) {
  const N = paleta(cor).noturno;
  const reto = { suave: false };

  // Céu: folhas furadas, uma na frente da outra, como um túnel de papel.
  const aneis = [[235, 215], [400, 370], [590, 560], [800, 790]].map(([rx, ry], i) =>
    peca(W + 80, H, 40, 0, (x, c) => folha(x, recorte([[-40, -40], [W + 40, -40], [W + 40, 1500], [-40, 1500]], reto),
      c(N.ceu[i], ["#ffd08f", "#fbb67c", "#f49a78", "#e58079"][i]),
      { furo: bolha(...CEU, rx, ry, 20 + i, 0.07, 16), altura: 20, brilho: 0.2 })));

  const lua = peca(260, 260, 130, 130, (x) => {
    folha(x, bolha(0, 0, 104, 104, 31, 0.012), "#f4ecd2", { altura: 12 });
    for (const [a, b, r] of [[-34, -26, 19], [30, 12, 25], [-18, 44, 13]]) folha(x, bolha(a, b, r, r, 32 + r, 0.05, 9), "#dfd3b4", { altura: 0 });
  });
  const sol = peca(460, 460, 230, 230, (x) => {
    const raios = Array.from({ length: 36 }, (_, i) => {
      const a = (i / 36) * Math.PI * 2, r = i % 2 ? 168 : 218;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    folha(x, recorte(raios, { ...reto, semente: 33 }), "#ffb84d", { altura: 12 });
    folha(x, bolha(0, 0, 150, 150, 34, 0.012), "#ffd769", { altura: 9 });
    folha(x, bolha(0, 0, 112, 112, 35, 0.014), "#ffe79a", { altura: 5 });
  });

  const estrelas = [[88, 300, 24], [190, 175, 17], [520, 150, 20], [640, 300, 16], [985, 250, 18]]
    .map(([px, py, r], i) => ({ px, py, p: estrela(r * 1.15, "#fff3b0", 40 + i) }));

  const nN = [["#4a5578", "#5b678c"], ["#3d4769", "#4c577b"]], nD = [["#fff1e0", "#ffffff"], ["#ffe3cf", "#fff4e8"]];
  const nuvens = [
    { p: nuvem(640, 350, 61, nN[1], nD[1]), x: 210, y: 330, vai: -300 },
    { p: nuvem(560, 300, 62, nN[0], nD[0]), x: 560, y: 215, vai: 330 },
    { p: nuvem(470, 250, 63, nN[0], nD[0]), x: 110, y: 540, vai: -190 },
    { p: nuvem(420, 225, 64, nN[1], nD[1]), x: 560, y: 420, vai: 470 },
  ];

  const ondas = [
    onda(270, 74, 71, ["#4f83a3", N.mar[0]], ["#c5ebdf", "#8fd0c8"]),
    onda(330, 92, 72, ["#457799", N.mar[1]], ["#aee0d6", "#67b9b6"]),
    onda(390, 104, 73, ["#3a6a8e", N.mar[2]], ["#93d2cc", "#439fa6"]),
    onda(460, 112, 74, ["#305c80", N.mar[3]], ["#78c2c2", "#2d8795"]),
    onda(540, 118, 75, ["#274e71", N.mar[4]], ["#5fb1b6", "#1f6e80"]),
  ];

  const rocha = peca(620, 720, 0, 0, (x, c) => {
    folha(x, recorte([[22, 82], [95, 40], [230, 22], [620, 10], [620, 720], [110, 720], [66, 420], [6, 210]], { ...reto, semente: 80, tremor: 5 }), c("#474a66", "#8a6a63"), { altura: 18 });
    folha(x, recorte([[120, 150], [330, 118], [620, 128], [620, 720], [200, 720], [170, 420], [96, 290]], { ...reto, semente: 81, tremor: 5 }), c("#3a3c57", "#775953"), { altura: 9 });
    folha(x, recorte([[270, 240], [620, 220], [620, 720], [330, 720]], { ...reto, semente: 82, tremor: 5 }), c("#2f3049", "#654a47"), { altura: 9 });
    const grama = [[8, 92], [92, 30], [230, 8], [620, -4], [620, 44]];
    for (let g = 600; g > 20; g -= 26) grama.push([g, 52 + (g < 120 ? (120 - g) * 0.42 : 0) + (Math.round(g / 26) % 2 ? 20 : 0)]);
    folha(x, recorte(grama, { ...reto, semente: 83 }), c("#3f7a70", "#7fae62"), { altura: 9 });
  });

  const farol = peca(420, 840, 230, 820, (x, c) => {
    const lado = (y) => 98 + (y / 560) * 34;  // y vai de 0 (base) a -560
    const faixa = (a, b, folga) => [[-lado(a) - folga, a], [lado(a) + folga, a], [lado(b) + folga, b], [-lado(b) - folga, b]];
    folha(x, recorte(faixa(0, -560, 0), { ...reto, semente: 90 }), c("#d9d3cf", "#fff6e6"), { altura: 18 });
    for (const [a, b] of [[-20, -128], [-236, -344], [-452, -556]])
      folha(x, recorte(faixa(a, b, 5), { ...reto, semente: 91 - a }), c("#b8434b", "#e2574c"), { altura: 6 });
    folha(x, recorte([[-36, 4], [-36, -92], [-22, -122], [0, -132], [22, -122], [36, -92], [36, 4]], { semente: 92 }), c("#5f3a3a", "#8a4b3a"), { altura: 5 });
    folha(x, bolha(20, -50, 5, 5, 93, 0, 8), "#f2c14e", { altura: 2 });
    for (const y of [-182, -396]) {
      folha(x, recorte([[-24, y + 34], [-24, y - 16], [0, y - 36], [24, y - 16], [24, y + 34]], { semente: 94 }), c("#8b8791", "#e8c9a4"), { altura: 5 });
      folha(x, recorte([[-15, y + 26], [-15, y - 12], [0, y - 25], [15, y - 12], [15, y + 26]], { semente: 95 }), c("#f6c667", "#5fa9b8"), { altura: 0 });
    }
    folha(x, recorte([[-60, -574], [60, -574], [60, -730], [-60, -730]], { ...reto, semente: 96 }), c("#26304f", "#bfe3e2"), { altura: 8 });
    for (const px of [-56, 56]) folha(x, recorte([[px - 4, -574], [px + 4, -574], [px + 4, -730], [px - 4, -730]], { ...reto, semente: 97 }), c("#7a2d3a", "#b8434b"), { altura: 3 });
    folha(x, recorte([[-82, -724], [-64, -766], [-28, -792], [28, -792], [64, -766], [82, -724]], { semente: 98 }), c("#a83a45", "#e2574c"), { altura: 9 });
    folha(x, bolha(0, -802, 13, 13, 99, 0, 9), "#f2c14e", { altura: 4 });
    folha(x, recorte([[-206, -574], [142, -574], [126, -548], [-186, -548]], { ...reto, semente: 100 }), c("#7a2d3a", "#b8434b"), { altura: 12 });
  });
  const grade = peca(400, 80, 230, 70, (x, c) => {
    const cor = c("#e7dfd9", "#fff6e6");
    for (let px = -198; px <= 134; px += 33.2) folha(x, recorte([[px - 3, 0], [px + 3, 0], [px + 3, -52], [px - 3, -52]], { ...reto, tremor: 0.6 }), cor, { altura: 3 });
    folha(x, recorte([[-206, -48], [142, -48], [142, -57], [-206, -57]], { ...reto, tremor: 1 }), cor, { altura: 4 });
  });

  const bulbo = [["#8d93ab", "#6d7390"], ["#ffd86b", "#fff6d0"]].map(([fora, dentro]) => peca(120, 120, 60, 60, (x) => {
    folha(x, bolha(0, 0, 46, 46, 105, 0.015), fora, { altura: 5 });
    folha(x, bolha(0, 0, 33, 33, 106, 0.015), dentro, { altura: 3 });
  }));
  const lampiao = [0, 1].map((aceso) => peca(70, 110, 35, 6, (x) => {
    folha(x, recorte([[-13, 20], [-9, 2], [9, 2], [13, 20], [8, 20], [5, 7], [-5, 7], [-8, 20]], reto), "#3a2a2f", { altura: 3 });
    folha(x, recorte([[-24, 30], [0, 14], [24, 30]], { ...reto, semente: 160 }), "#c9473f", { altura: 4 });
    folha(x, recorte([[-20, 30], [20, 30], [24, 78], [-24, 78]], { ...reto, semente: 161 }), aceso ? "#ffcf5a" : "#ead9b8", { altura: 5 });
    folha(x, bolha(0, 56, 9, 15, 162, 0.03, 9), aceso ? "#fffbe2" : "#d6c19a", { altura: 0 });
    folha(x, recorte([[-27, 76], [27, 76], [24, 88], [-24, 88]], { ...reto, semente: 163 }), "#c9473f", { altura: 4 });
  }))

  // Barco dobrado, no jeito de origami.
  const barcoTras = peca(360, 200, 180, 150, (x, c) => {
    folha(x, recorte([[-172, -72], [172, -72], [96, 10], [-96, 10]], { ...reto, semente: 110 }), c("#a9a3b8", "#d9cdc4"), { altura: 7 });
  });
  const barcoFrente = peca(360, 170, 180, 90, (x, c) => {
    folha(x, recorte([[-172, -72], [-84, -26], [84, -26], [172, -72], [104, 62], [-104, 62]], { ...reto, semente: 111 }), c("#f1ece6", "#ffffff"), { altura: 11 });
    folha(x, recorte([[-172, -72], [-84, -26], [-20, 62], [-104, 62]], { ...reto, semente: 112 }), c("#d8d2dc", "#f3ece4"), { altura: 3 });
    folha(x, recorte([[-128, 10], [128, 10], [117, 34], [-117, 34]], { ...reto, semente: 113 }), "#e2574c", { altura: 3 });
  });

  const menino = boneco({ casaco: "#f5b82e", detalhe: "#d98e1c", pele: "#d99a74", calca: "#3d5a80", chapeu: "capuz", corChapeu: "#f7bd35", forro: "#a8620f", manga: "#eda91f", semente: 120 });
  const faroleiro = boneco({ casaco: "#3f5f9e", detalhe: "#f2c14e", pele: "#f0c3a0", calca: "#2b2f4a", chapeu: "quepe", corChapeu: "#35508a", barba: "#f7f3ec", manga: "#35548f", semente: 140 });

  const gota = peca(8, 54, 4, 27, (x) => folha(x, recorte([[-2.5, -26], [2.5, -26], [2.5, 26], [-2.5, 26]], { ...reto, tremor: 0.6 }), "#9fc3de", { altura: 3 }));
  const rc = sorteio(9), chuva = Array.from({ length: 46 }, () => [rc() * 1300, rc() * 1100, rc()]);

  const moldura = peca(W + 80, H + 80, 40, 40, (x, c) => folha(x, recorte([[-40, -40], [W + 40, -40], [W + 40, H + 40], [-40, H + 40]], reto), c(N.moldura, "#b9575c"), { brilho: 0.12,
    furo: recorte([[26, 60], [300, 30], [620, 46], [900, 28], [1052, 70], [1040, 520], [1056, 1000], [1042, 1500], [1052, 1862], [760, 1890], [420, 1874], [150, 1892], [30, 1856], [42, 1380], [24, 900], [40, 420]], { semente: 150, tremor: 2.4 }), altura: 26,
  }));

  const noite = tela(W, H), nx = noite.getContext("2d");
  const cone = (o, alvo, abre, longe) => {
    const a = Math.atan2(alvo[1] - o[1], alvo[0] - o[0]), p = new Path2D(), r = 30;
    p.moveTo(o[0] - Math.sin(a) * r, o[1] + Math.cos(a) * r);
    p.lineTo(o[0] + Math.cos(a + abre) * longe, o[1] + Math.sin(a + abre) * longe);
    p.lineTo(o[0] + Math.cos(a - abre) * longe, o[1] + Math.sin(a - abre) * longe);
    p.lineTo(o[0] + Math.sin(a) * r, o[1] - Math.cos(a) * r);
    p.closePath();
    return p;
  };
  const brilho = (x, px, py, r, cor, forca) => {
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${cor},${forca})`);
    g.addColorStop(0.45, `rgba(${cor},${forca * 0.5})`);
    g.addColorStop(1, `rgba(${cor},0)`);
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  };
  const fundo = [N.fundo, "#ffe6b3"];

  function desenhar(x, tempo = 0) {
    const t = passo(tempo) / DPS, e = animar(t);
    // Põe a peça com o errinho da mão.
    const p = (id, mexe, peca_, o, forca = 1) => {
      const m = mao(t, id, mexe, forca);
      por(x, peca_, { ...o, px: (o.px || 0) + m.dx, py: (o.py || 0) + m.dy, rot: (o.rot || 0) + m.rot });
    };
    const lamp = [CHAO[0] + (LAMPADA[0] - CHAO[0]) * e.ilha, CHAO[1] + (LAMPADA[1] - CHAO[1]) * e.ilha];
    const tremula = 0.94 + mao(t, 900, true).dx * 0.02;
    x.globalCompositeOperation = "source-over";
    x.globalAlpha = 1;
    x.fillStyle = fundo[0]; x.fillRect(0, 0, W, H);
    if (e.ceu[0] > 0) { x.fillStyle = fundo[1]; x.fillRect(0, (1 - e.ceu[0]) * 1300, W, H); }

    // céu: a lua é puxada pelo fio, o sol é empurrado por baixo
    if (e.sol > 0) p(1, e.sol < 1, sol, { px: CEU[0], py: CEU[1] + (1 - e.sol) * 760, rot: e.giroSol });
    if (e.lua < 1) { const y = CEU[1] - 10 - e.lua * 760; fio(x, CEU[0], -10, y - 100); p(2, e.lua > 0, lua, { px: CEU[0], py: y }); }
    aneis.forEach((a, i) => {
      if (e.ceu[i] < 1) por(x, a);
      if (e.ceu[i] > 0) p(3 + i, e.ceu[i] < 1, a, { py: (1 - e.ceu[i]) * 1560, dia: 1 }, 0.6);
    });
    estrelas.forEach((s, i) => {
      const y = s.py - puxoes(parte(t, 4.5 + i * 0.08, 5.2 + i * 0.08), 3) * 760;
      if (y < -40) return;
      const m = mao(t, 20 + i, false, 2);
      fio(x, s.px, -10, y - 14, 0.35);
      por(x, s.p, { px: s.px, py: y, rot: m.rot * 5 });
    });
    nuvens.forEach((n, i) => {
      const px = n.x + n.vai * e.nuvens, y = n.y - e.nuvens * 60, m = mao(t, 30 + i, e.nuvensMexem, 1.5);
      fio(x, px - 90 + m.dx, -10, y - 40, 0.3); fio(x, px + 90 + m.dx, -10, y - 40, 0.3);
      por(x, n.p, { px: px + m.dx, py: y + m.dy, rot: m.rot * 1.6 });
      if (e.luz > 0) por(x, n.p, { px: px + m.dx, py: y + m.dy, rot: m.rot * 1.6, dia: 1, alfa: e.luz });
    });
    chuva.forEach(([a, b, c]) => {
      if (c > e.chuva) return;
      const q = (t * 900 * (1 + c * 0.4) + b) % 1300;
      por(x, gota, { px: a - q * 0.18, py: q - 60, rot: 0.18, alfa: 0.9 });
    });

    // mar: cada faixa balança presa numa vareta; no amanhecer entra a folha clara por baixo
    const faixa = (i, py, sentido) => {
      const f = e.fase + i * 1.7, m = mao(t, 40 + i, true, 0.7), alto = 0.42 + 0.58 * e.forca;
      const o = { py: py + Math.sin(f) * 17 * e.forca + m.dy, desliza: 60 + i * 97 + sentido * Math.cos(f) * 46 * e.forca + m.dx, alto };
      if (e.mar[i] < 1) porOnda(x, ondas[i], { ...o, dia: 0 });
      if (e.mar[i] > 0) porOnda(x, ondas[i], { ...o, py: o.py + (1 - e.mar[i]) * (1980 - py), dia: 1 });
    };
    faixa(0, 1096, 1);

    // ilha, farol e faroleiro
    x.save();
    x.translate(...CHAO); x.scale(e.ilha, e.ilha); x.translate(-CHAO[0], -CHAO[1]);
    const giro = Math.cos(e.vira * Math.PI);   // o farol gira como um cartão e mostra o lado do dia
    if (e.faroleiro.desce < 1) {
      const m = mao(t, 60, t > 1 && t < 4.6);
      faroleiro(x, { px: 716 + m.dx + solta(parte(t, 4.7, 5.0)) * 126, py: 538 + m.dy + e.faroleiro.desce * 250, escala: 1.2, ...e.faroleiro });
    }
    p(61, e.vira > 0 && e.vira < 1, farol, { px: LAMPADA[0], py: CHAO[1], sx: Math.max(0.06, Math.abs(giro)), sy: 1, dia: giro < 0 ? 1 : 0 }, 0.5);
    p(62, false, grade, { px: LAMPADA[0], py: 534, sx: Math.max(0.06, Math.abs(giro)), sy: 1, dia: giro < 0 ? 1 : 0 }, 0.5);
    por(x, rocha, { px: 566, py: 1062 });
    if (e.luz > 0) por(x, rocha, { px: 566, py: 1062, dia: 1, alfa: e.luz });
    if (e.noChao.larg > 0) {
      const m = mao(t, 63, t < 6.6, 1.3), n = e.noChao;
      faroleiro(x, { px: 842 - 132 * n.anda + m.dx, py: 1112 - n.pulo * 26 + m.dy, rot: m.rot * 2, larg: n.larg, escala: 1.4, esq: n.esq, dir: n.dir, humor: "feliz", inclina: -0.08 });
    }
    x.restore();

    // facho: três folhas translúcidas que se abrem como leque, presas na lâmpada
    if (e.leque[0] > 0) {
      x.save();
      [[0.29, "255,196,88", 0.32], [0.19, "255,208,104", 0.38], [0.1, "255,232,156", 0.55]].forEach(([abre, c, a], i) => {
        if (e.leque[i] <= 0) return;
        x.fillStyle = `rgba(${c},${a * tremula})`;
        x.fill(cone(lamp, e.mira, abre * e.leque[i], 1700));
      });
      x.restore();
    }
    if (e.vira < 0.5) p(64, e.acende > 0 && e.acende < 1, bulbo[e.acende > 0 ? 1 : 0], { px: lamp[0], py: lamp[1], sx: (0.86 + 0.24 * e.acende) * e.ilha * Math.max(0.06, giro), sy: (0.86 + 0.24 * e.acende) * e.ilha });

    faixa(1, 1186, -1);

    // barco, menino e lampião
    const b = e.barco, mb = mao(t, 70, true, 1.1);
    x.save();
    x.translate(b.x + mb.dx, b.y + mb.dy); x.rotate(b.rot + mb.rot); x.scale(1.5, 1.5);
    por(x, barcoTras, { dia: e.luz });
    menino(x, { px: 0, py: 40, escala: 1.12, ...e.menino, segura: { peca: lampiao[e.luz < 1 ? 1 : 0], rot: e.lampiaoRot - b.rot } });
    por(x, barcoFrente, { dia: e.luz });
    x.restore();
    const ombro = [-37 * 1.12, 40 - 100 * 1.12], br = 98 * 1.12;
    const ml = [ombro[0] - Math.sin(e.menino.esq) * br, ombro[1] + Math.cos(e.menino.esq) * br + 60];
    const co = Math.cos(b.rot), se = Math.sin(b.rot), lampi = [b.x + 1.5 * (ml[0] * co - ml[1] * se), b.y + 1.5 * (ml[0] * se + ml[1] * co)];

    faixa(2, 1296, 1); faixa(3, 1432, -1); faixa(4, 1600, 1);

    // noite: uma sombra sobre tudo, com buracos onde a luz chega
    const escuro = 1 - e.luz;
    if (escuro > 0) {
      nx.globalCompositeOperation = "source-over";
      nx.clearRect(0, 0, W, H);
      nx.fillStyle = `rgba(8,14,50,${0.62 * escuro})`; nx.fillRect(0, 0, W, H);
      nx.globalCompositeOperation = "destination-out";
      brilho(nx, ...CEU, 400, "0,0,0", 0.75 * (1 - e.lua));
      brilho(nx, b.x, b.y - 170, 330, "0,0,0", 1);
      brilho(nx, ...lampi, 400 * tremula, "0,0,0", 1);
      brilho(nx, lamp[0] - 130 * e.ilha, lamp[1] - 10, 190, "0,0,0", 0.75);
      if (e.acende > 0) brilho(nx, ...lamp, 380, "0,0,0", 1);
      if (e.leque[0] > 0) {
        nx.save(); nx.filter = "blur(16px)"; nx.fillStyle = "rgba(0,0,0,.95)";
        nx.fill(cone(lamp, e.mira, 0.28 * e.leque[0], 1700)); nx.restore();
      }
      x.save(); x.globalCompositeOperation = "multiply"; x.drawImage(noite, 0, 0);
      x.globalCompositeOperation = "soft-light";
      brilho(x, ...lampi, 420 * tremula, "255,190,80", 0.75 * escuro);
      x.globalCompositeOperation = "screen";
      brilho(x, ...lampi, 150 * tremula, "255,180,70", 0.55 * escuro);
      if (e.acende > 0) brilho(x, ...lamp, 200 * tremula, "255,214,120", 0.85 * escuro);
      x.restore();
    }
    por(x, moldura);
    if (e.luz > 0) por(x, moldura, { dia: 1, alfa: e.luz });
  }
  return desenhar;
}
