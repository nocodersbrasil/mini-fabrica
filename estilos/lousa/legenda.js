// Legenda na LOUSA: um quadrinho escuro escrito a giz; a palavra da vez fica amarela e sublinhada.
import { sorteio, tela } from "/estilos/comum/base.js";
import { LARGURA, ALTURA, encaixar, daVez } from "/estilos/comum/legenda.js";

const LETRA = '700 64px "Segoe Print", "Comic Sans MS", "Segoe UI", cursive', PASSO = 100;
const FUNDO = { verde: "#17352f", preto: "#1b1c20", noite: "#17203c" };

export function montar(cor) {
  const r = sorteio(41), relevo = tela(LARGURA, ALTURA), g = relevo.getContext("2d");
  // falhas do giz: pontinhos onde o quadro não segurou o pó
  g.fillStyle = "#000";
  for (let i = 0; i < 15000; i++) { g.globalAlpha = 0.25 + r() * 0.5; g.fillRect(r() * LARGURA, r() * ALTURA, 1 + r() * 2.2, 1 + r() * 2.2); }
  const giz = tela(LARGURA, ALTURA), c = giz.getContext("2d");
  const traco = (pontos, cor_, l) => { c.strokeStyle = cor_; c.lineWidth = l; c.lineCap = "round"; c.beginPath(); pontos.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); };

  return (x, bloco, t, numero) => {
    c.font = LETRA;
    const { linhas, encolhe } = encaixar(bloco.linhas, (s) => c.measureText(s).width, 20, 880), vez = daVez(bloco, t);
    const maior = Math.max(...linhas.map((l) => l.l)) * encolhe / 2 + 44, alto = linhas.length * 50 + 8, meio = [LARGURA / 2, ALTURA / 2], s = sorteio(numero + 9);
    x.save(); x.fillStyle = FUNDO[cor] || FUNDO.verde; x.globalAlpha = 0.93; x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 10; x.shadowOffsetY = 4;
    x.beginPath(); x.roundRect(meio[0] - maior, meio[1] - alto, maior * 2, alto * 2, 16); x.fill(); x.restore();
    c.save(); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, LARGURA, ALTURA);
    c.translate(...meio); c.scale(encolhe, encolhe); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    linhas.forEach((linha, i) => {
      const y = (i - (linhas.length - 1) / 2) * PASSO;
      for (const p of linha.palavras) {
        const cx = p.px + p.l / 2 - linha.l / 2, agora = p.inicio === vez;
        c.fillStyle = c.strokeStyle = agora ? "#ffd84a" : "#fbf8ee"; c.lineWidth = 1.6;
        c.fillText(p.palavra, cx, y - 2); c.strokeText(p.palavra, cx, y - 2);
        if (agora) traco([0, 0.35, 0.7, 1].map((f) => [cx - p.l / 2 + p.l * f, y + 36 + (s() - 0.5) * 5]), "#ff8a5c", 7);
      }
    });
    c.restore(); c.save(); c.globalCompositeOperation = "destination-out"; c.drawImage(relevo, 0, 0); c.restore();
    x.drawImage(giz, 0, 0);
  };
}
