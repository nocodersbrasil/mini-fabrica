---
name: animar-cenas
description: Anima as cenas aprovadas de um reel da Mini fábrica, no tempo da fala, e gera o vídeo. Use quando as imagens forem aprovadas ou quando o aluno pedir para animar, gerar, refazer ou ver o vídeo, ou mudar o movimento de uma cena.
---

# Animar cenas

O aluno não programa. Fale simples e não mostre código nem comandos.

Comando, sempre a partir da pasta do projeto: `.venv/Scripts/python.exe ferramentas/reel.py AÇÃO`

## Antes
1. Roteiro aprovado, narração escolhida (`narracao REEL`) e todas as imagens aprovadas (`imagens REEL`). O app recusa se faltar algo.
2. Leia a parte de movimento da `ficha.md` do estilo. Não leia `pecas.js` inteiro.

## Dar movimento
Mude o mesmo arquivo da imagem, `reels/REEL/cenas/cena-N.js`. O desenho aprovado continua igual: acrescente só o movimento.

```js
export function montar(cor, fala) {
  const CAI = fala.em("três");               // segundos desde que a cena entrou, até a palavra começar
  return (x, t) => { /* desenha o instante t */ };
}
```

- `fala.em("trecho")` é o começo e `fala.fim("trecho")` o fim. Para a segunda vez que a palavra aparece: `fala.em("a", 2)`. `fala.dura` é o tempo da cena.
- **Nunca use segundos fixos do vídeo.** Prenda tudo às palavras: assim, trocar a voz acerta a animação sozinha.
- Mude os arquivos com as ferramentas de escrever e editar, nunca por comando.
- **Uma ação principal por cena,** com começo, meio e fim. O momento mais forte cai na palavra que fala dele. O resto só acompanha.
- O rosto muda no mesmo momento da ação.
- Nada flutua nem escorrega: o que está no chão anda com o chão, o que é segurado anda com a mão.
- Nada pode tampar rosto, mão ou a peça que a cena explica. A faixa de 1285 a 1515 px de altura é da legenda, e ela **não encosta no objeto principal**: ele termina antes de 1250 px.
- **O momento mais importante da cena fica visível por pelo menos 1 segundo** antes da troca. Se a palavra dele é a última da fala, comece a ação uma ou duas palavras antes (`fala.em("palavra anterior")`).
- O que não se mexe vai para `cenario()` ou `camada()`: é desenhado uma vez só.
- O vídeo segura cerca de 1 segundo parado no fim. Se a última cena tem algo que não pode congelar (alguém andando, chuva), acrescente nela `export const SEGUE = true;`.
- A cena entra enquanto a anterior sai: ela já precisa estar em movimento em `t = 0`.

## Gerar e olhar
Para ver um momento da cena antes do vídeo: `ferramentas/foto.py temporarios/momentos.png CENA.js::palavra CENA.js::palavra+0.4`.
1. `video REEL`. A legenda entra sozinha, com as palavras do roteiro. Se o aluno não quiser: `video REEL --sem-legenda`. Só regrava o que mudou. Leva perto de 1 minuto e não gasta pedido de voz.
2. `ferramentas/foto.py temporarios/quadros.png --video reels/REEL/video/ARQUIVO.mp4` cria folhas com o vídeo inteiro em quadros. Abra todas.
3. Confira: a ação cai na palavra certa? A legenda tampa ou encosta em rosto, mão ou objeto principal? O momento mais importante dura 1 segundo (6 quadros da folha)? Algo cortado ou solto? A troca de cena tem tela vazia?
4. **No máximo 3 rodadas.** Depois, mostre e conte o que ainda incomoda.

## Mudar
- Uma cena: mude só o arquivo dela. As outras são reaproveitadas.
- Cor ou voz: não mexa no código. Troque com `estilo` ou `voz` e gere de novo. Cor nova pede nova aprovação das imagens.
- Palavra errada na legenda: ela copia o roteiro. Corrija o roteiro, que vira versão nova e pede aprovação e narração.
- Erro "A fala desta cena não tem...": a palavra usada em `fala.em` saiu do roteiro. Escolha outra que diga o mesmo.
