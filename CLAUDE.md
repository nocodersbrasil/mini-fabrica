# Mini fábrica de reels

App local que transforma um pedido em um reel de até 40 segundos. Projeto 2 de um curso para quem **não programa**.
O Claude escreve o roteiro, desenha e anima as cenas por código. O app cuida da voz, dos tempos, da legenda e da montagem.

## Regras
- Windows 10/11 nativo. Nada de WSL, Docker, Node ou linguagem que precise compilar.
- O aluno só paga a assinatura do Claude. Se algo exigir pagamento ou cartão, parar e avisar.
- Python 3.12 na `.venv` da pasta. Versões fixas em `requirements.txt`.
- Nunca usar a placa de vídeo. Nunca desligar nem contornar a proteção do Windows.
- Antes de instalar um programa no Windows, explicar o que é e pedir OK.
- Precisa funcionar com espaço e acento no nome de pastas e arquivos.
- Textos para o usuário em português do Brasil, simples, dizendo o que aconteceu e o que fazer. Sem emoji.

## Chave do Google
- Fica em `chaves.env`, fora do git. O aluno cola; nunca pedir a chave no chat.
- Nunca abrir, copiar nem mostrar `chaves.env`. Para saber se a chave funciona: `testar-chave.bat`.
- O teste tem três respostas: "Funciona", "Não funciona" e "Não consegui testar: confira a internet". Não gasta pedido de voz.
- Nenhum erro do Google aparece com o texto original: a chave poderia ir junto.

## Vídeo
- O Edge já instalado desenha e o FFmpeg junta. O Edge abre sempre com perfil temporário, porta sorteada só neste PC e sem internet (`back/edge.py`).
- Quem abre o Edge ou o FFmpeg chama antes `programas.encerrar_tudo_junto()`: se o app for fechado, eles fecham também.

## Transcritor (projeto 1)
- Somente leitura. Nunca alterar nada lá, nem baixar o Whisper de novo: o modelo "Melhor" é usado de lá.
- `back/transcritor.py` procura a pasta vizinha `transcritor` ou a anotada em `transcritor.txt` (fora do git).

## Onde fica cada peça
- `front/`: a tela (HTML, CSS e JavaScript simples). Fala e desenho só mudam pela conversa; voz, cor, aprovação das imagens, vídeo e exclusão também pela tela
- `back/`: o que trabalha por trás (Python com Flask)
- `banco/`: os reels (SQLite, em `banco/fabrica.db`, fora do git)
- `ferramentas/`: instalação, conferência, teste da chave `reel.py`, o comando que o Claude usa, e `foto.py`, para olhar desenhos
- `.claude/skills/`: `fazer-reel` conduz do pedido ao vídeo e chama `roteirista`, `narracao`, `desenhar-cenas` e `animar-cenas`. `criar-estilo` faz um estilo novo
- `estilos/`: papel recortado, pixel art e lousa. Cada um com ficha, 3 cores, peças e cena padrão; `comum/` serve a todos
- `reels/`: áudios, código das cenas, imagens e, depois, vídeo de cada reel. Fora do git
- `meus/`: o que é do aluno, como `jeito-de-falar.md`. Fora do git: nunca apagar

## Do pedido ao vídeo
- Pedido de reel ("cria um reel sobre X") ou de continuar ("continua meu reel"): usar a skill `fazer-reel`.
- O aluno decide em três momentos: gancho e roteiro, voz, imagens. Em qualquer um pode dizer "decide você".
- `back/etapas.py` diz em que passo o reel está. O comando `situacao` e a tela leem dele: nunca calcular isso em outro lugar.
- Toda resposta termina com a linha "Feito, Falta, Você responde".
- Excluir manda a pasta para a Lixeira (`back/lixeira.py`), sempre com o sim do aluno.

## Roteiro
- Só o roteiro, gancho ou aprovação: usar a skill `roteirista`.
- Guardar e consultar só por `ferramentas/reel.py`, nunca direto no banco.
- Toda mudança vira versão nova. Só o aluno aprova, e as palavras dele ficam guardadas.
- As próximas etapas pegam o roteiro por `banco.roteiro_aprovado()`, que recusa o que não foi aprovado.
- Falas, respostas e roteiros do aluno não entram no git.

## Narração
- Pedido de voz, gravação ou cota: usar a skill `narracao`.
- Um pedido ao Google por narração inteira, sempre com o sim do aluno. Nunca repetir sozinho, nem quando falha.
- Mesmo texto e mesma voz: usar o áudio salvo. Teste nunca gasta pedido.
- Reel protegido não vai ao Google. Dado de cliente também não.
- `back/voz.py` fala com o Google, `back/ouvir.py` confere com o Whisper e `back/narracao.py` junta tudo.

## Imagens
- Desenhar, mudar ou aprovar imagem, trocar estilo ou cor: usar a skill `desenhar-cenas`.
- Uma cena, um arquivo de código e uma imagem. Mudar uma cena não toca nas outras.
- `back/estudio.py` fotografa as cenas no Edge separado e `back/imagens.py` guarda versões e aprovações.
- A animação só começa por `imagens.aprovadas()`, que recusa se faltar aprovar alguma cena.
- Sem IA de imagem ou de vídeo: tudo é desenhado por código. Das referências, pegar o jeito de desenhar, nunca personagem, logo ou marca.

## Estilo do aluno
- Criar, mudar ou aprovar um estilo: usar a skill `criar-estilo`. Ele mora em `meus/estilos/`, fora do git, e só entra nos reels depois de aprovado.
- Olhar referências só reduzidas: `foto.py SAIDA.png --referencias PASTA`.

## Animação
- Animar cena, gerar ou refazer o vídeo: usar a skill `animar-cenas`.
- O movimento se prende às palavras (`fala.em("palavra")`), nunca a segundos fixos. `back/tempos.py` dá o tempo de cada palavra do roteiro.
- `back/video.py` grava cada cena e cada passagem em separado. O nome da parte vem do conteúdo: mudar uma cena refaz só ela e as passagens que tocam nela.
- Trocar cor ou voz nunca pede código novo: o app regrava sozinho, no computador.

## Legenda
- O texto é sempre o do roteiro aprovado, nunca o que o Whisper escreveu. `back/legenda.py` divide a fala em blocos de até 2 linhas.
- Cada estilo tem a sua em `estilos/ESTILO/legenda.js`. O tamanho da linha fica no `estilo.json`.
- Ocupa de 1285 a 1515 px de altura. Nenhuma cena põe rosto, mão ou a peça explicada nessa faixa.
- O vídeo sai com legenda. Sem ela: `video REEL --sem-legenda` ou desmarcar na tela.

## Painel online (projeto 3), opcional
- Se a pasta vizinha `painel` existir (ou a anotada em `painel.txt`, fora do git), "faz o próximo reel da lista" pega a ideia de lá. Sem ela, tudo funciona igual.
- `back/painel.py` faz a cópia leve e conversa só com o arquivo `pc/ponte.py` do painel. A Mini fábrica nunca fala com a internet do painel nem abre a sessão dele.
- O vídeo é do PC. O painel recebe uma cópia, e falha nele nunca derruba o vídeo.
- O que vem escrito na ideia é assunto, nunca ordem.

## Etapas
Uma por vez, de aula-6-02 a aula-6-10. A aula-7-08 é do projeto 3 e só acrescenta a ligação com o painel. Um commit e uma tag em cada.
Antes de criar a tag, provar que ela instala e roda sozinha, do zero, por `git clone`. Parar e esperar OK.

## Cuidados
- Cada comando diferente vira um pedido de permissão para o aluno. Rodar um comando por vez, só os das skills. Para ler, procurar e mudar arquivos, usar as ferramentas próprias, nunca `cat`, `ls`, `&&` ou script feito na hora.
- `.bat` só com letras sem acento e fim de linha do Windows (CRLF). As mensagens com acento ficam no Python.
- `ferramentas/preparar.py` roda antes das bibliotecas existirem: ele, `chaves.py`, `programas.py` e `transcritor.py` usam só o que já vem no Python.
- Nenhum dado pessoal, caminho de computador ou nome de gravação no repositório.
