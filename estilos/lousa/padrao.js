// Cena padrão: o barco perdido é encontrado pelo farol. A noite é o próprio quadro sem giz.
import { sorteio } from "/estilos/comum/base.js";
import * as P from "/estilos/lousa/pecas.js";

const LAMPADA = [861, 505], AMARELO = "#ffd45e";

// Facho em fatias: cada passada do lado do giz sai da lâmpada e se abre.
function facho(q, mira, abre, longe, po = 1) {
  const r = sorteio(3), n = 44, a0 = Math.atan2(mira[1] - LAMPADA[1], mira[0] - LAMPADA[0]);
  const ponto = (a, d) => [LAMPADA[0] + Math.cos(a) * d, LAMPADA[1] + Math.sin(a) * d];
  for (const [k, forca] of [[1, 0.24], [0.62, 0.2], [0.34, 0.26]]) P.hachura(q, [ponto(a0 - abre * k, 40), ponto(a0 - abre * k, longe), ponto(a0 + abre * k, longe), ponto(a0 + abre * k, 40)], AMARELO, { pressao: 0.12, risco: 30, angulo: a0, esfumado: forca * po });
  for (let i = 0; i < n; i++) {
    const k = (i / (n - 1)) * 2 - 1, a = a0 + abre * k, d = abre / n;
    P.hachura(q, [ponto(a - d, 50), ponto(a - d, longe * (0.86 + r() * 0.14)), ponto(a + d, longe * (0.86 + r() * 0.14)), ponto(a + d, 50)], Math.abs(k) < 0.35 ? "#fff0b0" : AMARELO, { pressao: (0.3 + r() * 0.4) * (1 - Math.abs(k) * 0.45), risco: 16, angulo: a });
  }
}

function lampiao(q) {   // pendurado na mão: o braço chega de baixo, então ele cai para +y do quadro
  P.esfumar(q, 0, 62, 150, AMARELO, 0.9);
  P.linha(q, P.suave([[-20, 32], [-14, 4], [14, 4], [20, 32]], false), "#e8dcc4", 6);
  P.forma(q, P.suave([[-27, 38], [0, 18], [27, 38]]), "#e2574c", { contorno: 2, risco: 6, volume: 4 });
  P.forma(q, [[-24, 38], [24, 38], [29, 92], [-29, 92]], "#ffd257", { contorno: 3, risco: 8, volume: 5, corContorno: "#fff6d8", sombra: "#f2a53a" });
  P.mancha(q, P.suave([[0, 44], [11, 66], [0, 82], [-11, 66]]), "#fffdf0");
  P.forma(q, [[-33, 92], [33, 92], [30, 105], [-30, 105]], "#e2574c", { contorno: 2, risco: 6, volume: 3 });
}

function farol(q, c) {
  const lado = (y) => 62 + ((y - 605) / 470) * 22, anel = (a, b) => [[LAMPADA[0] - lado(a), a], [LAMPADA[0] + lado(a), a], [LAMPADA[0] + lado(b), b], [LAMPADA[0] - lado(b), b]];
  const f = { volume: 26, risco: 14, contorno: 3, angulo: 0.12, halo: 2 }, luz = q.luz;
  q.luz = [-0.95, -0.3];   // a torre recebe a luz do facho e da lua, pela esquerda
  [605, 699, 793, 887, 981, 1080].forEach((y, i, todos) => { if (i < 5) P.forma(q, anel(y, todos[i + 1]), i % 2 ? "#f4ecdf" : "#d9493f", { ...f, sombra: i % 2 ? "#7f8aa0" : "#7c2430" }); });
  for (const y of [742, 934]) {
    const arco = (k) => P.suave([[861 - 21 * k, y + 30 * k], [861 - 21 * k, y - 14 * k], [861, y - 36 * k], [861 + 21 * k, y - 14 * k], [861 + 21 * k, y + 30 * k]]);
    P.forma(q, arco(1), "#6d5a58", { contorno: 2, volume: 0, risco: 6 }); P.forma(q, arco(0.64), "#ffd257", { contorno: 0, volume: 4, risco: 6, halo: 0 });
  }
  P.forma(q, P.suave([[832, 1082], [832, 1024], [861, 996], [890, 1024], [890, 1082]]), "#6a3a30", { contorno: 3, volume: 5, risco: 7 }); P.mancha(q, P.elipse(880, 1046, 4), "#ffe08a");
  q.luz = luz;
}

export function montar(cor) {
  const q = P.criarQuadro(cor, [0.72, -0.7]), c = q.paleta;
  return (x, t = 0) => {
    P.limpar(q, t);

    // céu da noite
    P.ceu(q, { cor: c.noite, ate: 1200, forca: 0.3 });
    P.lua(q, 345, 470, 106);
    for (const [a, b, r] of [[88, 290, 17], [190, 165, 14], [520, 130, 15], [640, 330, 13], [985, 250, 19], [1000, 640, 12], [575, 640, 12], [90, 760, 14]]) P.estrela(q, a, b, r);
    const noturna = { cor: P.mistura(c.noite, c.nuvem, 0.35), sombra: P.escura(c.noite, 0.35), cheio: 0.62 };
    q.forca = 0.62; P.nuvem(q, 830, 265, 380, 12, noturna); P.nuvem(q, 130, 610, 250, 15, noturna);
    q.forca = 0.8; P.nuvem(q, 165, 345, 330, 11, noturna); P.nuvem(q, 590, 235, 300, 14, noturna);

    q.forca = 0.6; P.onda(q, 1108, 130, c.mar[0], { altura: 40, passo: 330 });
    q.forca = 1;
    facho(q, [350, 1060], 0.27, 1050);

    // ilha, farol e faroleiro
    P.pessoa(q, "faroleiro", { x: 728, y: 688, escala: 0.56, esq: [2.05, 0.35], dir: [0.5, 0.5], inclina: -0.06, pernas: false });
    const peca = { volume: 8, risco: 9, contorno: 3 };
    P.forma(q, [[806, 592], [916, 592], [916, 432], [806, 432]], "#3d5f86", peca);
    P.esfumar(q, ...LAMPADA, 300, AMARELO, 0.85);
    P.forma(q, P.suave([[776, 438], [796, 396], [836, 366], [886, 366], [926, 396], [946, 438], [861, 446]]), "#d9493f", { ...peca, volume: 13 });
    P.forma(q, P.elipse(861, 355, 13), "#f2c14e", { ...peca, volume: 4 });
    for (const px of [808, 914]) P.forma(q, [[px - 5, 446], [px + 5, 446], [px + 5, 592], [px - 5, 592]], "#b8434b", { ...peca, volume: 2, contorno: 2 });
    farol(q, c);
    P.forma(q, [[672, 586], [990, 586], [972, 614], [690, 614]], "#b8434b", peca);
    for (let px = 682; px <= 980; px += 33) P.linha(q, [[px, 584], [px, 540]], "#fff6e6", 6, { pressao: 1 });
    P.linha(q, [[674, 538], [988, 538]], "#fff6e6", 9, { pressao: 1 });
    q.forca = 0.8; facho(q, [350, 1060], 0.27, 300, 0); q.forca = 1;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.2, r = i % 2 ? 84 : 104; P.linha(q, [[861 + Math.cos(a) * 60, 505 + Math.sin(a) * 60], [861 + Math.cos(a) * r, 505 + Math.sin(a) * r]], "#fff0b0", 7); }
    P.forma(q, P.elipse(...LAMPADA, 46), AMARELO, { contorno: 4, volume: 0, risco: 9, corContorno: "#fff6d0" }); P.mancha(q, P.elipse(...LAMPADA, 33), "#fffdf2");
    P.forma(q, P.suave([[630, 1190], [660, 1120], [760, 1078], [900, 1066], [1100, 1060], [1100, 1300], [640, 1300]]), c.rocha, { volume: 22, risco: 16, angulo: 1.2 });
    P.forma(q, P.suave([[628, 1134], [690, 1086], [780, 1066], [920, 1058], [1100, 1050], [1100, 1108], [960, 1104], [900, 1126], [820, 1106], [750, 1134], [690, 1120]]), c.grama, { volume: 12, risco: 11, sombra: c.gramaEscura });
    for (let i = 0; i < 8; i++) P.tufo(q, 690 + i * 48 + (i > 2 ? 40 : 0), 1082 - i * 2, 24, c.grama, i);

    P.onda(q, 1216, 60, c.mar[1], { altura: 56, passo: 430 });

    // barco, menino e lampião
    P.em(q, { x: 372, y: 1196, giro: -0.035, escala: 1.08 }, () => {
      P.forma(q, P.suave([[-252, -100], [0, -72], [252, -112], [150, -10], [-150, -10]]), "#8a6a58", { volume: 12, risco: 12 });
      P.pessoa(q, "menino", { y: 226, escala: 0.92, esq: [2.05, 0.3], dir: [2.0, 0.4], pernas: false, cabecaGira: 0.06, segura: { esq: () => P.em(q, { giro: -Math.PI - 2.35, y: -14 }, () => lampiao(q)) } });
      const casco = P.suave([[-262, -104], [-150, -52], [0, -38], [150, -56], [262, -118], [226, 14], [168, 96], [0, 108], [-168, 96], [-222, 20]]);
      P.forma(q, casco, "#f4efe4", { volume: 26, risco: 15, sombra: "#7f8aa0", corContorno: "#ffffff" });
      P.forma(q, P.suave([[-226, 8], [0, 34], [228, 0], [212, 38], [0, 74], [-208, 46]]), "#e2574c", { volume: 8, risco: 10, contorno: 0, halo: 0 });
      for (const d of [-14, 0]) P.linha(q, P.suave([[-228, d - 40], [0, d + 4], [228, d - 50]], false), "#8d93a5", 4, { pressao: 0.7 });
    });

    // mar da frente, com reflexo da luz só embaixo do facho
    [[1318, 300, 60, 480, 1], [1436, 90, 66, 540, 0.86], [1566, 390, 70, 580, 0.7], [1700, 200, 70, 620, 0.56]].forEach(([y, fase, altura, passo, forca], i) => {
      q.forca = forca; P.onda(q, y, fase, c.mar[i + 1], { altura, passo });
      const r = sorteio(50 + i);
      for (let k = 0; k < 9 - i; k++) { const px = 60 + r() * (520 - i * 60), py = y + 10 + r() * 70, l = 50 + r() * 90; P.linha(q, P.suave([[px, py], [px + l / 2, py + 7], [px + l, py - 2]], false), AMARELO, 8, { pressao: 0.85 }); }
    });
    q.forca = 0.6;
    const r = sorteio(9);   // resto de chuva
    for (let i = 0; i < 20; i++) { const px = 40 + r() * 1000, py = 120 + r() * 900; if (px > 560 || py < 700) P.linha(q, [[px, py], [px - 9, py + 42]], "#cfe6f5", 4, { pressao: 0.7, poeira: 0 }); }
    q.forca = 1;
    P.mostrar(q, x);
  };
}
