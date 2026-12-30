// O tempo de cada palavra da cena, em segundos desde que ela entra na tela.
// A animação se prende às palavras: trocar a voz muda os tempos sozinho, sem mexer no desenho.
const simples = (texto) => texto.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, "").split(/\s+/).filter(Boolean);

export function criarFala(palavras = [], dura = 0) {
  const ditas = palavras.map((p) => ({ ...p, simples: simples(p.palavra).join("") })).filter((p) => p.simples);
  const achar = (trecho, vez) => {
    const busca = simples(trecho);
    for (let i = 0; i + busca.length <= ditas.length; i++)
      if (busca.every((b, k) => ditas[i + k].simples === b) && --vez === 0) return [ditas[i], ditas[i + busca.length - 1]];
    throw new Error(`A fala desta cena não tem “${trecho}”. Ela diz: ${ditas.map((p) => p.palavra).join(" ")}`);
  };
  return {
    dura, palavras,
    em: (trecho, vez = 1) => achar(trecho, vez)[0].inicio,    // quando o trecho começa a ser falado
    fim: (trecho, vez = 1) => achar(trecho, vez)[1].fim,      // quando ele termina
  };
}
