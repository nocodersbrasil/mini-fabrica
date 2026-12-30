// A bicicleta certa, em milímetros. Aqui só há medidas: cada estilo desenha do seu jeito.
//
// Origem (0,0) no eixo da roda de trás; x cresce para a frente e y cresce para baixo.
// Ela aponta para a direita, porque a corrente fica do lado direito de quem pedala.
// O chão fica em y = RODA.

export const PASSO = 12.7;                    // distância entre os pinos da corrente
export const raioDe = (dentes) => PASSO / (2 * Math.sin(Math.PI / dentes));
export const RODA = 340;                      // raio com o pneu
export const EIXO_TRAS = [0, 0], EIXO_FRENTE = [1030, 0];
export const CENTRAL = [425, 65];             // onde giram os pedais
export const COROA = { centro: CENTRAL, dentes: 38, raio: raioDe(38) };
export const CASSETE = { centro: EIXO_TRAS, dentes: [32, 28, 24, 21, 18, 15, 13, 11] };  // da maior para a menor
export const NO_CASSETE = 18;                 // engrenagem em que a corrente está
export const PEDIVELA = 170;
export const ROLDANAS = { guia: { centro: [22, 100], raio: raioDe(11) }, tensora: { centro: [48, 172], raio: raioDe(11) } };

export const QUADRO = {
  selimBase: [279, -413], selim: [229, -580],
  caixaAlta: [822, -495], caixaBaixa: [868, -352], coroaGarfo: [872, -340],
  tuboSuperior: [[288, -384], [830, -470]], tuboInferior: [[858, -384], CENTRAL],
  tuboSelim: [CENTRAL, [279, -413]], canoteSelim: [[279, -413], [233, -565]],
  baseCorrente: [EIXO_TRAS, CENTRAL], apoioSelim: [EIXO_TRAS, [285, -395]],
  garfo: [[872, -340], [948, -108], EIXO_FRENTE],
  mesa: [[822, -495], [806, -545], [872, -572]], guidao: [[872, -572], [838, -600]], punho: [832, -602],
};

const soma = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const polar = (c, r, a) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];

export const pedal = (angulo) => polar(CENTRAL, PEDIVELA, angulo);

// Contorno de uma engrenagem. 'gasto' vai de 0 (nova) a 1 (no fim da vida).
// Dente novo: ponta larga e simétrica, com o vale redondo do tamanho do rolete.
// Dente gasto: a corrente come só o lado que recebe a força. Sobra um dente fino e pontudo, como barbatana
// de tubarão, com o vale alargado. Desgaste só tira metal: o dente gasto cabe dentro do novo.
// 'sentido' diz qual lado é comido. Com a bike apontando para a direita: coroa 1, cassete -1.
export function engrenagem(dentes, { gasto = 0, giro = 0, centro = [0, 0], sentido = 1, passo = PASSO } = {}) {
  const raio = passo / (2 * Math.sin(Math.PI / dentes)), volta = (Math.PI * 2) / dentes, rolete = passo * 0.31;
  const g = (a, b) => a + (b - a) * gasto, fundo = raio - rolete - passo * 0.05 * gasto;
  // [fração do passo a partir do meio do vale, raio]
  const perfil = [
    [g(-0.13, -0.25), fundo + passo * 0.035], [0, fundo], [0.13, fundo + passo * 0.035],
    [0.27, raio - passo * 0.06], [0.36, raio + passo * g(0.17, 0.14)],
    [g(0.44, 0.45), raio + passo * g(0.34, 0.26)], [g(0.56, 0.49), raio + passo * g(0.34, 0.25)],
    [g(0.64, 0.5), raio + passo * g(0.17, 0.08)], [g(0.73, 0.57), raio - passo * g(0.06, 0.12)],
  ];
  const pontos = [];
  for (let i = 0; i < dentes; i++) for (const [f, r] of perfil) pontos.push(polar(centro, r, giro + (i + f) * sentido * volta));
  return pontos;
}

// Caminho da corrente: cassete, coroa por cima, volta por baixo, roldana tensora, roldana guia, cassete.
// 'pula' levanta a corrente sobre a engrenagem de trás (0 = encaixada; 1 = subiu um dente inteiro).
// 'salto' faz a corrente saltar para cima do cassete, em passos: 3 a 5 dá para ver no celular.
export function corrente({ dentes = NO_CASSETE, pula = 0, salto = 0 } = {}) {
  const circulos = [
    { c: EIXO_TRAS, r: raioDe(dentes) + pula * PASSO * 0.9, s: 1 }, { c: CENTRAL, r: COROA.raio, s: 1 },
    { c: ROLDANAS.tensora.centro, r: ROLDANAS.tensora.raio, s: 1 }, { c: ROLDANAS.guia.centro, r: ROLDANAS.guia.raio, s: -1 },
  ];
  const n = circulos.length, saidas = [], entradas = [];
  circulos.forEach((a, i) => {
    const b = circulos[(i + 1) % n], dx = b.c[0] - a.c[0], dy = b.c[1] - a.c[1], d = Math.hypot(dx, dy);
    const frente = Math.atan2(dy, dx), k = Math.asin((a.r * a.s - b.r * b.s) / d) ;
    // reta que sai de A no sentido em que ele gira e chega em B no sentido dele
    const reta = frente + k, normal = reta - Math.PI / 2;
    saidas[i] = normal + (a.s < 0 ? Math.PI : 0);
    entradas[(i + 1) % n] = normal + (b.s < 0 ? Math.PI : 0);
  });
  const pontos = [];
  circulos.forEach(({ c, r, s }, i) => {
    const de = entradas[i];
    let arco = ((saidas[i] - de) * s) % (Math.PI * 2);
    if (arco < 0) arco += Math.PI * 2;
    const partes = Math.max(2, Math.ceil((arco * r) / 4));
    for (let k = 0; k <= partes; k++) pontos.push(polar(c, r, de + (s * arco * k) / partes));
    if (salto && !i) {   // a reta de cima também entra na curva do salto
      const de = pontos[pontos.length - 1], ate = polar(circulos[1].c, circulos[1].r, entradas[1]);
      for (let k = 1; k < 40; k++) pontos.push([de[0] + ((ate[0] - de[0]) * k) / 40, de[1] + ((ate[1] - de[1]) * k) / 40]);
      for (const p of pontos) if (p[1] < 0 || p[0] > 60) p[1] -= salto * PASSO * Math.exp(-(((p[0] - 25) / 62) ** 2));
    }
  });
  return pontos;
}

// Pinos da corrente, um a cada passo, ao longo de um caminho fechado. Os elos alternam: externo, interno.
// 'anda' é quanto a corrente já correu, em milímetros. O passo se ajusta um triz para a volta fechar sem emenda.
export function pinos(caminho, passo = PASSO, anda = 0) {
  const pontos = [...caminho, caminho[0]], saida = [];
  const volta = pontos.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pontos[i - 1][0], p[1] - pontos[i - 1][1]) : 0), 0);
  passo = volta / (2 * Math.round(volta / passo / 2));
  const par = ((anda % (2 * passo)) + 2 * passo) % (2 * passo);
  let falta = par;
  for (let i = 1; i < pontos.length; i++) {
    const [a, b] = [pontos[i - 1], pontos[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let onde = falta;
    for (; onde < d; onde += passo) saida.push([a[0] + ((b[0] - a[0]) * onde) / d, a[1] + ((b[1] - a[1]) * onde) / d]);
    falta = onde - d;
  }
  const total = Math.round(volta / passo);
  // O elo que ainda não coube no começo está no fim da volta: assim o externo continua externo.
  while (saida.length > total) saida.pop();
  if (par >= passo) saida.unshift(saida.pop());
  return saida;
}

// Quanto cada coisa gira quando a bicicleta anda 'mm' milímetros. Tudo sai da mesma conta: nada escorrega.
export function andar(mm, dentes = NO_CASSETE) {
  const roda = mm / RODA, pedala = (roda * dentes) / COROA.dentes;
  return { giro: roda, pedala, anda: pedala * COROA.raio };
}

// Põe as duas rodas no chão. 'chao' é uma lista de pontos da esquerda para a direita; x é a roda de trás, em pixels.
export function noChao(chao, x, e) {
  const raio = RODA * e, base = EIXO_FRENTE[0] * e;
  const altura = (px) => { let i = chao.findIndex(([a]) => a >= px); i = i < 0 ? chao.length - 1 : Math.max(1, i); const [a, b] = [chao[i - 1], chao[i]]; return a[1] + ((b[1] - a[1]) * (px - a[0])) / (b[0] - a[0]); };
  // o eixo fica o mais baixo possível sem a roda entrar no chão
  const eixo = (px) => { let y = Infinity; for (let d = -1; d <= 1.001; d += 0.05) y = Math.min(y, altura(px + d * raio) - raio * Math.sqrt(Math.max(0, 1 - d * d))); return y; };
  const y = eixo(x);
  let rot = 0;
  for (let k = 0; k < 6; k++) rot = Math.asin((eixo(x + base * Math.cos(rot)) - y) / base);
  return { px: x, py: y, rot };
}

// Dobra um braço ou uma perna entre dois pontos. 'lado' escolhe para onde vai o joelho ou o cotovelo.
export function dobra(de, ate, a, b, lado) {
  const dx = ate[0] - de[0], dy = ate[1] - de[1], d = Math.min(Math.hypot(dx, dy), (a + b) * 0.999);
  const base = Math.atan2(dy, dx), k = Math.acos((a * a + d * d - b * b) / (2 * a * d));
  return polar(de, a, base + k * lado);
}

// Quem pedala, visto de lado, nas mesmas medidas. Cabeça grande, para a expressão ser lida no celular.
// 'pedala' é o ângulo do pedal da frente; 'levanta' tira o corpo do selim (em mm).
export function ciclista({ pedala = 0.35, levanta = [0, 0], pes = [null, null] } = {}) {
  // Os pés não saem dos pedais: se o corpo subir mais do que a perna alcança, ele para no limite.
  if (!pes[0]) while (levanta[1] < 0 && [0, Math.PI].some((m) => { const p = soma(pedal(pedala + m), [-25, -30]); return Math.hypot(p[0] - 238 - levanta[0], p[1] + 640 - levanta[1]) > 872; })) levanta = [levanta[0] * 0.94, levanta[1] * 0.94];
  const quadril = soma([238, -640], levanta), ombro = soma([470, -985], levanta, 0.9), cabeca = soma([575, -1215], levanta, 0.95);
  const pernas = [0, Math.PI].map((meia, i) => {
    const pe = pes[i] || soma(pedal(pedala + meia), [-25, -30]);
    return { quadril, joelho: dobra(quadril, pe, 440, 440, -1), pe };
  });
  const mao = QUADRO.punho;
  return { quadril, ombro, cabeca, raioCabeca: 185, pernas, braco: { ombro, cotovelo: dobra(ombro, mao, 300, 300, 1), mao } };
}
