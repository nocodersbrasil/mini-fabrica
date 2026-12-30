---
name: narracao
description: Cria e troca a narração de um reel da Mini fábrica. Use quando o aluno quiser gerar a voz, ouvir, trocar de voz, usar a própria gravação, saber quantos pedidos de voz restam ou entender por que a fala saiu diferente do roteiro.
---

# Narração

O aluno não programa. Fale simples e não mostre comandos.

Comando, sempre a partir da pasta do projeto: `.venv/Scripts/python.exe ferramentas/reel.py AÇÃO`

O roteiro precisa estar aprovado. Se não estiver, use a skill `roteirista`.

## Voz do Google

Vozes: **Charon** (padrão, homem, firme), Kore (mulher, firme), Puck (homem, animado) e Sulafat (mulher, calorosa). Se ele disser "decide você", escolha pela conversa do reel.

1. Rode `voz REEL --voz NOME`, **sem** `--gastar`. Se o áudio já existir, ele é usado e nada é gasto.
2. Se o comando disser que vai gastar 1 pedido, conte ao aluno: quantos restam hoje, e que o texto vai para o Google. Na conta gratuita, pessoas podem ler. **Não pode ter dado de cliente.**
3. Só com o sim dele, dado **depois** desse aviso, rode de novo com `--gastar`. "Decide você" em resposta ao aviso vale como sim. É um pedido só, com a narração inteira.

- **Nunca repita um pedido por conta própria**, nem quando falhar ou sair com palavra trocada. Explique e deixe o aluno decidir.
- Se o texto tiver nome, telefone ou caso de cliente, sugira a gravação própria e rode `proteger REEL`. Reel protegido não vai ao Google.
- Acabaram os pedidos do dia: diga a hora em que voltam e ofereça a gravação própria.
- A conta do app só vê os pedidos feitos por ele. Se o aluno usou a chave em outro lugar hoje, anote com `pedidos --usados-fora N`.

## Gravação do aluno

Ele pode enviar pela tela ou dizer onde está o arquivo: `gravacao REEL "CAMINHO"`. Áudio ou vídeo, até 3 minutos. O original não é alterado e nada vai para a internet.

## Depois

O app ouve o áudio e compara com o roteiro. Conte ao aluno, com palavras simples:
- a duração real, ao lado da estimada;
- se faltou ou mudou alguma palavra. O Whisper, o programa que ouve o áudio, também erra: peça para ele ouvir antes de concluir;
- se a gravação dele é diferente do roteiro, que a legenda vai seguir o que ele falou.

Ele ouve pela tela (`abrir.bat`) ou abrindo o arquivo da pasta `reels`.
