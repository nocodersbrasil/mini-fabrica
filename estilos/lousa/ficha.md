# Lousa

Um quadro escolar de verdade, com moldura de madeira, canaleta, giz e apagador, desenhado por um ilustrador de cafeteria.

- **Material:** giz sobre quadro. O giz só pega nas saliências, então todo risco sai granulado e falhado. O grão é o mesmo na imagem inteira.
- **Traço:** contorno claro, mais forte do lado da luz, com a ponta apertada no começo e no fim. Detalhe pequeno (olho, dente, elo da corrente) é liso e firme.
- **Preenchimento:** golpes largos com o lado do giz, em cima de um esfumado de dedo. O quadro aparece no meio.
- **Cores:** pastéis fortes, nunca neon. Verde escolar (padrão), preto de cafeteria e azul-noite mudam o quadro e os gizes do cenário. A roupa do elenco não muda.
- **Luz:** vem de um lado só, com dono na cena. O lado claro é raspado com giz branco; o outro ganha giz escuro. A noite é o quadro com pouco giz.
- **Profundidade:** longe é fraco e esfumado; perto é firme e cheio. Em volta de cada peça fica um fio de quadro limpo, que separa os planos.
- **Movimento:** o risco se refaz 4 vezes por segundo, com 3 versões, como desenho apagado e feito de novo. O quadro não se mexe.
- **Não pode aparecer:** linha branca lisa de computador, degradê limpo, sombra de papel, brilho neon, letra ou número escrito, giz por cima da moldura.

## Peças prontas

Importe com `import * as P from "/estilos/lousa/pecas.js";`. Toda cena tem este esqueleto:

```js
export function montar(cor) {
  const q = P.criarQuadro(cor, [0.6, -0.8]);   // o segundo valor aponta para onde está a luz
  return (x, t = 0) => {
    P.limpar(q, t);
    q.forca = 0.6;  /* o que está longe */  q.forca = 1;  /* o que está perto */
    P.mostrar(q, x);                            // sempre a última linha
  };
}
```

Desenhe de trás para a frente: cada peça limpa sozinha o que estava atrás dela. `q.paleta` traz as cores do cenário: `ceu`, `nuvem`, `nuvemSombra`, `sol`, `morros` (3), `grama`, `gramaEscura`, `terra`, `estrada`, `flores` (3), `mar` (5), `noite`, `rocha`.

**Formas** (listas de pontos): `elipse(cx, cy, rx, ry, giro)`, `suave(pontos, fechada)` arredonda, `tubo(pontos, raios)` faz braço ou cano, `entre(a, b, k)`. Cores: `clara`, `escura`, `mistura`.

**Giz**
- `forma(q, pontos, cor, { contorno, volume, risco, angulo, cheio, halo, furos })`: área pintada com contorno, luz e sombra. É a peça principal. `volume` é a largura da sombra e `risco` a do giz, em px. Uma lista de formas vira uma forma só.
- `linha(q, pontos, cor, largura, { pressao, fechada })`: traço de giz.
- `mancha(q, pontos, cor)`: detalhe liso e firme.
- `hachura(q, pontos, cor, { pressao, angulo, risco, esfumado })`: giz por cima, sem apagar o que está embaixo.
- `esfumar(q, x, y, raio, cor, forca)`: pó solto, bom para brilho.
- `apagar(q, pontos, sobra)`: passa o pano.
- `em(q, { x, y, escala, giro, espelha }, () => { ... })`: desenha em outro lugar ou tamanho. Não muda a grossura do contorno.

**Cenário:** `ceu(q, { cor, ate, forca })`, `sol(q, x, y, raio)`, `lua`, `estrela`, `nuvem(q, x, y, largura, semente)`, `morro(q, linhaDeCima, cor, { ate })`, `arvore(q, x, y, tamanho)`, `casa(q, x, y, largura)`, `tufo`, `flor`, `pedra`, `poeira`, `gota` (suor), `onda(q, y, fase, cor, { altura, passo })`, `impacto(q, x, y, dentro, fora, { livre: [de, ate] })` (`livre` é o pedaço sem raios, para não cobrir a peça que importa).

**Elenco**
- `pessoa(q, quem, { x, y, escala, humor, esq, dir, inclina, cabecaGira, pernas, segura, espelha })`: de frente, em pé. `quem`: `ciclista`, `mecanica`, `menino`, `faroleiro`. `x, y` é o chão entre os pés; com `escala: 1` mede uns 650 px. `esq` e `dir` são `[ombro, cotovelo]` dos braços da imagem: 0 é para baixo, 1.57 para o lado e 2.1 em V no alto. `segura: { dir: () => { ... } }` desenha um objeto na mão, com o braço chegando de baixo.
- `humor`: `triste`, `surpreso`, `feliz` ou `aflito`. O ciclista de lado também tem `assobio`.
- `pedalando(q, { humor, pedala, levanta, pes, giroPe, cabecaGira, bike })`: o ciclista de lado, já com a bicicleta. Use dentro de `em` com `escala` perto de 0.5; a origem é o eixo da roda de trás.
- `cabeca(q, quem, { humor, perfil })`: só a cabeça, com raio perto de 100. `perfil` só existe para o ciclista.
- `mao(q, pele, { aberta, lado })`.

**Bicicleta** (em mm, ver `estilos/comum/bicicleta.js`; use dentro de `em`)
- `bicicleta(q, { pedala, pula, giro, gasto, anda, marcha })`: `pula: 1` levanta a corrente do cassete. Em movimento, passe `anda` (mm de corrente, da conta `andar` de `bicicleta.js`): a corrente corre e o risco de giz não chia. `marcha` é o número de dentes atrás.
- `engrenagem(q, dentes, { centro, gasto, giro, sentido, cor, fundo })` e `corrente(q, caminho, cor)`: para cenas bem de perto.
- `roda(q, [x, y], giro)`.
- Para a corrente aparecer no celular: `bicicleta(q, { salto: 5, grossa: 2, corCorrente: "#fffdf0" })`. `salto` levanta a corrente numa lombada sobre o cassete, sem ela sumir.

**Vídeo:** `legenda.js` (quadrinho escuro escrito a giz; a palavra da vez fica amarela e sublinhada) e `passagem.js` (o apagador passa e revela a cena nova). O app usa os dois sozinho.
