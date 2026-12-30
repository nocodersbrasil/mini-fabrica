// Abre o código das cenas, fotografa e grava. Quem chama é back/estudio.py.
import { LARGURA, ALTURA, tela as rascunho } from "/estilos/comum/base.js";
import { criarFala } from "/estilos/comum/fala.js";
import * as FAIXA from "/estilos/comum/legenda.js";

const tela = document.getElementById("tela");
const x = tela.getContext("2d", { willReadFrequently: true });

async function abrir({ codigo, cor, palavras, dura }) {
  const cena = await import(codigo), fala = criarFala(palavras, dura);
  const foto = typeof cena.FOTO === "function" ? cena.FOTO(fala) : cena.FOTO ?? 0;  // o instante da imagem parada
  return { desenhar: await cena.montar(cor, fala), foto };
}

window.fotografar = async (cena, tempo = null) => {
  const { desenhar, foto } = await abrir(cena);
  x.reset();
  desenhar(x, tempo ?? foto);
  const arquivo = await new Promise((ok) => tela.toBlob(ok, "image/png"));
  return new Promise((ok) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(leitor.result.split(",")[1]);
    leitor.readAsDataURL(arquivo);
  });
};

// Uma parte do vídeo: uma cena sozinha ou a passagem entre duas. 'comeca' é quando a cena entra no vídeo.
let desenharParte;
window.preparar = async ({ cenas, passagem, numero, legenda }) => {
  if (legenda) {
    // Só a faixa da legenda, com fundo transparente. O app coloca por cima do vídeo.
    const { codigo, cor, blocos } = legenda;
    [tela.width, tela.height] = [FAIXA.LARGURA, FAIXA.ALTURA];
    const escrever = await (await import(codigo)).montar(cor);
    desenharParte = (t) => { x.reset(); const i = blocos.findIndex((b) => t >= b.de && t < b.ate); if (i >= 0) escrever(x, blocos[i], t, i); };
    return;
  }
  const abertas = await Promise.all(cenas.map(abrir));
  const pintar = (c, i, t) => { c.reset(); abertas[i].desenhar(c, t - cenas[i].comeca); };
  if (!passagem) { desenharParte = (t) => pintar(x, 0, t); return; }
  const { passar } = await import(passagem);
  const folhas = cenas.map(() => rascunho(LARGURA, ALTURA)), pinceis = folhas.map((f) => f.getContext("2d", { willReadFrequently: true }));
  desenharParte = (t, avanco) => {
    pinceis.forEach((c, i) => pintar(c, i, t));
    x.reset();
    passar(x, folhas[0], folhas[1], avanco, numero);
  };
};

// Desenha um instante e entrega os pontos da imagem ao programa que grava, neste mesmo computador.
window.quadro = async (t, avanco) => {
  desenharParte(t, avanco);
  const resposta = await fetch("/quadro", { method: "POST", body: x.getImageData(0, 0, tela.width, tela.height).data });
  if (!resposta.ok) throw new Error("O quadro não chegou.");
};
window.pronto = true;
