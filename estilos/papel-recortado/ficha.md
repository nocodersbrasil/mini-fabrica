# Papel recortado

- **Material:** folhas de papel colorido, grossas e com grão aparente, empilhadas como num teatro de papel.
- **Traço:** não há contorno desenhado. A forma vem do corte da tesoura, levemente irregular, com a borda clara do papel aparecendo.
- **Cores:** poucas por cena, em camadas do claro ao escuro. Uma cor quente guia o olhar para o que importa. `manha` (padrão), `tarde` e `noite` mudam o cenário e a luz; a roupa do elenco não muda.
- **Luz:** vem do alto, à esquerda. Toda folha faz sombra na folha de trás; quanto mais perto, maior a sombra.
- **Movimento:** papel mexido à mão, 12 desenhos por segundo. Peças inteiras deslizam, giram e balançam em puxões curtos, com paradas; passam um pouco do ponto e voltam. Nada estica como borracha. Troca de cenário é folha entrando sobre folha, nunca uma imagem derretendo na outra.
- **Não pode aparecer:** contorno preto, brilho de plástico, degradê liso em objetos, foto, texto dentro do desenho.

## Exemplos
- `padrao.js`, o farol: noite com luz que sai de um objeto.
- `exemplo-padaria.js`: dia, balcão e duas pessoas. A expressão muda junto com o gesto.

## Peças prontas
Desenhe de trás para a frente. Pontos são listas `[[x, y], ...]` em pixels.

**`pecas.js`: papel e cenário**
- `folha(x, contorno, cor, { altura, furo, brilho })`: a peça principal. `altura` é a distância da folha de trás: 2 para detalhe, 8 para objeto, 16 para cenário.
- `recorte(pontos, { suave, tremor, semente })`: transforma poucos pontos em corte de tesoura. `suave: false` para cantos retos. `bolha(cx, cy, rx, ry, semente)`: disco. `ret(x1, y1, x2, y2)`: retângulo.
- `peca(largura, altura, ax, ay, desenhar)` guarda um conjunto pronto; `por(x, peca, { px, py, rot, sx })` coloca na cena. Use para o que se repete ou vai se mexer.
- `paleta(cor)`: `ceu` (3), `nuvem` (2), `sol` (3), `morros` (4), `terra` (4), `folhagem` (3), `parede` (3), `moldura`, e `sombra` só à noite.
- `nuvem(l, a, semente, cores, cores)`, `sol(raio, cores, lua)` e `moldura(cor)` devolvem peças. `faixa(x, linhaDoAlto, cor, { semente, suave })`, `arvore`, `moita` e `fio` desenham na hora.
- `iluminar(x, P, [cx, cy], raio)`: luz geral. É a penúltima linha da cena; a última é a moldura.
- `boneco({ casaco, pele, calca, chapeu, barba, ... })`: pessoa simples de casaco, com humor `triste`, `surpreso` ou `feliz`.

**`elenco.js`: ciclista, mecânica e bicicleta**
- `pessoa(x, "ciclista" | "mecanica", E, { px, py, humor, vira, olhar, inclina, maoE, maoD, tipoE, tipoD, cotE, cotD, pernas, frente, cruza, soMaos })`: de frente. `E` perto de 2.3. `px, py` é o quadril; a cabeça fica 152 x E acima. As mãos vão ao ponto pedido e o cotovelo dobra sozinho (`cotE` e `cotD`, 1 ou -1, escolhem o lado). Tipos de mão: `aberta`, `fechada`, `solta`. Para segurar algo, desenhe a pessoa, o objeto e de novo com `soMaos: true`.
- Humores: `susto`, `surpreso`, `feliz`, `calmo`, `assobio`, `triste`, `aflito`, `atento`.
- `pedalando(0.5)` devolve `(x, { px, py, rot, pedala, humor, levanta, pula, soltaPe, acena, corCorrente, atrasDaCorrente })`. `px, py` é o eixo da roda de trás; os outros pontos são em milímetros.
- `correnteDePerto(x, pinos, passo, { vazada, entre })` e `engrenagem()` de `estilos/comum/bicicleta.js` (com `gasto` de 0 a 1): transmissão em tamanho grande.
- `tira(x, a, b, larguraA, larguraB, cor)`: tira de papel de um ponto a outro.

**`movimento.js`: para animar**
- `poses(t, [[0, v0], [quando, v1], ...], gesto)`: cada pose é alcançada num gesto curto, passa um pouco do ponto e para.
- `troca(t, [[0, "calmo"], [quando, "susto"]])`: muda de uma vez, como a expressão do rosto.
- `percurso(t, (s, k) => quanto)`: soma o que andou em cada desenho. Zero é uma parada; valores diferentes são puxões.
- `mao(t, id, mexendo)`: o tremor de quem segura a peça. `parte` e `passa`: para efeitos curtos.

**`passagem.js`: a troca de cena.** O app usa sozinho: folha deslizando nas ímpares e papel dobrando nas pares.

**Bicicleta andando:** `andar(milimetros, marcha)` de `estilos/comum/bicicleta.js` devolve `giro`, `pedala` e `anda` juntos. Passe os três para `pedalando`. O chão anda os mesmos milímetros vezes `e`, para a roda não escorregar. `noChao(pontosDoChao, x, e)` apoia as duas rodas numa ladeira. Não passe de 36 px por desenho: mais rápido, os raios parecem girar ao contrário.

**`legenda.js`: a legenda.** Tiras de papel claro com letra grossa e escura; a palavra da vez ganha um papel vermelho por cima. O app usa sozinho.

**Cenário:** `cenario(desenhar)` e `camada(x0, y0, x1, y1, desenhar)`, em `pecas.js`, desenham uma vez só e deslizam. Use em tudo que não se mexe: a gravação fica bem mais rápida.
