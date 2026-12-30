// Legenda em PIXEL ART: caixa de diálogo e letras desenhadas ponto a ponto, na grade. A palavra da vez fica amarela.
import { LARGURA, ALTURA, encaixar, daVez } from "/estilos/comum/legenda.js";

const G = 5;   // cada ponto da letra ocupa 2x2 quadradinhos da grade do estilo; palavra comprida demais usa 1x1
// Letras de 5x7: cada par de dígitos é uma coluna, com o ponto de cima no primeiro bit.
const LETRAS = { A: "7E1111117E", B: "7F49494936", C: "3E41414122", D: "7F4141221C", E: "7F49494941", F: "7F09090901", G: "3E4149497A", H: "7F0808087F", I: "00417F4100", J: "2040413F01", K: "7F08142241", L: "7F40404040", M: "7F020C027F",
  N: "7F0408107F", O: "3E4141413E", P: "7F09090906", Q: "3E4151215E", R: "7F09192946", S: "4649494931", T: "01017F0101", U: "3F4040403F", V: "1F2040201F", W: "3F4038403F", X: "6314081463", Y: "0708700807", Z: "6151494543",
  0: "3E5149453E", 1: "00427F4000", 2: "4261514946", 3: "2141454B31", 4: "1814127F10", 5: "2745454539", 6: "3C4A494930", 7: "0171090503", 8: "3649494936", 9: "064949291E",
  ".": "0060600000", ",": "0050300000", "!": "00005F0000", "?": "0201510906", "-": "0808080808", ":": "0036360000", ";": "0056360000", "'": "0005030000", "%": "2313086462", "(": "001C224100", ")": "0041221C00", '"': "0007000700", $: "242A7F2A12", "/": "2010080402" };
const ACENTOS = { "\u0301": [[3, -2], [2, -1]], "\u0300": [[1, -2], [2, -1]], "\u0302": [[2, -2], [1, -1], [3, -1]], "\u0303": [[1, -1], [2, -2], [3, -1], [4, -2]], "\u0308": [[1, -1], [3, -1]], "\u0327": [[2, 7], [1, 8]] };
const IGUAIS = { "“": '"', "”": '"', "’": "'", "–": "-", "—": "-", "…": "." };
const CAIXA = { aventura: ["#1b2145", "#fff4d6"], entardecer: ["#3a1f4d", "#ffe3b8"], neon: ["#120b33", "#7df5ff"] };

const pontosDe = (texto) => {
  const pontos = []; let coluna = -6;
  for (const sinal of texto.toUpperCase().normalize("NFD")) {
    if (ACENTOS[sinal]) { for (const [a, b] of ACENTOS[sinal]) pontos.push([coluna + a, b]); continue; }
    coluna += 6;
    const forma = LETRAS[IGUAIS[sinal] || sinal];
    if (forma) for (let a = 0; a < 5; a++) for (let b = 0, v = parseInt(forma.slice(a * 2, a * 2 + 2), 16); b < 7; b++) if (v & (1 << b)) pontos.push([coluna + a, b]);
  }
  return { pontos, l: coluna + 5 };
};
const naGrade = (v) => Math.round(v / G) * G;

export function montar(cor) {
  const [fundo, borda] = CAIXA[cor] || CAIXA.aventura, prontos = new Map();
  const formaDe = (s) => prontos.get(s) || prontos.set(s, pontosDe(s)).get(s);
  return (x, bloco, t) => {
    const { encolhe } = encaixar(bloco.linhas, (s) => formaDe(s).l * 10, 40, 930), P = encolhe < 1 ? 5 : 10;
    const { linhas } = encaixar(bloco.linhas, (s) => formaDe(s).l * P, P * 4), vez = daVez(bloco, t), PASSO = 100;
    const meia = naGrade(Math.max(...linhas.map((l) => l.l)) / 2 + 35), alto = linhas.length * PASSO + 20, topo = naGrade((ALTURA - alto) / 2), cx = LARGURA / 2;
    const caixa = (folga, cor_) => { x.fillStyle = cor_; x.fillRect(cx - meia - folga, topo - folga + 10, (meia + folga) * 2, alto + folga * 2 - 20); x.fillRect(cx - meia - folga + 10, topo - folga, (meia + folga) * 2 - 20, alto + folga * 2); };
    caixa(5, "#0b0d20"); caixa(0, borda); caixa(-5, fundo);
    linhas.forEach((linha, i) => linha.palavras.forEach((p) => {
      const agora = p.inicio === vez, px = naGrade(cx + p.px - linha.l / 2), py = topo + 30 + i * PASSO - (agora && t - p.inicio < 0.09 ? G : 0);
      for (const [d, cor_] of [[G, "#05060f"], [0, agora ? "#ffd23e" : "#ffffff"]]) { x.fillStyle = cor_; for (const [a, b] of formaDe(p.palavra).pontos) x.fillRect(px + a * P + d, py + b * P + d, P, P); }
    }));
  };
}
