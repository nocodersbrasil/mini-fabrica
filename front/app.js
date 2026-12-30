// Peça: FRONT. Mostra os reels e se atualiza sozinha quando a conversa muda algo.
"use strict";

const $ = (id) => document.getElementById(id);
let reelAberto = null;
let ultimo = "";  // o que está desenhado, para só mexer na tela quando algo mudar

function criar(tipo, classe, texto) {
  const peca = document.createElement(tipo);
  if (classe) peca.className = classe;
  if (texto !== undefined) peca.textContent = texto;
  return peca;
}

function dia(data) {
  const [ano, mes, resto] = data.split("-");
  return `${resto.slice(0, 2)}/${mes}/${ano}, ${data.slice(11, 16)}`;
}

function mostrarLista({ reels, ideias }) {
  document.title = "Mini fábrica de reels";
  $("vazio").hidden = reels.length + ideias.length > 0;
  $("ideias").replaceChildren(...ideias.map((ideia) => {
    const item = criar("li"), ganchos = criar("ol"), tirar = criar("button", "", "Tirar da lista");
    ganchos.append(...ideia.ganchos.map((gancho) => criar("li", "", gancho)));
    tirar.type = "button";
    tirar.onclick = () => enviar(`/api/ideias/${ideia.id}/esquecer`);
    item.append(criar("strong", "", ideia.assunto), criar("span", "situacao", "Esperando você: escolher o gancho"), ganchos, tirar);
    return item;
  }));
  $("lista").replaceChildren(...reels.map((reel) => {
    const ligacao = criar("a");
    ligacao.href = `#reel/${reel.id}`;
    const { curta, prontas, espera_aluno: espera } = reel.passo;
    const situacao = criar("span", `situacao ${espera ? "" : "aprovado"}`, curta);
    ligacao.append(
      criar("strong", "", reel.titulo),
      criar("span", "dados", `${reel.cenas} cenas, ${reel.palavras} palavras, cerca de ${reel.segundos} s. ${prontas} de 4 etapas prontas`),
      situacao);
    const item = criar("li");
    item.append(ligacao);
    return item;
  }));
}

function parte(classe, titulo, texto) {
  const caixa = criar("div", classe);
  caixa.append(criar("h3", "", titulo), criar("p", "", texto));
  return caixa;
}

async function enviar(endereco, opcoes = {}, depois = atualizar) {
  $("aviso").hidden = true;
  let mensagem = "A Mini fábrica está desligada. Abra o abrir.bat para ligar de novo.";
  try {
    const resposta = await fetch(endereco, { method: "POST", ...opcoes, headers: { "X-Mini-Fabrica": "1", ...opcoes.headers } });
    if (resposta.ok) return depois();
    mensagem = (await resposta.json()).mensagem || "Não deu certo. Tente de novo.";
  } catch { /* a mensagem de desligado já serve */ }
  $("aviso").className = "aviso erro";
  $("aviso").textContent = mensagem;
  $("aviso").hidden = false;
  $("aviso").scrollIntoView({ block: "center" });
}

const enviarDados = (endereco, dados) => enviar(endereco, {
  body: JSON.stringify(dados), headers: { "Content-Type": "application/json" } });
const pedirVoz = (voz, gastar) => enviarDados(`/api/reels/${reelAberto.id}/voz`, { voz, gastar });

function escolherVoz(voz) {
  if (voz.pronta) { pedirVoz(voz.nome, false); return; }
  const { restam, por_dia: total } = reelAberto.pedidos;
  $("confirmar-voz").textContent = voz.nome;
  $("confirmar-pedidos").textContent = `Isso gasta 1 pedido. Restam ${restam} de ${total} hoje.`;
  $("confirmar-privacidade").textContent = reelAberto.privacidade;
  $("confirmar-sim").onclick = () => { $("confirmar").close(); pedirVoz(voz.nome, true); };
  $("confirmar").showModal();
}

function botaoDeVoz(nome, detalhe, emUso, parado, aoClicar) {
  const botao = criar("button", "", nome);
  botao.type = "button";
  botao.append(criar("small", "", detalhe));
  botao.setAttribute("aria-pressed", emUso);
  botao.disabled = parado;
  botao.onclick = aoClicar;
  return botao;
}

const tempoDe = (segundos) => segundos.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

function mostrarNarracao(reel) {
  $("narracao").hidden = !reel.aprovado_em || reel.versao !== reel.versao_atual;
  const emUso = reel.audios.find((audio) => audio.em_uso && audio.existe && audio.do_roteiro);
  const { trabalho, pedidos } = reel;
  const andando = trabalho?.situacao === "andando";
  $("trabalho").hidden = !trabalho || trabalho.situacao === "pronto";
  $("trabalho").className = `trabalho ${trabalho?.situacao}`;
  $("trabalho").textContent = trabalho?.mensagem || "";

  $("caixa-real").hidden = $("ouvir").hidden = !emUso;
  if (emUso) {
    $("real").replaceChildren(tempoDe(emUso.duracao), criar("small", "", " segundos"));
    const endereco = `/api/audios/${emUso.id}`;
    if ($("audio").getAttribute("src") !== endereco) $("audio").src = endereco;
    $("conferencia").textContent = emUso.explicacao;
    $("conferencia").className = ["diferente", "pequenas"].includes(emUso.nivel) ? "alerta" : "";
  } else $("audio").removeAttribute("src");
  mostrarVideo(reel, emUso);

  $("vozes").replaceChildren(...reel.vozes.map((voz) => botaoDeVoz(
    voz.nome, voz.pronta ? "pronta" : reel.privado ? "não disponível" : "gasta 1 pedido",
    emUso?.origem === "google" && emUso.voz === voz.nome,
    andando || (!voz.pronta && (reel.privado || !pedidos.restam)), () => escolherVoz(voz))));
  $("pedidos").textContent = reel.privado
    ? "Reel protegido: o texto dele não pode ser enviado ao Google. Use a sua voz."
    : `Restam ${pedidos.restam} de ${pedidos.por_dia} pedidos hoje, contando os feitos por aqui. `
      + `Recomeça às ${pedidos.volta}. ${reel.privacidade}`;
  $("gravacoes").replaceChildren(...reel.audios.filter((a) => a.origem === "gravacao" && a.existe && a.do_roteiro)
    .map((a, i) => botaoDeVoz(`Gravação ${i + 1}`, `${tempoDe(a.duracao)} s`, a === emUso, andando,
      () => enviar(`/api/reels/${reel.id}/audio/${a.id}`))));
  $("arquivo").disabled = andando;
  $("enviar").classList.toggle("parado", andando);
}

function mostrarVideo(reel, emUso) {
  const comLegenda = $("com-legenda").checked, video = reel.videos[comLegenda ? "com" : "sem"], { trabalho } = reel;
  const aprovadas = reel.cenas.every((cena) => cena.foto?.aprovado_em);
  $("caixa-video").hidden = !reel.aprovado_em || reel.versao !== reel.versao_atual;
  $("video").hidden = $("baixar").hidden = !video;
  if (video) {
    const endereco = `/api/videos/${video.id}`;
    if ($("video").getAttribute("src") !== endereco) $("video").src = endereco;
    $("baixar").href = `${endereco}?baixar`;
  } else $("video").removeAttribute("src");
  const falta = !emUso ? "Falta a voz." : aprovadas ? "" : "Falta aprovar a imagem de todas as cenas.";
  $("video-situacao").textContent = falta || (!video ? `Ainda não há vídeo ${comLegenda ? "com" : "sem"} legenda. Está tudo pronto para gerar.`
    : video.atual ? `Vídeo de ${tempoDe(video.duracao)} segundos, ${comLegenda ? "com" : "sem"} legenda, feito em ${dia(video.criado_em)}.`
      : "Este vídeo é de antes da última mudança. Gere de novo para atualizar.");
  $("gerar").textContent = video ? "Gerar de novo" : "Gerar vídeo";
  $("gerar").disabled = Boolean(falta) || trabalho?.situacao === "andando";
}

function mostrarEtapas({ etapas, linha }) {
  const nomes = { feito: "etapa pronta", agora: "é a vez desta etapa", depois: "ainda não começou" };
  $("etapas").replaceChildren(...etapas.map(({ nome, situacao }) => {
    const item = criar("li", situacao, nome);
    item.append(criar("span", "", nomes[situacao]));
    return item;
  }));
  $("linha").textContent = linha;
}

function mostrarCores(reel) {
  const parado = reel.trabalho?.situacao === "andando", ids = reel.cenas.map((cena) => cena.foto?.id);
  $("caixa-cor").hidden = !reel.aprovado_em || reel.versao !== reel.versao_atual || !reel.cores.length;
  $("cores").replaceChildren(...reel.cores.map(({ cor, nome }) => {
    const botao = criar("button", "", nome);
    botao.type = "button";
    botao.setAttribute("aria-pressed", cor === reel.cor);
    botao.disabled = parado;
    botao.onclick = () => cor !== reel.cor && enviarDados(`/api/reels/${reel.id}/cor`, { cor });
    return botao;
  }));
  $("aprovar").hidden = $("caixa-cor").hidden || parado || !ids.every(Boolean) || reel.cenas.every((cena) => cena.foto.aprovado_em);
  $("aprovar").onclick = () => enviarDados(`/api/reels/${reel.id}/imagens/aprovar`, { vistas: ids });
}

function fotoDaCena(cena) {
  const caixa = criar("div", "foto");
  if (!cena.foto) { caixa.append(criar("span", "sem-foto", "Ainda sem imagem")); return caixa; }
  const botao = criar("button", "ampliar");
  botao.type = "button";
  const foto = criar("img");
  foto.src = `/api/imagens/${cena.foto.id}`;
  foto.alt = `Imagem da cena ${cena.numero}. Clique para ampliar.`;
  botao.append(foto);
  botao.onclick = () => { $("grande-foto").src = foto.src; $("grande-foto").alt = cena.imagem; $("grande").showModal(); };
  caixa.append(botao, criar("span", cena.foto.aprovado_em ? "ok" : "esperando", cena.foto.aprovado_em ? "Aprovada" : "Esperando sua aprovação"));
  return caixa;
}

function mostrarReel(reel) {
  reelAberto = reel;
  document.title = `${reel.titulo} | Mini fábrica de reels`;
  $("titulo").textContent = reel.titulo;
  mostrarEtapas(reel.passo);
  const antiga = reel.versao !== reel.versao_atual;
  $("etapas").hidden = $("linha").hidden = antiga;
  $("palavras").replaceChildren(String(reel.palavras), criar("small", "", " de até 95"));
  $("tempo").replaceChildren(String(reel.segundos), criar("small", "", " segundos"));
  $("quantas").textContent = reel.cenas.length;
  $("caixa-visual").hidden = !reel.visual;
  $("visual").textContent = reel.visual || "";

  const partes = [reel.origem === "transcricao" ? `Feito a partir de ${reel.origem_nome}.` : "Feito a partir da conversa."];
  if (reel.aprovado_em) partes.push(`Aprovado em ${dia(reel.aprovado_em)}: “${reel.aprovacao}”`);
  $("origem").textContent = partes.join(" ");

  $("versoes").hidden = reel.versoes.length < 2;
  $("versoes").replaceChildren(...reel.versoes.map(({ versao }) => {
    const atual = versao === reel.versao_atual;
    const ligacao = criar("a", "", `Versão ${versao}${atual ? " (atual)" : ""}`);
    ligacao.href = atual ? `#reel/${reel.id}` : `#reel/${reel.id}/${versao}`;
    ligacao.setAttribute("aria-current", versao === reel.versao);
    return ligacao;
  }));
  $("antiga").hidden = !antiga;
  $("antiga").textContent = `Esta é uma versão antiga. Para usar, peça na conversa: “volte para a versão ${reel.versao}”.`;

  mostrarNarracao(reel);
  mostrarCores(reel);
  $("cenas").replaceChildren(...reel.cenas.map((cena) => {
    const item = criar("li");
    const numero = criar("div", "numero", cena.numero);
    numero.setAttribute("aria-label", `Cena ${cena.numero}`);
    const textos = criar("div", "textos");
    textos.append(parte("fala", "Fala", cena.fala), parte("imagem", "Na imagem", cena.imagem));
    item.append(numero, textos, fotoDaCena(cena));
    return item;
  }));
}

async function atualizar() {
  const lugar = location.hash;
  const [, codigo, versao] = lugar.match(/^#reel\/(\d+)(?:\/(\d+))?$/) || [];
  let texto;
  let certo = false;
  let ligado = true;
  try {
    const resposta = await fetch(codigo ? `/api/reels/${codigo}${versao ? `?versao=${versao}` : ""}` : "/api/reels");
    texto = await resposta.text();
    certo = resposta.ok;
  } catch {
    ligado = false;
    texto = JSON.stringify({ mensagem: "A Mini fábrica está desligada. Abra o abrir.bat para ligar de novo." });
  }
  if (lugar !== location.hash) return;  // o aluno já foi para outra página
  if (lugar + texto === ultimo) return;
  ultimo = lugar + texto;

  let dados = {};
  try { dados = JSON.parse(texto); } catch { certo = false; }
  $("aviso").hidden = certo;
  if (!certo) {
    $("aviso").className = "aviso erro";
    $("aviso").textContent = dados.mensagem || "Algo deu errado. Feche a janela preta e abra o abrir.bat de novo.";
    if (codigo && ligado) $("aviso").append(" ", Object.assign(criar("a", "", "Ver todos os reels"), { href: "#" }));
    if (ligado) $("tela-lista").hidden = $("tela-reel").hidden = true;  // desligado: o que estava na tela continua
    return;
  }
  $("tela-lista").hidden = Boolean(codigo);
  $("tela-reel").hidden = !codigo;
  if (codigo) mostrarReel(dados); else mostrarLista(dados);
}

$("arquivo").addEventListener("change", async () => {
  const [arquivo] = $("arquivo").files;
  if (!arquivo) return;
  $("trabalho").hidden = false;
  $("trabalho").className = "trabalho andando";
  $("trabalho").textContent = "Enviando a sua gravação";
  await enviar(`/api/reels/${reelAberto.id}/gravacao`, { body: arquivo });
  $("arquivo").value = "";
  ultimo = "";
});
$("gerar").onclick = () => enviarDados(`/api/reels/${reelAberto.id}/video`, { legenda: $("com-legenda").checked });
$("com-legenda").onchange = () => mostrarReel(reelAberto);
$("pasta").onclick = () => enviar(`/api/reels/${reelAberto.id}/pasta`);
$("excluir").onclick = () => { $("excluir-titulo").textContent = reelAberto.titulo; $("confirmar-excluir").showModal(); };
$("excluir-nao").onclick = () => $("confirmar-excluir").close();
$("excluir-sim").onclick = async () => {
  $("confirmar-excluir").close();
  for (const som of [$("video"), $("audio")]) { som.removeAttribute("src"); som.load(); }  // solta os arquivos antes
  ultimo = "";
  const antes = reelAberto.id;
  await enviar(`/api/reels/${antes}/excluir`, {}, () => { location.hash = ""; });
};
$("grande-fechar").onclick = () => $("grande").close();
$("confirmar-nao").onclick = () => $("confirmar").close();
window.addEventListener("hashchange", () => { window.scrollTo(0, 0); atualizar(); });
setInterval(atualizar, 2000);
atualizar();
