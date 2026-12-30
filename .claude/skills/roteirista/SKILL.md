---
name: roteirista
description: Escreve, muda, guarda e aprova o roteiro de um reel na Mini fábrica. Use quando o aluno quiser só o roteiro ou os ganchos, ou quando a skill fazer-reel chegar no roteiro; também para aproveitar uma transcrição do Transcritor, mudar uma cena ou uma fala, voltar para uma versão anterior, aprovar o roteiro ou fazer e mudar o jeito de falar guardado.
---

# Roteirista

O aluno não programa. Fale simples, sem termo técnico e sem mostrar comandos.

O roteiro é guardado por este comando, sempre a partir da pasta do projeto:

`.venv/Scripts/python.exe ferramentas/reel.py AÇÃO`

Se a pasta `.venv` não existir, peça para o aluno abrir o `instalar.bat` e pare aqui.

## 1. O jeito de falar do aluno

Leia `meus/jeito-de-falar.md`. Se existir, vá para o passo 2.

Se não existir, **não trave o pedido dele**: escreva simples e direto e, junto dos ganchos, diga em uma frase que ele pode colar um texto dele ou pedir "aprende meu jeito de falar". Se colar, use já neste roteiro.

Quando ele pedir, faça a entrevista: **uma pergunta por mensagem**, esperando a resposta. São cinco:

1. Sobre o que você fala nos seus vídeos?
2. Para quem? Descreva uma pessoa que assiste.
3. Como você fala no dia a dia? Pode contar gírias, bordões e palavras que repete.
4. O que você não suporta ouvir em vídeo?
5. Me dê um exemplo seu: cole um texto que você falou ou escolha uma transcrição do Transcritor.

- Nunca passe de cinco perguntas. Pule a que ele já respondeu.
- Na quinta, se houver transcrições (`transcricoes`), mostre a lista para ele escolher e leia com `transcricao NUMERO`.
- Se ele não quiser responder alguma, siga sem ela.

Depois crie `meus/jeito-de-falar.md` com estas seções, em frases curtas, para ele poder editar:

```
# Meu jeito de falar
Pode mudar o que quiser neste arquivo. Ele é lido antes de cada roteiro.

## Sobre o que eu falo
## Para quem
## Como eu falo
## O que eu não suporto ouvir
## Trechos meus, do jeito que falei
```

Em "Como eu falo", anote o que se vê no exemplo dele: tamanho das frases, como começa, palavras que repete, como chama quem assiste. Em "Trechos meus", copie de 3 a 6 frases dele sem corrigir. Avise que o arquivo existe e que pode ser editado.

## 2. O assunto

Dica prática, número, regra (de saúde, conserto, dinheiro) ou explicação de por que algo acontece: confira antes em **duas fontes confiáveis e independentes** (universidade, órgão público, sociedade científica), se puder pesquisar. Abra as páginas: o resumo da busca não basta. Diga ao aluno quais foram, com o endereço, junto dos ganchos. Se elas não concordam ou você não puder pesquisar, fique no que é conhecimento comum e seguro, e avise.

Pode vir da conversa ou de uma transcrição. Se vier de transcrição:

- **Use só o que a pessoa disse.** Não complete com número, exemplo, nome ou promessa que não está lá.
- A transcrição erra nomes. Se um nome de ferramenta, marca ou pessoa parecer estranho, **pergunte ao aluno** qual é. Não adivinhe.
- Escolha uma ideia. O resto pode virar outro reel.

Se vier da conversa e faltar um fato, pergunte. Nunca invente dado, cliente, resultado ou caso e apresente como real. Uma situação imaginada precisa soar como imaginada ("imagina que...").

## 3. Três ganchos

Antes do roteiro, ofereça **três ganchos bem diferentes** e pare. Diferentes na ideia, não nas palavras. Por exemplo: um contraria o que se costuma achar, um mostra uma cena concreta, um aponta um erro que a pessoa comete hoje.

Cada gancho provoca **sobre o assunto do vídeo**. Quem ouvir só ele já sabe do que se trata.

Antes de mostrar, guarde: escreva `temporarios/ideia.json` com `{"assunto": "...", "ganchos": ["...", "...", "..."]}` e rode `ideia temporarios/ideia.json`. Assim ele pode fechar tudo e escolher outro dia.

O aluno escolhe, mistura ou diz "decide você". Nesse caso, escolha e diga o motivo numa frase.

## 4. O roteiro

- **4 a 6 cenas e até 95 palavras de fala**, somando tudo.
- Cada cena tem a **fala** e **uma frase sobre o que acontece na imagem**.
- **A imagem conta a história, não repete a fala.** Se a fala diz "ele perdeu o cliente", a imagem não é "um homem perde um cliente": é "ele acena, e a porta da loja se fecha sozinha".
- Uma pessoa, objeto ou lugar atravessa as cenas e muda do começo ao fim. Sem som, ainda dá para entender uma história.
- A imagem precisa caber num desenho simples: poucos personagens, uma ação clara. Sem texto dentro do desenho, marca, logo ou pessoa famosa.
- Ordem: gancho, desenvolvimento, **resolução com impacto** e só então a chamada final.
- **Uma ideia só.** Se uma cena pode sair sem fazer falta, ela sai.
- Frase curta, de quem está falando, com as palavras do arquivo do aluno.
- A chamada final pede uma coisa só, ligada ao assunto.

### Nunca
- Emoji.
- Pergunta genérica de abertura: "você sabia que...", "já parou para pensar...".
- "Não é sobre X, é sobre Y", nem a mesma fórmula com outras palavras.
- "A verdade é que", "e é aí que tudo muda".
- Frase de efeito que não faz sentido ao pé da letra. Teste: o que a frase diz pode acontecer de verdade?
- Dado ou caso inventado apresentado como real.
- O que o aluno disse que não suporta ouvir.

## 5. Antes de mostrar

Leia cada fala como se fosse dizer em voz alta, de uma vez só. Corrija o que:
- faria perder o fôlego ou tropeçar;
- ninguém fala numa conversa ("porém", "além disso", "através de", "a fim de");
- tem três itens em fila só para dar ritmo;
- parece legenda ou anúncio, e não gente falando.

Confira também: cada frase é verdade? Está na transcrição? O final responde ao gancho?

## 6. Guardar e mostrar

1. Escreva `temporarios/roteiro.json`: `{"titulo": "...", "cenas": [{"fala": "...", "imagem": "..."}]}`. O título é curto e serve para o aluno achar o reel na lista.
2. Guarde: `salvar temporarios/roteiro.json`. Acrescente `--ideia NUMERO` se os ganchos foram guardados e `--transcricao NUMERO` se veio de transcrição. Se é mudança num reel que já existe, `--reel NUMERO`.
3. Se o comando recusar, corrija o roteiro e tente de novo. Se avisar "CONFIRA", veja se o nome ou número foi mesmo dito.
4. Mostre ao aluno o roteiro inteiro, por cena, com o número de palavras e o tempo. Diga que também está na tela (`abrir.bat`).
5. Pergunte se aprova ou o que quer mudar.

Toda mudança vira uma versão nova; as antigas continuam guardadas. Para voltar: `voltar REEL VERSAO`. Para mostrar uma antiga: `ver REEL --versao N`.

## 7. Aprovação

**Só o aluno aprova.** Vale quando ele diz claramente que aprova o roteiro que acabou de ver: "aprovado", "pode seguir", "gostei, vai esse". "Decide você", dito depois de ver o roteiro, também vale.

**Não vale:** silêncio, "legal", "interessante", uma pergunta, um elogio com pedido de mudança ou a escolha do gancho. Na dúvida, pergunte: "Posso considerar aprovado?".

Aprovou: `aprovar REEL VERSAO --palavras "o que ele disse"`. Copie as palavras dele, sem melhorar. Nunca aprove por conta própria.

Mudar o roteiro ou voltar para outra versão pede aprovação de novo. Sem ela, a voz e os desenhos não começam.
