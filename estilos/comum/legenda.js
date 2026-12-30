// O que as legendas dos três estilos têm em comum: a faixa, a palavra da vez e o encaixe na largura.
export const LARGURA = 1080, ALTURA = 230;   // a faixa vai de 1285 a 1515 px no vídeo: acima do que o Instagram cobre
export const DESENHOS = 12;

// Coloca as palavras em linhas centradas. 'medir(texto)' devolve a largura. Se não couber, diz quanto encolher.
export function encaixar(linhas, medir, espaco, maior = 900) {
  const prontas = linhas.map((linha) => {
    let px = 0;
    const palavras = linha.map((p) => { const l = medir(p.palavra), item = { ...p, px, l }; px += l + espaco; return item; });
    return { palavras, l: px - espaco };
  });
  return { linhas: prontas, encolhe: Math.min(1, maior / Math.max(...prontas.map((l) => l.l))) };
}

// A palavra da vez: a última que começou. Ela segue em destaque até a próxima começar.
export function daVez(bloco, t) {
  let achada = null;
  for (const linha of bloco.linhas) for (const p of linha) if (p.inicio <= t) achada = p.inicio;
  return achada;
}
