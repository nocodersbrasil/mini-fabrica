---
name: criar-estilo
description: Cria um estilo de desenho novo para a Mini fábrica a partir de imagens ou vídeos de referência do aluno, com ficha, peças, legenda e troca de cena próprias. Use quando o aluno pedir um estilo novo, quiser "desenhos parecidos com estas imagens", mudar um estilo que ele criou ou aprovar um estilo.
---

# Criar um estilo

O aluno não programa. Fale simples e não mostre código nem comandos.

Comando, sempre a partir da pasta do projeto: `.venv/Scripts/python.exe ferramentas/reel.py AÇÃO`

**Avise antes de começar:** criar um estilo gasta da assinatura mais do que um reel inteiro, mas é uma vez só. Espere o sim.

O estilo do aluno mora em `meus/estilos/NOME/` (nome curto, sem espaço nem acento, diferente dos que já existem). Nunca mexa nos estilos de `estilos/`.

## 1. Referências
1. Peça de 3 a 10 imagens, ou um vídeo, na pasta `meus/referencias/NOME/`. Pergunte de onde são. Vale imagem dele, com licença livre ou só para olhar o jeito de desenhar.
2. **Nunca abra os originais: gastam muito.** Rode `.venv/Scripts/python.exe ferramentas/foto.py temporarios/ref.png --referencias meus/referencias/NOME`. Saem folhas reduzidas (`ref-1.png`, `ref-2.png`...). Abra essas.
3. Pegue **o jeito**, nunca **a coisa**: linha, cor, luz, textura e composição podem; personagem, obra, cena famosa, logo, marca, assinatura, selo e texto, não. Se só der para fazer copiando, diga e proponha outro caminho.

## 2. Ficha
Escreva `ficha.md` com oito itens, uma ou duas frases concretas cada: **material, linha, preenchimento, cores, luz, profundidade, movimento, não pode aparecer.** Concreto é "contorno azul-escuro que engrossa no meio"; "traço bonito" não serve.

Movimento não vem das imagens: imagine como aquele material se mexeria na mão de alguém.

Mostre em palavras simples, com os três nomes de cor, e pergunte o que ele corrigiria. **Só desenhe depois da correção ou do sim.**

## 3. Peças
Leia `estilos/comum/regras.md` e, como modelo, a ficha e o `padrao.js` da lousa. De `pecas.js`, no máximo 150 linhas de um estilo. Crie:

| Arquivo | O que tem |
|---|---|
| `estilo.json` | `nome`, `letras_na_legenda` (15 a 19) e `cores`: três, com chave e nome |
| `pecas.js` | material, formas, cenário e uma pessoa que serve para qualquer personagem |
| `padrao.js` | a cena do farol: mar, noite, barco com menino e lampião, farol aceso, faroleiro |
| `legenda.js` | `montar(cor)` devolve `(x, bloco, t, numero)`. Faixa de 1080x230, linhas de até 900 px, palavra da vez em destaque. Use `encaixar` e `daVez` de `/estilos/comum/legenda.js` |
| `passagem.js` | `passar(x, antes, depois, avanco, numero)`, com `avanco` de 0 a 1. Nunca mostra tela vazia |

O importe dentro do estilo é por `/meus/estilos/NOME/pecas.js`.

Nesta ordem, olhando cada parte antes da próxima:
1. **Material:** papel, linha e cor numa folha de teste, o `teste.js` da pasta do estilo (a foto não abre desenhos de `temporarios/`). Se não convence aqui, nada depois conserta.
2. **Pessoa:** frente e lado, com quatro expressões (triste, surpreso, feliz, aflito) e braços que dobram. A mão segura coisas de verdade.
3. **Farol**, completo.
4. Legenda e troca de cena.

- Peça que se repete é desenhada uma vez e guardada numa tela de rascunho: um quadro tem de sair em menos de meio segundo.
- Letra só das que já vêm no Windows. Nada de internet, imagem de fora ou `Math.random`: use `sorteio(semente)`.
- A pessoa recebe roupa, cabelo, pele e tamanho por parâmetro. Assim serve para outros reels.
- No fim, liste as peças na `ficha.md`, com os parâmetros e um exemplo. É o que vai poupar assinatura em cada reel.

## 4. Lado a lado
Fotografe o farol nos quatro estilos, em tamanho de celular:
`.venv/Scripts/python.exe ferramentas/foto.py temporarios/farois.png --celular estilos/papel-recortado/padrao.js:manha estilos/pixel-art/padrao.js:aventura estilos/lousa/padrao.js:verde meus/estilos/NOME/padrao.js:COR`

Confira com frieza: a história se entende no mesmo tempo que nos outros? O rosto se lê? É mesmo este material ou parece desenho comum de computador? Tem alguma cópia da referência? **No máximo 4 rodadas de ajuste.**

Mostre ao aluno: diga o nome da imagem e que ela está na pasta `temporarios` (não tente abrir por comando). Conte o que ainda incomoda.

## 5. Aprovação
Ajuste o que ele pedir. Com o sim: `aprovar-estilo NOME --palavras "o que ele disse"`. Antes disso o estilo não aparece nos reels.

Mudar um estilo aprovado pode mudar reels já feitos quando forem gerados de novo. Avise antes.
