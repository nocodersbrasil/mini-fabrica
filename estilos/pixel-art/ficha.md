# Pixel art

Cara de jogo de aventura de 16 bits. As regras comuns estão em `estilos/comum/regras.md`.

- **Material:** quadradinhos. A tela tem 216 x 384 e cresce 5 vezes, sem suavizar. Cada bloco de 5 x 5 pixels da imagem final tem uma cor só.
- **Traço:** silhueta clara, contorno de 1 quadradinho na cor escura do próprio material (nunca preto em tudo). Rosto e mãos são desenhados à mão, letra por letra.
- **Cores:** até 48 por imagem, só da paleta. Sombra puxa para o frio, luz para o quente. Céu e chão mudam de tom em pontilhado. As 3 opções: dia de aventura, pôr do sol e noite neon. Só o cenário e a luz mudam: a roupa é sempre a mesma.
- **Luz:** vem de um lado só, em blocos de sombra, base e luz. No pôr do sol e no neon, a borda virada para a luz acende. O facho do farol troca as cores do céu, sem transparência.
- **Movimento:** por pose, 8 a 12 desenhos por segundo. Tudo anda de quadradinho em quadradinho. Na bicicleta, `anda` faz a corrente correr.
- **Não pode aparecer:** borrão, transparência, degradê liso, sombra desfocada, peça girada depois de pronta, quadradinhos de tamanhos diferentes, pixel solto, cor fora da paleta.

## Peças prontas (`pecas.js`)

Todas as medidas são em quadradinhos: x de 0 a 216, y de 0 a 384. Faixa da legenda: y de 264 a 300. Nada importante acima de y = 40.

**Começo e fim de toda cena**
- `novaTela(cor, { noite, luz })`: cria a tela `t`. `luz` aponta para onde fica a luz: `[0.7, -0.7]` é em cima, à direita. `noite: true` escurece o "Dia de aventura" e é obrigatório para usar `mar` e `facho` nessa cor. `t.luz` pode mudar no meio da cena.
- `t.mostra(x)`: última linha; leva o desenho para a imagem final.

**Formas:** `elipse(cx, cy, rx, ry)`, `poligono(pontos)`, `tubo(a, b, raioA, raioB)`, `caminho(pontos, raio)`, `junta(...formas)`, `corta(forma, (x, y) => ...)`, `TUDO`.

**Pintar**
- `t.pinta(forma, "vermelho.2")`: cor lisa. `t.pinta(forma, "vermelho", { claro: 2, sombra: 3 })`: com volume; os números são as larguras da luz e da sombra.
- `t.peca((c) => { c.pinta(...); })`: pinta numa camada, põe contorno e cola. Use para tudo que precisa se destacar do fundo.
- `t.degrade(forma, ["ceu.0", "ceu.1"], (x, y) => 0 a 1)`: pontilhado.
- `t.mapa(["..kk..", ".kyyk."], x, y)`: desenho à mão; as letras estão em `LETRAS`.
- `t.ilumina(forma, nivel, forca)`: facho de luz, níveis 1 a 3. `t.linha`, `t.ponto`: detalhes.

**Rampas de cor** (0 = contorno, 1 = sombra, 2 = base, 3 = luz): `amarelo`, `pele`, `peleM`, `castanho`, `petroleo`, `marinho`, `vermelho`, `creme`, `metal`, `laranja`, `verde`, `nuvem`, `astro`, `longe`, `meio`, `grama`, `terra`; `ceu` e `mar` vão de 0 a 4; `tinta` só tem 0. Nem toda rampa tem o tom 0: a tela avisa se a cor não existir.

**Cenário**
- `nuvem(t, x, y, largura, semente)`: y é a base. Com `"terra"` no fim, vira poeira.
- `montanhas(t, [[x, y, largura]], base)`, `morro(t, (x) => y, "meio" ou "grama", { funda })`, `arvore(t, x, y, tamanho)`, `moita(t, x, y, largura, semente)`, `pedra(t, x, y, raio)`, `tufo(t, x, y)`, `flor(t, x, y, 0 ou 1)`, `capim(t, x, y, altura, curva, cor)`.
- `onda(t, y, { alto, largo, fase, tom, clareia })` e `marola(t, x, y, largura, cor)`.
- `estouro(t, x, y, raio)`: marca o lugar de uma pancada.

**Gente de frente:** `pessoa(t, { quem, x, y, humor, esq, dir, maoEsq, maoDir, sentado })`
- `quem`: `"ciclista"`, `"mecanica"` ou `"menino"` (capa amarela, sempre com `sentado: true`). `(x, y)` é o chão entre os pés. Altura: uns 108 quadradinhos, um quarto da tela.
- `humor`: `triste`, `surpreso`, `feliz`, `aflito`, `atento`.
- `esq` e `dir`: ângulo dos braços, de 0 (caído) a 2,6 (bem alto), do lado esquerdo e direito da imagem. Mão: `"aberta"`, `"punho"` ou `"caida"`; sem dizer, ela combina com o braço.
- Devolve `{ esq, dir }`, o lugar das mãos, para encaixar um objeto.

**Bicicleta e ciclista de lado:** `bicicleta(t, { x, y, angulo, pedala, anda, pula, pancada, ciclista })`
- `(x, y)` é o eixo da roda de trás; a bike ocupa 171 dos 216 de largura. `angulo` negativo sobe para a direita. `pula: 1` solta a corrente do cassete. `pancada` é o raio do estouro.
- `ciclista: null` deixa a bike sozinha. Com gente: `{ humor, levanta: [mm, mm], empina: [mm, mm], peSolto: [mm, mm] }`: tira o corpo do selim, sobe só o quadril e solta o pé da frente do pedal.
- Devolve `q`, que leva qualquer medida de `bicicleta.js` para a tela.
- Para uma peça de perto (dente, elo, medidor), não amplie esta bike: desenhe de novo, grande, com `poligono(engrenagem(...))` de `bicicleta.js`.

**Vídeo:** `legenda.js` (caixa de diálogo com letras na grade; a palavra da vez fica amarela) e `passagem.js` (a cena nova surge em blocos). O app usa os dois sozinho. Só maiúsculas, com todos os acentos do português.
