// Elenco e bicicleta em PAPEL RECORTADO. Mesma roupa e mesma proporção em qualquer cena.
// As pessoas usam a medida "u": a cabeça tem 42u de raio. 'E' diz quantos pixels vale cada u.
import { recorte, bolha, caminho, folha, peca, por, ret } from "/estilos/papel-recortado/pecas.js";
import * as bike from "/estilos/comum/bicicleta.js";

export const CICLISTA = { pele: "#d99a6c", pele2: "#c5845a", camisa: "#1f7a8c", camisa2: "#186373", faixa: "#f3e6cc", calca: "#26355e", calca2: "#1d294a", cabelo: "#3b2621" };
export const MECANICA = { pele: "#8d5a3b", pele2: "#784a2f", camisa: "#f3e6cc", camisa2: "#dccdae", calca: "#3d8b5f", calca2: "#2f7350", cabelo: "#241d22" };
const reto = { suave: false };
const gira = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

// Tira de papel de um ponto a outro, com a largura de cada ponta.
export function tira(x, a, b, la, lb, cor, { altura = 5, semente = 5, redonda = true } = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, n = [-dy / d, dx / d], f = [dx / d, dy / d];
  const p = (o, l, k) => [o[0] + n[0] * l + f[0] * k, o[1] + n[1] * l + f[1] * k];
  const pontos = redonda
    ? [p(a, la / 2, 0), p(a, la * 0.36, -la * 0.36), p(a, 0, -la * 0.5), p(a, -la * 0.36, -la * 0.36), p(a, -la / 2, 0),
      p(b, -lb / 2, 0), p(b, -lb * 0.36, lb * 0.36), p(b, 0, lb * 0.5), p(b, lb * 0.36, lb * 0.36), p(b, lb / 2, 0)]
    : [p(a, la / 2, 0), p(a, -la / 2, 0), p(b, -lb / 2, 0), p(b, lb / 2, 0)];
  folha(x, recorte(pontos, { suave: false, semente, tremor: 1.3 }), cor, { altura });
}

// ---------- Cabeças ----------
// olhos: abertos, arregalados, felizes, fechados. boca: grito, sorriso, risada, assobio, triste, aflita.
const HUMORES = {
  susto: ["arregalados", "grito", -6, -3], surpreso: ["arregalados", "o", -5, -2], feliz: ["felizes", "risada", -2, -1], calmo: ["abertos", "sorriso", 0, 0],
  assobio: ["felizes", "assobio", -4, -2], triste: ["abertos", "triste", -5, 4], aflito: ["arregalados", "aflita", -9, 1], atento: ["abertos", "sorriso", -1, 1],
};

function rosto(x, E, quem, humor, vira, olhar) {
  const [olhos, boca, sobeDentro, sobeFora] = HUMORES[humor], v = vira * 9;
  const f = (a, b, rx, ry, cor, altura = 0, semente = 9) => folha(x, bolha((a + v) * E, b * E, rx * E, ry * E, semente, 0.015, 12), cor, { altura, brilho: 0.2 });
  const escuro = "#241d33";
  x.lineCap = "round"; x.lineJoin = "round";
  for (const lado of [-1, 1]) {
    const cx = lado * 15.5, longe = lado * vira > 0 ? 0.88 : 1;
    f(lado * 26 - v * 0.4, 18, 7 * longe, 6, "#e98973");
    x.strokeStyle = escuro;
    if (olhos === "felizes" || olhos === "fechados") {
      x.lineWidth = 5 * E; x.beginPath(); x.arc((cx + v) * E, 5 * E, 8 * E * longe, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
    } else {
      const g = olhos === "arregalados" ? 12 : 8.6;
      f(cx, 1, g * longe, g * 1.08, "#fffdf6", 3, 10);
      x.fillStyle = escuro; x.beginPath(); x.ellipse((cx + v + olhar[0]) * E, (1 + olhar[1]) * E, 4.9 * E * longe, 5.4 * E, 0, 0, 7); x.fill();
      x.fillStyle = "#fff"; x.beginPath(); x.arc((cx + v + olhar[0] + 1.7) * E, (olhar[1] - 1.4) * E, 1.7 * E, 0, 7); x.fill();
    }
    x.lineWidth = 4.2 * E; x.strokeStyle = quem.cabelo; x.beginPath();
    x.moveTo((cx + v - lado * 7) * E, (-14 + sobeDentro) * E); x.lineTo((cx + v + lado * 7) * E, (-14 + sobeFora) * E); x.stroke();
  }
  folha(x, bolha((v * 1.5) * E, 10 * E, 4.6 * E, 4 * E, 14, 0.02, 9), quem.pele2, { altura: 2, brilho: 0.2 });
  const bx = v * 1.2 * E, by = 24 * E, dentro = "#7a2432";
  x.strokeStyle = escuro; x.lineWidth = 4.2 * E;
  const abre = (rx, ry, dy = 0) => folha(x, bolha(bx, by + dy * E, rx * E, ry * E, 15, 0.02, 12), dentro, { altura: 0, brilho: 0.05 });
  if (boca === "grito") { abre(10, 12, 2); folha(x, bolha(bx, by + 9 * E, 6.5 * E, 4 * E, 16, 0.02, 9), "#e0676a", { altura: 0 }); folha(x, recorte([[bx - 6 * E, by - 8 * E], [bx + 6 * E, by - 8 * E], [bx + 5 * E, by - 4 * E], [bx - 5 * E, by - 4 * E]], reto), "#fffdf6", { altura: 0 }); }
  if (boca === "o") abre(6, 7.5, 1);
  if (boca === "assobio") { folha(x, bolha(bx, by, 7.5 * E, 7 * E, 15, 0.02, 10), "#c96b62", { altura: 2 }); abre(3.4, 3.4); }
  if (boca === "risada") {
    const p = [[-14, -5], [14, -5], [10, 5], [0, 10], [-10, 5]].map(([a, b]) => [bx + a * E, by + b * E]);
    folha(x, recorte(p, { ...reto, semente: 15, tremor: 1 }), dentro, { altura: 0 });
    folha(x, recorte([[-11, -5], [11, -5], [9, -1], [-9, -1]].map(([a, b]) => [bx + a * E, by + b * E]), reto), "#fffdf6", { altura: 0 });
  }
  x.beginPath();
  if (boca === "sorriso") { x.arc(bx, by - 9 * E, 12 * E, Math.PI * 0.22, Math.PI * 0.78); x.stroke(); }
  if (boca === "triste") { x.arc(bx, by + 11 * E, 10 * E, Math.PI * 1.18, Math.PI * 1.82); x.stroke(); }
  if (boca === "aflita") { x.moveTo(bx - 11 * E, by + 3 * E); x.lineTo(bx - 5 * E, by - 2 * E); x.lineTo(bx, by + 3 * E); x.lineTo(bx + 5 * E, by - 2 * E); x.lineTo(bx + 11 * E, by + 3 * E); x.stroke(); }
}

const guardadas = new Map();
// vira: -1 olha para a esquerda, 0 de frente, 1 para a direita. olhar: para onde vai a pupila, em u.
export function cabeca(qual, E, humor, vira = 0, olhar = [0, 0]) {
  const chave = [qual, E, humor, vira, olhar].join("|");
  if (!guardadas.has(chave)) guardadas.set(chave, peca(160 * E, 170 * E, 80 * E, 100 * E, (x) => {
    const P = (pontos, semente = 1) => recorte(pontos.map(([a, b]) => [a * E, b * E]), { semente, tremor: 1.6 });
    const R = (pontos, semente = 1) => recorte(pontos.map(([a, b]) => [a * E, b * E]), { semente, tremor: 1.4, suave: false });
    const quem = qual === "ciclista" ? CICLISTA : MECANICA, v = vira;
    if (qual === "ciclista") folha(x, P([[-42, -14], [-47, 8], [-38, 27], [-20, 32], [20, 32], [38, 27], [45, 6], [42, -14]].map(([a, b]) => [a - v * 5, b]), 3), quem.cabelo, { altura: 6 });
    else {
      folha(x, bolha((-v * 4) * E, -66 * E, 23 * E, 20 * E, 4, 0.05), quem.cabelo, { altura: 6 });
      folha(x, bolha(-v * 3 * E, -4 * E, 48 * E, 47 * E, 5, 0.025), quem.cabelo, { altura: 7 });
    }
    for (const lado of [-1, 1]) if (lado * v <= 0) folha(x, bolha((lado * 41 - v * 3) * E, 5 * E, 8 * E, 10 * E, 6, 0.03, 9), quem.pele2, { altura: 3 });
    folha(x, bolha(v * 2 * E, 3 * E, 42 * E, 42 * E, 8, 0.012), quem.pele, { altura: 6 });
    rosto(x, E, quem, humor, v, olhar);
    if (qual === "ciclista") {
      for (const lado of [-1, 1]) { // fitas do capacete, com a fivela no queixo
        if (lado * v > 0) continue;
        tira(x, [lado * 37 * E, -14 * E], [(lado * 30 + v * 2) * E, 26 * E], 4.5 * E, 4.5 * E, "#2b2b33", { altura: 2, redonda: false });
        tira(x, [(lado * 30 + v * 2) * E, 26 * E], [(v * 6) * E, 46 * E], 4.5 * E, 4.5 * E, "#2b2b33", { altura: 2, redonda: false });
      }
      folha(x, R([[v * 6 - 6, 40], [v * 6 + 6, 40], [v * 6 + 6, 49], [v * 6 - 6, 49]]), "#4a4a56", { altura: 2 });
      folha(x, P([[-52 - v * 3, -13], [-50 - v * 3, -38], [-28, -62], [2 + v * 3, -69], [32 + v * 3, -60], [51 + v * 4, -36], [54 + v * 6, -12], [28 + v * 5, -19], [0, -22], [-28, -19]], 20), "#f7c531", { altura: 9 });
      folha(x, P([[-52 - v * 3, -11], [-28, -18], [0, -21], [28 + v * 5, -18], [55 + v * 7, -10], [30 + v * 5, -27], [0, -30], [-30, -27]], 21), "#dd9e1b", { altura: 3 });
      for (const [a, b, r, c] of [[-30, -41, -0.62, 11], [-11, -50, -0.2, 13], [11, -50, 0.2, 13], [31, -40, 0.62, 11]]) {
        x.save(); x.translate((a + v * 4) * E, b * E); x.rotate(r);
        folha(x, recorte([[-4.6 * E, c * 0.7 * E], [-5.4 * E, -c * 0.4 * E], [0, -c * E], [5.4 * E, -c * 0.4 * E], [4.6 * E, c * 0.7 * E]], { semente: 22, tremor: 1 }), "#33303c", { altura: 0, brilho: 0.3 });
        x.restore();
      }
    } else {
      folha(x, P([[-44, -12], [-46, -30], [-30, -48], [0, -55], [30, -48], [46, -30], [44, -12], [24, -27], [2 + v * 4, -31], [-24, -26]], 24), quem.cabelo, { altura: 4 });
      folha(x, P([[-46, -22], [-25, -38], [0, -42], [25, -38], [46, -22], [45, -36], [26, -52], [0, -57], [-26, -52], [-45, -36]], 25), "#f08a3c", { altura: 5 });
      for (const [a, b, r] of [[38, -56, 0.7], [47, -44, 1.5]]) { x.save(); x.translate(a * E, b * E); x.rotate(r); folha(x, P([[-5, 6], [-8, -10], [0, -15], [8, -10], [5, 6]], 26), "#f08a3c", { altura: 4 }); x.restore(); }
      folha(x, bolha(36 * E, -43 * E, 6 * E, 6 * E, 27, 0.03, 9), "#d6712a", { altura: 3 });
    }
  }));
  return guardadas.get(chave);
}

// ---------- Mãos ----------
// 'rot' aponta os dedos; 'aberta' acena, 'fechada' segura, 'solta' fica caída ao lado do corpo. 'espelho' troca o lado do polegar.
export function mao(x, E, quem, [px, py], rot, tipo = "aberta", espelho = 1) {
  x.save(); x.translate(px, py); x.rotate(rot); x.scale(espelho, 1);
  const f = (a, b, rx, ry, r = 0, altura = 3) => { x.save(); x.translate(a * E, b * E); x.rotate(r); folha(x, bolha(0, 0, rx * E, ry * E, 31, 0.02, 10), quem.pele, { altura, brilho: 0.28 }); x.restore(); };
  if (tipo === "aberta") {
    for (const [a, b, r] of [[-10, 24, 0.3], [0, 28, 0], [10, 24, -0.3]]) f(a, b, 5.6, 12, r);
    f(-17, 9, 5.6, 11, 0.95);
    f(0, 10, 14, 13);
  } else if (tipo === "solta") { f(-9, 10, 4.4, 8, 0.2); f(0, 11, 10, 13); }
  else {
    f(0, 9, 13, 12);
    for (const a of [-9, -3, 3, 9]) f(a, 15, 4, 7.5, 0, 2);
    f(-11, 8, 5, 9, -0.75);
  }
  x.restore();
}

// Braço que dobra: manga curta, pele e mão. A mão é desenhada à parte, para poder ficar na frente do que segura.
const BRACO = 56, ANTEBRACO = 54;
export function braco(x, E, quem, ombro, alvo, lado, { tras = false, altura = 6 } = {}) {
  const cot = bike.dobra(ombro, alvo, BRACO * E, ANTEBRACO * E, lado), meio = [ombro[0] + (cot[0] - ombro[0]) * 0.62, ombro[1] + (cot[1] - ombro[1]) * 0.62];
  const pele = tras ? quem.pele2 : quem.pele;
  tira(x, ombro, cot, 21 * E, 19 * E, pele, { altura });
  tira(x, cot, alvo, 19 * E, 14 * E, pele, { altura: 4 });
  tira(x, ombro, meio, 31 * E, 29 * E, tras ? quem.camisa2 : quem.camisa, { altura, semente: 7 });
  return Math.atan2(alvo[1] - cot[1], alvo[0] - cot[0]) - Math.PI / 2;
}

// ---------- Pessoa de frente ----------
// Quadril em (px,py); a cabeça fica 152u acima e os pés 128u abaixo. maoE e maoD são pontos em u, a partir do quadril.
export function pessoa(x, qual, E, { px, py, rot = 0, humor = "calmo", vira = 0, olhar = [0, 0], inclina = 0, maoE = [-56, 4], maoD = [56, 4], tipoE = "solta", tipoD = "solta",
  rotE = null, rotD = null, cotE = 1, cotD = -1, pernas = true, frente = null, cruza = false, soMaos = false } = {}) {
  const quem = qual === "ciclista" ? CICLISTA : MECANICA;
  const u = (p) => p.map((v) => v * E), R = (pontos, semente = 1) => recorte(pontos.map(u), { ...reto, semente, tremor: 1.6 });
  x.save(); x.translate(px, py); x.rotate(rot);
  if (soMaos) {   // repete só as mãos, por cima do que elas seguram
    if (tipoE) mao(x, E, quem, u(maoE), rotE ?? 0, tipoE, -1);
    if (tipoD) mao(x, E, quem, u(maoD), rotD ?? 0, tipoD, 1);
    x.restore();
    return;
  }
  if (pernas) for (const lado of [-1, 1]) {
    tira(x, u([lado * 17, 40]), u([lado * 18, 108]), 22 * E, 17 * E, qual === "ciclista" ? quem.pele : quem.calca, { altura: 5 });
    if (qual === "ciclista") tira(x, u([lado * 18, 96]), u([lado * 18, 110]), 19 * E, 19 * E, "#f6f1e6", { altura: 3, redonda: false });
    folha(x, R([[lado * 18 - 14, 106], [lado * 18 + 14, 106], [lado * 18 + 17, 124], [lado * 18 - 17, 124]], 40), qual === "ciclista" ? "#d8412f" : "#5a4034", { altura: 5 });
    folha(x, R([[lado * 18 - 18, 122], [lado * 18 + 18, 122], [lado * 18 + 18, 129], [lado * 18 - 18, 129]], 41), "#f3e6cc", { altura: 3 });
    tira(x, u([lado * 17, 4]), u([lado * 18, qual === "ciclista" ? 52 : 100]), 34 * E, 30 * E, quem.calca, { altura: 5, redonda: false });
  }
  const bracoE = () => braco(x, E, quem, u([-35, -92]), u(maoE), cotE), bracoD = () => braco(x, E, quem, u([35, -92]), u(maoD), cotD);
  let rE, rD;
  if (!cruza) { rE = bracoE(); rD = bracoD(); }
  tira(x, u([0, -118]), u([0, -100]), 24 * E, 26 * E, quem.pele2, { altura: 3, redonda: false });
  folha(x, R([[-26, -112], [26, -112], [44, -100], [41, -50], [38, 10], [-38, 10], [-41, -50], [-44, -100]], 42), quem.camisa, { altura: 7 });
  if (qual === "ciclista") {
    folha(x, R([[-42.5, -74], [42.5, -74], [41, -56], [-41, -56]], 43), quem.faixa, { altura: 2 });
    folha(x, R([[-38, 2], [38, 2], [38, 16], [-38, 16]], 44), quem.calca, { altura: 3 });
  } else {
    folha(x, R([[-26, -66], [26, -66], [32, -34], [40, -26], [40, 18], [-40, 18], [-40, -26], [-32, -34]], 45), quem.calca, { altura: 6 });
    for (const lado of [-1, 1]) {
      tira(x, u([lado * 25, -112]), u([lado * 21, -60]), 10 * E, 10 * E, quem.calca, { altura: 3, redonda: false });
      folha(x, bolha(lado * 21 * E, -58 * E, 5 * E, 5 * E, 46, 0.02, 9), "#f2c14e", { altura: 2 });
    }
    folha(x, R([[-15, -40], [15, -40], [14, -14], [0, -9], [-14, -14]], 47), quem.calca2, { altura: 3 });
  }
  por(x, cabeca(qual, E, humor, vira, olhar), { px: 0, py: -152 * E, rot: inclina });
  if (frente) frente(x, u);
  if (cruza) { rE = bracoE(); rD = bracoD(); }
  mao(x, E, quem, u(maoE), rotE ?? rE, tipoE, -1);
  mao(x, E, quem, u(maoD), rotD ?? rD, tipoD, 1);
  x.restore();
}

// ---------- Bicicleta ----------
const METAL = ["#e3e6ea", "#b4bcc8", "#8791a2", "#5a6478", "#3c4456"];

// Só os raios giram. O aro e o pneu são redondos e ficam parados, para a sombra não rodar junto.
function roda(e) {
  const L = (bike.RODA + 14) * 2 * e;
  const aro = peca(L, L, L / 2, L / 2, (x) => {
    const anel = (fora, dentro, cor, altura) => folha(x, bolha(0, 0, fora * e, fora * e, 60, 0.004, 40), cor, { altura, furo: bolha(0, 0, dentro * e, dentro * e, 61, 0.004, 40) });
    anel(306, 278, "#d9dee4", 3);
    anel(bike.RODA, 296, "#2f2f3a", 6);
    anel(bike.RODA - 16, bike.RODA - 23, "#44444f", 0);
  });
  const raios = peca(L, L, L / 2, L / 2, (x) => {
    x.strokeStyle = "#eef1f4"; x.lineWidth = Math.max(1.6, 5 * e);
    x.shadowColor = "rgba(6,10,34,.4)"; x.shadowBlur = 2; x.shadowOffsetX = 1.5; x.shadowOffsetY = 2.5;
    x.beginPath();
    for (let i = 0; i < 28; i++) { // raios cruzados, saindo de lado do cubo
      const a = (i / 28) * Math.PI * 2, b = a + (i % 2 ? 1 : -1) * 1.15;
      x.moveTo(Math.cos(b) * 24 * e, Math.sin(b) * 24 * e); x.lineTo(Math.cos(a) * 288 * e, Math.sin(a) * 288 * e);
    }
    x.stroke(); x.shadowColor = "transparent";
    // refletores: mostram para que lado a roda gira
    for (const d of [-1, 1]) tira(x, [d * 196 * e, -26 * e], [d * 196 * e, 26 * e], 30 * e, 30 * e, "#f2803a", { altura: 2 });
    folha(x, bolha(0, 0, 30 * e, 30 * e, 62, 0.01, 12), METAL[2], { altura: 3 });
  });
  return { aro, raios };
}

// Uma pessoa pedalando para a direita. 'e' = pixels por milímetro. (px,py) é o eixo da roda de trás.
// giro (roda), pedala e anda (corrente) vêm juntos de andar(mm, marcha), em bicicleta.js: tudo gira pela mesma conta.
// marcha: dentes da engrenagem de trás. pula: a corrente sobe nos dentes do cassete; salto: ela salta para cima. acena: a mão de trás sai do guidão e sobe (ponto em mm); o braço passa por trás da cabeça.
export function pedalando(e) {
  const E = (185 * e) / 42, m = (p) => [p[0] * e, p[1] * e], q = bike.QUADRO, rodaPronta = roda(e), quem = CICLISTA;
  const tubo = (x, [a, b], l, cor, altura = 4) => tira(x, m(a), m(b), l * e, l * e, cor, { altura });
  const disco = (x, c, r, cor, altura = 2) => folha(x, bolha(c[0] * e, c[1] * e, r * e, r * e, 63, 0.01, 12), cor, { altura });
  const dentada = (x, c, n, cor, o = {}) => folha(x, bike.engrenagem(n, { centro: c, ...o }).map(m), cor, { altura: 2, brilho: 0.4 });

  const perna = (x, { quadril, joelho, pe }, tras, solto) => {
    const altura = tras ? 2 : 6, meia = [pe[0] + (joelho[0] - pe[0]) * 0.13, pe[1] + (joelho[1] - pe[1]) * 0.13], coxa = [quadril[0] + (joelho[0] - quadril[0]) * 0.86, quadril[1] + (joelho[1] - quadril[1]) * 0.86];
    tira(x, m(joelho), m(pe), 96 * e, 62 * e, tras ? quem.pele2 : quem.pele, { altura });
    tira(x, m(meia), m(pe), 70 * e, 66 * e, tras ? "#ddd5c4" : "#f6f1e6", { altura: 2 });
    const a = solto ? -0.42 : 0.06, s = (lista, cor, alto) => folha(x, recorte(lista.map((p) => { const g = gira(p, a); return m([pe[0] + g[0], pe[1] + g[1]]); }), { semente: 64, tremor: 1.2, suave: false }), cor, { altura: alto });
    s([[-54, -34], [22, -40], [62, -6], [118, 6], [126, 32], [-58, 32]], tras ? "#a93226" : "#d8412f", altura);
    s([[-60, 24], [130, 24], [126, 44], [-56, 44]], "#f3e6cc", 2);
    tira(x, m(quadril), m(coxa), 158 * e, 124 * e, tras ? quem.calca2 : quem.calca, { altura });
  };
  const pedivela = (x, a, tras) => {
    const p = bike.pedal(a);
    tubo(x, [bike.CENTRAL, p], 26, tras ? METAL[3] : METAL[1], tras ? 1 : 4);
    tira(x, m([p[0] - 48, p[1]]), m([p[0] + 48, p[1]]), 24 * e, 24 * e, tras ? "#25252e" : "#33333d", { altura: 3 });
  };
  const elos = (x, forma, anda, cor) => {
    const p = bike.pinos(bike.corrente(forma), bike.PASSO, anda).map(m);
    p.forEach((a, i) => { if (i % 2) tira(x, a, p[(i + 1) % p.length], 9 * e, 9 * e, METAL[4], { altura: 1 }); });
    p.forEach((a, i) => { if (!(i % 2)) tira(x, a, p[(i + 1) % p.length], 13 * e, 13 * e, cor, { altura: 2 }); });
  };

  return (x, { px, py, rot = 0, pedala = 0.35, giro = 0, levanta = [0, 0], humor = "calmo", vira = 1, olhar = [2, 0], inclina = 0, pula = 0, salto = 0, marcha = bike.NO_CASSETE, anda = 0, soltaPe = null, acena = null, corCorrente = METAL[0], atrasDaCorrente = null }) => {
    const c = bike.ciclista({ pedala, levanta, pes: [soltaPe, null] });
    const ombro = m(c.ombro), mc = m(c.braco.mao);
    x.save(); x.translate(px, py); x.rotate(rot);
    // o que está do outro lado da bike
    pedivela(x, pedala + Math.PI, true);
    perna(x, c.pernas[1], true);
    const longe = [ombro[0] + 14 * e, ombro[1] + 12 * e], alvo = acena ? m(acena) : [mc[0] + 22 * e, mc[1] - 8 * e];
    const rl = braco(x, E, quem, longe, alvo, acena ? -1 : 1, { tras: true, altura: acena ? 6 : 2 });
    if (acena) mao(x, E, quem, alvo, rl, "aberta", 1);
    for (const eixo of [bike.EIXO_TRAS, bike.EIXO_FRENTE]) { por(x, rodaPronta.raios, { px: eixo[0] * e, py: eixo[1] * e, rot: giro }); por(x, rodaPronta.aro, { px: eixo[0] * e, py: eixo[1] * e }); }
    // garfo, guidão, quadro e selim
    tubo(x, [q.garfo[0], q.garfo[1]], 34, "#b93424"); tubo(x, [q.garfo[1], q.garfo[2]], 27, "#b93424"); disco(x, bike.EIXO_FRENTE, 17, METAL[1]);
    tubo(x, q.canoteSelim, 27, METAL[1]);
    tubo(x, q.tuboSuperior, 38, "#d9412f"); tubo(x, q.tuboInferior, 46, "#d9412f"); tubo(x, q.tuboSelim, 38, "#d9412f"); tubo(x, [q.caixaAlta, q.caixaBaixa], 52, "#b93424", 5);
    tubo(x, [q.mesa[0], q.mesa[1]], 32, METAL[3]); tubo(x, [q.mesa[1], q.mesa[2]], 30, METAL[3]); tubo(x, q.guidao, 24, METAL[3]);
    tubo(x, [[886, -590], [902, -520]], 12, METAL[1], 2);   // alavanca do freio
    folha(x, recorte([[108, -592], [150, -622], [240, -614], [372, -606], [380, -586], [262, -566], [180, -556]].map(m), { semente: 65 }), "#7a4a2f", { altura: 6 });
    // transmissão: cassete, corrente, tubos que passam por fora dela, coroa e câmbio
    if (atrasDaCorrente) atrasDaCorrente(x, e);
    bike.CASSETE.dentes.forEach((n, i) => dentada(x, bike.EIXO_TRAS, n, METAL[i % 2 ? 2 : 1], { giro }));
    const forma = { dentes: marcha, pula, salto };
    elos(x, forma, anda, corCorrente);
    tubo(x, q.baseCorrente, 21, "#d9412f", 2); tubo(x, q.apoioSelim, 21, "#d9412f", 2); disco(x, bike.EIXO_TRAS, 17, METAL[3]);
    dentada(x, bike.CENTRAL, bike.COROA.dentes, METAL[1], { giro: pedala });
    folha(x, bolha(425 * e, 65 * e, 52 * e, 52 * e, 66, 0.01, 14), METAL[3], { altura: 1 });
    x.save(); x.beginPath(); x.rect(300 * e, -200 * e, 400 * e, 500 * e); x.clip(); elos(x, forma, anda, corCorrente); x.restore();
    const { guia, tensora } = bike.ROLDANAS;
    tubo(x, [[0, 6], guia.centro], 24, METAL[3], 3); tubo(x, [guia.centro, tensora.centro], 26, METAL[3], 3);
    for (const r of [guia, tensora]) { dentada(x, r.centro, 11, METAL[4], { giro: ((r === guia ? -1 : 1) * anda) / r.raio }); disco(x, r.centro, 8, METAL[1], 0); }
    pedivela(x, pedala, false); disco(x, bike.CENTRAL, 20, METAL[3]);
    // o que está deste lado
    perna(x, c.pernas[0], false, Boolean(soltaPe));
    const eixo = [c.ombro[0] - c.quadril[0], c.ombro[1] - c.quadril[1]], tam = Math.hypot(...eixo), f = eixo.map((v) => v / tam), l = [-f[1], f[0]];
    const noTronco = ([t, v]) => m([c.quadril[0] + eixo[0] * t + l[0] * v, c.quadril[1] + eixo[1] * t + l[1] * v]);
    const tronco = recorte([[-0.16, -62], [-0.02, -104], [0.45, -112], [0.92, -96], [1.12, -40], [1.1, 26], [0.9, 92], [0.45, 98], [0.05, 86], [-0.14, 40]].map(noTronco), { semente: 67 });
    tira(x, ombro, m([c.cabeca[0] - 25, c.cabeca[1] + 120]), 105 * e, 100 * e, quem.pele2, { altura: 2 });
    folha(x, tronco, quem.camisa, { altura: 8 });
    x.save(); x.clip(caminho(tronco));
    folha(x, recorte([[0.56, -130], [0.56, 130], [0.73, 130], [0.73, -130]].map(noTronco), { ...reto, semente: 68 }), quem.faixa, { altura: 2 });
    x.restore();
    por(x, cabeca("ciclista", E, humor, vira, olhar), { px: c.cabeca[0] * e, py: c.cabeca[1] * e, rot: inclina - rot * 0.6 });
    tira(x, m([800, -607]), m([872, -597]), 38 * e, 38 * e, "#7a4a2f", { altura: 4 });
    const r = braco(x, E, quem, ombro, mc, 1, { altura: 7 });
    mao(x, E, quem, mc, r, "fechada", 1);
    x.restore();
  };
}

// ---------- Transmissão de perto ----------
// 'passo' é a distância entre os pinos em pixels. Os pontos são os pinos, em ordem.
function elo(x, a, b, passo, externo, vazada) {
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]), d = Math.hypot(b[0] - a[0], b[1] - a[1]), r = passo * (externo ? 0.36 : 0.33), cintura = r * (externo ? 0.66 : 0.72);
  const pontos = [];
  for (const g of [90, 45, 0, -45, -90].reverse()) pontos.push([d + Math.cos((g * Math.PI) / 180) * r, Math.sin((g * Math.PI) / 180) * r]);
  pontos.push([d / 2, cintura]);
  for (const g of [90, 135, 180, 225, 270]) pontos.push([Math.cos((g * Math.PI) / 180) * r, Math.sin((g * Math.PI) / 180) * r]);
  pontos.push([d / 2, -cintura]);
  x.save(); x.translate(...a); x.rotate(an);
  folha(x, recorte(pontos, { semente: externo ? 71 : 72, tremor: 1.4 }), externo ? METAL[0] : METAL[2], {
    altura: externo ? 9 : 4, furo: vazada ? recorte([[-0.17, -0.1], [0.17, -0.1], [0.2, 0], [0.17, 0.1], [-0.17, 0.1], [-0.2, 0]].map(([p, q]) => [d / 2 + p * passo, q * passo]), { semente: 76, tremor: 1 }) : null });
  x.restore();
}
export function correnteDePerto(x, pinos, passo, { primeiroExterno = true, entre = null, vazada = false } = {}) {
  const externo = (i) => (i % 2 === 0) === primeiroExterno, r = passo * 0.31;
  for (let i = 0; i < pinos.length; i++) folha(x, bolha(...pinos[i], r, r, 73, 0.01, 14), METAL[3], { altura: 3 });   // roletes
  if (entre) entre(x);   // o que passa entre as duas chapas, como o medidor
  for (let i = 0; i < pinos.length - 1; i++) if (!externo(i)) elo(x, pinos[i], pinos[i + 1], passo, false, vazada);
  for (let i = 0; i < pinos.length - 1; i++) if (externo(i)) elo(x, pinos[i], pinos[i + 1], passo, true, vazada);
  for (const p of pinos) { folha(x, bolha(...p, passo * 0.13, passo * 0.13, 74, 0.01, 10), METAL[1], { altura: 3 }); folha(x, bolha(...p, passo * 0.06, passo * 0.06, 75, 0.01, 8), METAL[2], { altura: 0 }); }
}
export { METAL };
