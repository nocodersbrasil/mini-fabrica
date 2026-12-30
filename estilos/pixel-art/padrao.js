// Cena padrão: na noite de mar bravo, o farol acha o menino do barco.
import { novaTela, TUDO, elipse, poligono, tubo, caminho, corta, nuvem, onda, marola, morro, pessoa } from "/estilos/pixel-art/pecas.js";
import { sorteio } from "/estilos/comum/base.js";

const LUA = [68, 96], LAMPADA = [172, 104], TORRE = 172, BASE = 216;

function torre(t) {
  // corpo listrado, redondo: a luz da lua vem da esquerda
  const meia = (y) => 13 + ((y - 124) / (BASE - 124)) * 5;
  t.peca((c) => c.pinta(poligono([[TORRE - 13, 122], [TORRE + 13, 122], [TORRE + 18, BASE + 2], [TORRE - 18, BASE + 2]]), (x, y) => {
    const u = (x + 0.5 - TORRE) / meia(y), curva = Math.round(2 * (1 - u * u)), faixa = Math.floor((y - 122 - curva) / 19);
    const tom = u < -0.78 ? 2 : u < -0.3 ? 3 : u < 0.35 ? 2 : 1;
    if ((y - 122 - curva) % 19 === 0 && faixa > 0) return faixa % 2 ? "vermelho.0" : "metal.1";
    return `${faixa % 2 ? "creme" : "vermelho"}.${tom}`;
  }));
  for (const y of [145, 177]) t.peca((c) => c.mapa(["..mmm..", ".mYYYm.", "mYYyyym", "mYyyyym", "mYykyym", "mYykyym", "mkkkkkm", "myykyom", "myykyom", "mmmmmmm"], TORRE - 4, y));
  t.peca((c) => c.pinta(corta(elipse(TORRE, BASE - 9, 6.5, 9.5), (x, y) => y < BASE + 2), "castanho.1").pinta(corta(elipse(TORRE - 1, BASE - 8, 4, 7.5), (x, y) => y < BASE + 2 && Math.floor(x) % 3), "castanho.2").mapa(["Y"], TORRE + 3, BASE - 6));

  // casinha da lâmpada, cúpula e varanda
  t.peca((c) => {
    c.pinta(poligono([[TORRE - 12, 90], [TORRE + 12, 90], [TORRE + 12, 118], [TORRE - 12, 118]]), "marinho.2");
    for (const x of [-12, 10]) c.pinta(poligono([[TORRE + x, 90], [TORRE + x + 2, 90], [TORRE + x + 2, 118], [TORRE + x, 118]]), "vermelho.1");
  });
  t.peca((c) => c.pinta(corta(elipse(TORRE, 91, 17, 14), (x, y) => y < 91), "vermelho", { claro: 3, sombra: 5 }).pinta(poligono([[TORRE - 18, 89], [TORRE + 18, 89], [TORRE + 18, 92], [TORRE - 18, 92]]), "vermelho.1"));
  t.peca((c) => c.pinta(elipse(TORRE, 75, 2.6), "amarelo", { claro: 1.4, sombra: 1.4 }));
}

function varanda(t) {
  t.peca((c) => c.pinta(poligono([[135, 118], [198, 118], [194, 123], [139, 123]]), "vermelho.1").pinta(poligono([[135, 118], [198, 118], [197, 120], [136, 120]]), "vermelho.2"));
  for (let x = 136; x < 198; x += 6) t.pinta(poligono([[x, 109], [x + 1, 109], [x + 1, 118], [x, 118]]), "creme.1");
  t.pinta(poligono([[135, 107], [198, 107], [198, 109], [135, 109]]), "creme.2");
}

function faroleiro(t, x, y) {   // y é o centro do rosto
  const c = t.camada();
  c.luz = [0.9, 0.2];   // quem ilumina o faroleiro é a lâmpada ao lado
  c.peca((k) => k.mapa(["..33.33.", "..32.32.", "3.32.32.", "32322221", ".3222221", "..222221", "...2221."], x - 28, y - 9, { letras: { 1: "pele.1", 2: "pele.2", 3: "pele.3" }, espelha: true }));
  c.peca((k) => k.pinta(tubo([x - 7, y + 14], [x - 20, y + 2], 3.8, 3.2), "marinho.3").pinta(tubo([x - 19, y + 3], [x - 21, y + 1], 3.6), "amarelo.2"));
  c.peca((k) => {
    k.pinta(poligono([[x - 6, y + 8], [x + 6, y + 8], [x + 10, y + 12], [x + 10, y + 30], [x - 10, y + 30], [x - 10, y + 12]]), "marinho", { claro: 2.5, sombra: 2 });
    for (const b of [14, 19, 24]) k.mapa(["Yy", "yo"], x + 1, y + b);
  });
  c.peca((k) => k.pinta(elipse(x, y + 1, 9, 9), "pele", { claro: 2, sombra: 2 }));
  c.peca((k) => k.pinta(corta(elipse(x, y + 4, 9.6, 9.5), (px, py) => py > y + 4 - 0.035 * (px - x) ** 2 + (Math.abs(px - x) < 6 ? 0 : -3)), "creme", { claro: 3, sombra: 2 }));
  c.mapa([".kkk.", "k...k"], x - 7, y - 2).mapa([".kkk.", "k...k"], x + 2, y - 2).mapa(["pp"], x - 8, y + 2).mapa(["pp"], x + 6, y + 2).mapa(["22", "31"], x - 1, y + 1, { letras: { 1: "pele.1", 2: "pele.2", 3: "pele.3" } });
  c.mapa(["kkkkkk", ".VppV.", "..kk.."], x - 3, y + 6);
  c.peca((k) => k.pinta(corta(elipse(x, y - 8, 11.5, 7), (px, py) => py < y - 6), "marinho", { claro: 2, sombra: 2 }).pinta(tubo([x - 9, y - 5.5], [x + 9, y - 5.5], 1.4), "tinta.0"));
  c.mapa(["Yy", "yo"], x - 1, y - 11);
  t.cola(c.contraluz([1, 0]));
}

const giraBarco = ([a, b]) => { const g = -0.045; return [73 + a * Math.cos(g) - b * Math.sin(g), 236 + a * Math.sin(g) + b * Math.cos(g)]; };
function barcoTras(t) {
  t.peca((c) => c.pinta(poligono([[-50, -18], [50, -18], [36, 6], [-36, 6]].map(giraBarco)), "creme.1").pinta(caminho([[-50, -17], [0, -14], [50, -17]].map(giraBarco), 1.1), "creme.2"));
}
function barcoFrente(t) {
  const casco = poligono([[-51, -19], [-38, -10], [-20, -5], [20, -5], [38, -10], [51, -19], [44, 2], [32, 22], [-32, 22], [-44, 2]].map(giraBarco));
  t.peca((c) => {
    c.pinta(casco, "creme", { claro: 2, sombra: 5 });
    // tábuas e faixa vermelha acompanham a curva da borda
    const curva = (x) => 0.0062 * (x - 73) ** 2, altura = (x, y) => y - (236 - 0.045 * (x - 73)) + curva(x);
    c.pinta(casco, (x, y) => { const h = Math.round(altura(x, y)); return h === 1 || h === 16 ? "creme.1" : h >= 7 && h < 13 ? (h === 12 ? "vermelho.1" : "vermelho.2") : null; });
  });
  t.pinta(caminho([[-51, -19], [-38, -10], [-20, -5], [20, -5], [38, -10], [51, -19]].map(giraBarco), 1.2), "castanho.2");
}

const LAMPIAO = ["....kkk....", "...k...k...", "..k.....k..", "....rrr....", "...rrrrr...", "..rrrrrRR..", ".kkkkkkkkk.", ".kYYYwYYyk.", ".kYYwwwYyk.", ".kYwwwwwYk.", ".kYwwwwwyk.", ".kYYwwwYyk.", ".kyYYwYyok.", ".kkkkkkkkk.", "..rrrrrRR..", ".rrrrrrRRR."];

export function montar(cor) {
  const t = novaTela(cor, { noite: true, luz: [-0.7, -0.7] }), sorte = sorteio(21), tarde = cor === "entardecer";

  // 1. céu clareado em volta da lua (no pôr do sol, em volta do sol)
  t.degrade(TUDO, ["ceu.4", "ceu.3", "ceu.2", "ceu.1", "ceu.0"], (x, y) => Math.max(0, Math.hypot(x - LUA[0], y - LUA[1]) - 24) / (tarde ? 200 : 150));
  for (const [x, y] of [[38, 34], [70, 24], [127, 62], [198, 48], [12, 78], [120, 140], [204, 150], [88, 58], [24, 146]]) t.mapa(["..w..", "..w..", "wwwww", "..w..", "..w.."], x - 2, y - 2, { letras: { w: "astro.3" } });
  for (let i = 0; i < 22; i++) t.ponto(sorte() * 216, sorte() * 170, "astro.2");
  t.pinta(elipse(...LUA, 21), "astro.2").pinta(corta(elipse(...LUA, 21), (x, y) => Math.hypot(x - LUA[0] + 5, y - LUA[1] + 5) > 21), "astro.1").pinta(corta(elipse(...LUA, 19), (x, y) => Math.hypot(x - LUA[0] - 6, y - LUA[1] - 6) > 22), "astro.3");
  if (!tarde) for (const [a, b, r] of [[-7, -5, 4], [6, 3, 5], [-4, 10, 3]]) t.pinta(elipse(LUA[0] + a, LUA[1] + b, r), "astro.1").pinta(elipse(LUA[0] + a + 1, LUA[1] + b + 1, r - 1), "astro.2");
  nuvem(t, 34, 80, 88, 14); nuvem(t, 134, 54, 104, 17); nuvem(t, 26, 122, 52, 23); nuvem(t, 190, 84, 70, 31);

  // 2. mar do fundo, ilha e farol. A água à esquerda recebe a luz do facho.
  const claridade = (x, y) => (150 - x - (y - 215) * 0.62) / 40;
  onda(t, 222, { alto: 8, largo: 62, fase: 0.3, tom: 1, clareia: claridade });
  torre(t);
  faroleiro(t, 149, 91);
  varanda(t);

  // 3. facho em três larguras, sempre saindo da lâmpada
  const [lx, ly] = LAMPADA, mira = Math.atan2(206 - ly, 73 - lx);
  const cone = (abre) => corta(poligono([[lx, ly], [lx + 330 * Math.cos(mira - abre), ly + 330 * Math.sin(mira - abre)], [lx + 330 * Math.cos(mira + abre), ly + 330 * Math.sin(mira + abre)]]), (x, y) => y < 217);
  const some = (x, y) => 1.6 - Math.hypot(x - lx, y - ly) / 230;
  t.ilumina(elipse(lx, ly, 40), 1, (x, y) => 1.1 - Math.hypot(x - lx, y - ly) / 40);
  t.ilumina(elipse(lx, ly, 24), 2, (x, y) => 1.3 - Math.hypot(x - lx, y - ly) / 24);
  t.ilumina(cone(0.3), 1, some); t.ilumina(cone(0.2), 2, some); t.ilumina(cone(0.1), 3, some, true);
  t.peca((c) => c.pinta(elipse(lx, ly, 9), "amarelo.2").pinta(elipse(lx, ly, 7), "amarelo.3").pinta(elipse(lx, ly, 4.6), "creme.3"));

  // ilha de pedra com grama
  const ilha = (x) => (x < 126 ? 400 : BASE + 1 + 12 * Math.max(0, 1 - (x - 126) / 26) ** 1.6);
  t.peca((c) => c.pinta(poligono([[126, 230], [134, 221], [150, 217], [216, 215], [216, 262], [122, 262]]), (x, y) => {
    const d = y - ilha(x) - 2 * Math.abs(((x / 4) % 2) - 1) * 2;
    return d < 5 ? (y - ilha(x) < 2 ? "grama.3" : d < 2 ? "grama.2" : "grama.1") : "terra.1";
  }));
  for (const [x, y] of [[134, 231], [146, 229], [160, 233], [173, 228], [188, 232], [202, 229], [154, 239], [182, 239], [209, 238], [141, 238]]) t.mapa([".3333..", "322222.", "222221.", ".111100"], x, y, { letras: { 0: "terra.0", 1: "terra.0", 2: "terra.2", 3: "terra.3" } });
  onda(t, 243, { alto: 11, largo: 96, fase: 0.62, tom: 2, clareia: claridade });

  // 4. o menino no barco, iluminado pelo farol
  t.luz = [0.7, -0.7];
  barcoTras(t);
  const maos = pessoa(t, { quem: "menino", x: 73, y: 282, sentado: true, humor: "feliz", esq: 2.0, dir: 2.1, maoEsq: "punho" });
  barcoFrente(t);
  t.mapa(LAMPIAO, Math.round(maos.esq[0]) - 6, Math.round(maos.esq[1]) + 1);
  t.luz = [-0.7, -0.7];

  // 5. ondas da frente, cada uma mais escura
  onda(t, 256, { alto: 12, largo: 78, fase: 0.36, tom: 1, clareia: claridade });
  onda(t, 292, { alto: 13, largo: 92, fase: 0.58, tom: 1, clareia: claridade });
  onda(t, 326, { alto: 14, largo: 108, fase: 0.4, tom: 0, clareia: claridade });
  onda(t, 360, { alto: 13, largo: 120, fase: 0.75, tom: 0, clareia: claridade });
  for (const [x, y, largo] of [[52, 272, 26], [128, 274, 24], [16, 303, 24], [84, 306, 30], [160, 304, 28], [30, 340, 30], [112, 342, 34], [176, 336, 24], [14, 372, 26], [78, 374, 34], [150, 371, 32]]) marola(t, x, y, largo, x + (y - 215) * 0.62 < 150 ? "mar.3" : "mar.2");
  for (const [x, y] of [[38, 170], [136, 180], [204, 210], [112, 12], [64, 8], [206, 118], [18, 196], [120, 104], [8, 40]]) t.linha([x, y], [x - 2, y + 8], "ceu.4");   // resto de chuva

  return (x) => t.mostra(x);
}
