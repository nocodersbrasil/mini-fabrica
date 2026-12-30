// Legenda em PAPEL RECORTADO: tiras de papel claro; a palavra da vez ganha um papel colorido por cima.
import { recorte, folha, peca, por, ret } from "/estilos/papel-recortado/pecas.js";
import { passa } from "/estilos/papel-recortado/movimento.js";
import { LARGURA, ALTURA, DESENHOS, encaixar, daVez } from "/estilos/comum/legenda.js";

const LETRA = '900 74px "Segoe UI Black", "Arial Black", "Segoe UI", sans-serif', PASSO = 108, TINTA = "#2a2138";

export function montar() {
  const prontos = new Map();
  const preparar = (x, bloco, numero) => {
    x.font = LETRA;
    const { linhas, encolhe } = encaixar(bloco.linhas, (s) => x.measureText(s).width, 23);
    return { encolhe, linhas: linhas.map((linha, i) => ({
      ...linha, rot: (((numero + i) % 3) - 1) * 0.006,
      tira: peca(linha.l + 70, 102, linha.l / 2 + 35, 51, (c) => folha(c, recorte(ret(-linha.l / 2 - 32, -49, linha.l / 2 + 32, 49), { suave: false, semente: 700 + numero * 2 + i, tremor: 3 }), "#fff6e6", { altura: 10 })),
      realces: linha.palavras.map((p, k) => peca(p.l + 26, 90, p.l / 2 + 13, 45, (c) => folha(c, recorte(ret(-p.l / 2 - 13, -44, p.l / 2 + 13, 44), { suave: false, semente: 800 + k, tremor: 3.5 }), "#d9412f", { altura: 7 }))),
    })) };
  };
  return (x, bloco, t, numero) => {
    if (!prontos.has(numero)) prontos.set(numero, preparar(x, bloco, numero));
    const { linhas, encolhe } = prontos.get(numero), vez = daVez(bloco, t);
    // as tiras chegam num puxão, um desenho por vez
    const chega = passa(Math.min(1, (Math.floor((t - bloco.de) * DESENHOS) + 2) / 4));
    x.save();
    x.translate(LARGURA / 2, ALTURA / 2 + (1 - chega) * 26);
    x.scale(encolhe, encolhe);
    linhas.forEach((linha, i) => {
      x.save();
      x.translate(0, (i - (linhas.length - 1) / 2) * PASSO);
      x.rotate(linha.rot);
      por(x, linha.tira);
      x.font = LETRA; x.textAlign = "center"; x.textBaseline = "middle";
      linha.palavras.forEach((p, k) => {
        const cx = p.px + p.l / 2 - linha.l / 2, agora = p.inicio === vez;
        if (agora) por(x, linha.realces[k], { px: cx, py: 0, rot: k % 2 ? 0.012 : -0.012, sx: t - p.inicio < 0.06 ? 1.07 : 1 });
        x.fillStyle = agora ? "#fffaf0" : TINTA;
        x.fillText(p.palavra, cx, -3);
      });
      x.restore();
    });
    x.restore();
  };
}
