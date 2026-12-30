-- Peça: BANCO. Só cria o que ainda não existe: nunca apaga nada.

CREATE TABLE IF NOT EXISTS reels (
    id           INTEGER PRIMARY KEY,
    titulo       TEXT NOT NULL,
    criado_em    TEXT NOT NULL,       -- data e hora deste computador: 2026-12-26 14:30:00
    origem       TEXT NOT NULL CHECK (origem IN ('conversa', 'transcricao')),
    origem_nome  TEXT,                -- nome do arquivo transcrito
    origem_texto TEXT,                -- cópia do texto: apagar o histórico do Transcritor não quebra o reel
    versao_atual INTEGER NOT NULL
);

-- O pedido que ainda não virou roteiro: guarda o assunto e os ganchos, para continuar outro dia.
CREATE TABLE IF NOT EXISTS ideias (
    id        INTEGER PRIMARY KEY,
    criado_em TEXT NOT NULL,
    assunto   TEXT NOT NULL,
    ganchos   TEXT NOT NULL,          -- JSON: a lista de ganchos oferecidos
    reel_id   INTEGER REFERENCES reels(id) ON DELETE CASCADE  -- vazio até o roteiro ser guardado
);

-- Cada mudança no roteiro vira uma versão nova. As antigas ficam guardadas.
CREATE TABLE IF NOT EXISTS roteiros (
    id          INTEGER PRIMARY KEY,
    reel_id     INTEGER NOT NULL REFERENCES reels(id) ON DELETE CASCADE,
    versao      INTEGER NOT NULL,
    criado_em   TEXT NOT NULL,
    aprovado_em TEXT,                 -- vazio enquanto o aluno não aprovar
    aprovacao   TEXT,                 -- as palavras que o aluno usou para aprovar
    UNIQUE (reel_id, versao)
);

CREATE TABLE IF NOT EXISTS cenas (
    id         INTEGER PRIMARY KEY,
    roteiro_id INTEGER NOT NULL REFERENCES roteiros(id) ON DELETE CASCADE,
    numero     INTEGER NOT NULL,
    fala       TEXT NOT NULL,
    imagem     TEXT NOT NULL,         -- o que acontece na imagem, numa frase
    UNIQUE (roteiro_id, numero)
);

-- Os áudios de cada reel. O mesmo texto na mesma voz é reaproveitado, sem outro pedido ao Google.
CREATE TABLE IF NOT EXISTS narracoes (
    id          INTEGER PRIMARY KEY,
    reel_id     INTEGER NOT NULL REFERENCES reels(id) ON DELETE CASCADE,
    criado_em   TEXT NOT NULL,
    origem      TEXT NOT NULL CHECK (origem IN ('google', 'gravacao')),
    voz         TEXT NOT NULL,
    texto       TEXT NOT NULL,        -- o roteiro que estava aprovado quando o áudio foi criado
    arquivo     TEXT NOT NULL,        -- caminho dentro da pasta do projeto
    duracao_seg REAL NOT NULL,
    conferencia TEXT,                 -- JSON: o que o Whisper ouviu e o que ficou diferente do roteiro
    palavras    TEXT                  -- JSON: início e fim de cada palavra ouvida
);

-- Cada pedido de voz ao Google, para contar o uso do dia. Guarda também os que falharam.
CREATE TABLE IF NOT EXISTS pedidos_voz (
    id        INTEGER PRIMARY KEY,
    reel_id   INTEGER REFERENCES reels(id) ON DELETE SET NULL,
    feito_em  REAL NOT NULL,          -- segundos desde 1970
    voz       TEXT,
    resultado TEXT NOT NULL           -- enviado, pronto, erro, limite_dia, nao_saiu, fora_do_app
);

-- O trabalho demorado em andamento. A tela lê daqui.
CREATE TABLE IF NOT EXISTS execucoes (
    id        INTEGER PRIMARY KEY,
    reel_id   INTEGER NOT NULL REFERENCES reels(id) ON DELETE CASCADE,
    comecou   TEXT NOT NULL,
    processo  INTEGER NOT NULL,       -- número do processo, para saber se ainda está vivo
    situacao  TEXT NOT NULL CHECK (situacao IN ('andando', 'pronto', 'erro')),
    mensagem  TEXT NOT NULL
);

-- Os vídeos montados. A tela mostra o último e avisa quando algo mudou depois dele.
CREATE TABLE IF NOT EXISTS videos (
    id          INTEGER PRIMARY KEY,
    reel_id     INTEGER NOT NULL REFERENCES reels(id) ON DELETE CASCADE,
    criado_em   TEXT NOT NULL,
    numero      INTEGER NOT NULL,     -- 1, 2, 3... dentro do reel
    roteiro     INTEGER NOT NULL,     -- versão do roteiro usada
    narracao_id INTEGER NOT NULL,
    estilo      TEXT NOT NULL,
    cor         TEXT NOT NULL,
    legenda     INTEGER NOT NULL,     -- 1 = com legenda
    arquivo     TEXT NOT NULL,        -- caminho dentro da pasta do projeto
    duracao_seg REAL NOT NULL
);

-- A imagem parada de cada cena. Mudar uma cena cria uma linha só para ela; as outras ficam como estão.
CREATE TABLE IF NOT EXISTS imagens (
    id          INTEGER PRIMARY KEY,
    reel_id     INTEGER NOT NULL REFERENCES reels(id) ON DELETE CASCADE,
    numero      INTEGER NOT NULL,     -- número da cena
    versao      INTEGER NOT NULL,
    criado_em   TEXT NOT NULL,
    descricao   TEXT NOT NULL,        -- a frase do roteiro que foi desenhada
    estilo      TEXT NOT NULL,
    cor         TEXT NOT NULL,
    arquivo     TEXT NOT NULL,        -- caminho dentro da pasta do projeto
    digital     TEXT NOT NULL,        -- SHA-256: prova que a imagem não mudou
    aprovado_em TEXT,
    aprovacao   TEXT,                 -- as palavras que o aluno usou para aprovar
    UNIQUE (reel_id, numero, versao)
);
