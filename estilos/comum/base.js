// O que os três estilos usam: tamanho do reel, sorteio com semente e telas de rascunho.
export const LARGURA = 1080;
export const ALTURA = 1920;

// Mesma semente, mesmos números: a mesma cena dá sempre a mesma imagem.
export function sorteio(semente) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function tela(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}
