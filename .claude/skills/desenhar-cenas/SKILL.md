---
name: desenhar-cenas
description: Desenha as imagens paradas de um reel da Mini fábrica, no estilo e na cor escolhidos. Use quando a skill fazer-reel chegar nas imagens ou quando o aluno pedir para desenhar as cenas, escolher ou trocar o estilo ou a cor, mudar uma imagem ou aprovar as imagens.
---

# Desenhar cenas

O aluno não programa. Fale simples e não mostre código nem comandos.

Comando, sempre a partir da pasta do projeto: `.venv/Scripts/python.exe ferramentas/reel.py AÇÃO`

## Antes
1. O roteiro precisa estar aprovado (skill `roteirista`).
2. Se o estilo ainda não foi escolhido, sugira um com o motivo e deixe o aluno escolher (`estilos` mostra todos). Guarde com `estilo REEL ESTILO --cor COR`.
3. Leia `estilos/comum/regras.md` e a `ficha.md` do estilo. A ficha lista as peças prontas: **não leia `pecas.js` inteiro**, gasta à toa. Abra só o trecho da peça que precisar.

## Desenhar
Cada cena é um arquivo: `reels/REEL/cenas/cena-N.js`. O que se repete entre cenas (cenário, personagem do reel) vai em `reels/REEL/cenas/comum.js`.

```js
export function montar(cor, fala) { /* prepara as peças */ return (x, t) => { /* desenha 1080x1920 no contexto x */ }; }
```

- Crie e mude os arquivos com as ferramentas de escrever e editar, nunca por comando: o Claude Code barra e pede mais autorizações.
- Sem `Math.random`, data, internet, letra ou imagem de fora: a mesma cena dá sempre a mesma foto. Para variar, use `sorteio(semente)`.
- A imagem parada é a de `t = 0`. Se outro instante conta melhor a cena, acrescente `export const FOTO = (fala) => fala.em("palavra");`.
- O mesmo personagem tem a mesma roupa e a mesma proporção em todas as cenas.
- Bicicleta, máquina, ferramenta: confira como é de verdade antes de desenhar. Medidas de bicicleta e engrenagens prontas em `estilos/comum/bicicleta.js`.

## Olhar antes de mostrar
1. `fotografar REEL N` e abra a imagem que o comando indicar em `imagens REEL`.
2. Várias de uma vez, em tamanho de celular: `ferramentas/foto.py temporarios/celular.png --celular CENA1.js CENA2.js`. Para ampliar um pedaço: `--recorte X,Y,LARGURA,ALTURA`.
3. Confira: dá para entender sem som? O rosto se lê? Algo cortado, torto ou na faixa da legenda? O objeto principal termina antes de 1250 px de altura?
4. **No máximo 3 rodadas por cena.** Depois disso, mostre e conte o que ainda incomoda.

## Mudar e aprovar
- Mude só o arquivo da cena pedida e fotografe só ela. As outras ficam idênticas e continuam aprovadas. Se mexer em `comum.js`, avise que outras cenas podem mudar.
- Trocar só a cor não gasta assinatura: `estilo` com a nova cor e `fotografar REEL`. As imagens precisam de nova aprovação.
- Trocar o estilo é desenhar tudo de novo. Avise que gasta bastante da assinatura e espere o sim.
- **Só o aluno aprova**, pela conversa ou pelo botão da tela. "Decide você", dito depois de ver as imagens, vale. Mostre onde estão: na tela (`abrir.bat`) ou na pasta `reels`. Com o sim dele: `aprovar-imagem REEL N N N --palavras "o que ele disse"`. Sem todas aprovadas, a animação não começa.
