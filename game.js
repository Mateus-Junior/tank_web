// Dimensões lógicas do mapa
const LINHAS = 19;
const COLUNAS = 38;

// Tipos de terreno: 0 = livre, 1 = obstáculo, 2 = ponte
const LIVRE = 0;
const OBSTACULO = 1;
const PONTE = 2;
const VIDAS_INICIAIS = 5;
let jogoAtivo = false;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const mapa = [];

// Direções: 0=N, 1=NE, 2=E, 3=SE, 4=S, 5=SO, 6=O, 7=NO
const DIRECOES = [
  [0, -1], [1, -1], [1, 0], [1, 1],
  [0, 1], [-1, 1], [-1, 0], [-1, -1]
];

// Posições em células do mapa. Cada jogador mantém a direção pressionada.
const jogadores = {
  1: { coluna: 2, linha: 2, direcao: 4, movimento: null, cor: "#24d05a", contorno: "#075b27", tiro: null, vidas: VIDAS_INICIAIS },
  2: { coluna: 35, linha: 16, direcao: 0, movimento: null, cor: "#35a8ff", contorno: "#07518a", tiro: null, vidas: VIDAS_INICIAIS }
};

const overlay = document.getElementById("gameOverlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayMessage = document.getElementById("overlayMessage");
const overlayButton = document.getElementById("overlayButton");
const status = document.getElementById("status");

function atualizarHUD() {
  [1, 2].forEach(numero => {
    const vidas = jogadores[numero].vidas;
    document.getElementById(`vidasP${numero}`).textContent = `${vidas} / ${VIDAS_INICIAIS}`;
    document.getElementById(`coracoesP${numero}`).textContent =
      `${"♥ ".repeat(vidas)}${"♡ ".repeat(VIDAS_INICIAIS - vidas)}`.trim();
    document.getElementById(`coracoesP${numero}`).setAttribute("aria-label", `${vidas} vidas restantes`);
  });
}

function mostrarTela(titulo, mensagem, textoBotao, marca = "⚔") {
  overlayTitle.textContent = titulo;
  overlayMessage.textContent = mensagem;
  overlayButton.textContent = textoBotao;
  document.getElementById("overlayMark").textContent = marca;
  overlay.classList.remove("hidden");
}

function ocultarTela() {
  overlay.classList.add("hidden");
}

function receberDano(numero) {
  if (!jogoAtivo) return;
  const jogador = jogadores[numero];
  jogador.vidas = Math.max(0, jogador.vidas - 1);
  atualizarHUD();
  status.textContent = `Jogador ${numero} foi atingido!`;

  if (jogador.vidas === 0) {
    encerrarJogo(numero === 1 ? 2 : 1);
  }
}

function encerrarJogo(vencedor) {
  jogoAtivo = false;
  jogadores[1].movimento = null;
  jogadores[2].movimento = null;
  jogadores[1].tiro = null;
  jogadores[2].tiro = null;
  const nome = vencedor === 1 ? "VERDE" : "AZUL";
  const cor = vencedor === 1 ? "#24d05a" : "#35a8ff";
  overlayTitle.textContent = `TANQUE ${nome} VENCEU!`;
  overlayTitle.style.color = cor;
  overlayMessage.textContent = `O tanque ${nome.toLowerCase()} venceu a batalha!`;
  overlayButton.textContent = "JOGAR NOVAMENTE";
  document.getElementById("overlayMark").textContent = "🏆";
  overlay.classList.remove("hidden");
  status.textContent = `Vitória do tanque ${nome.toLowerCase()}`;
  desenharMapa();
}

function iniciarPartida() {
  jogoAtivo = false;
  jogadores[1].coluna = 2;
  jogadores[1].linha = 2;
  jogadores[1].direcao = 4;
  jogadores[1].movimento = null;
  jogadores[1].tiro = null;
  jogadores[1].vidas = VIDAS_INICIAIS;

  jogadores[2].coluna = 35;
  jogadores[2].linha = 16;
  jogadores[2].direcao = 0;
  jogadores[2].movimento = null;
  jogadores[2].tiro = null;
  jogadores[2].vidas = VIDAS_INICIAIS;

  gerarMapa();
  atualizarHUD();
  overlayTitle.style.color = "";
  status.textContent = "Partida em andamento";
  jogoAtivo = true;
  ocultarTela();
  desenharMapa();
}

function indice(linha, coluna) {
  // Converte linha/coluna (começando em zero) em índice de lista.
  return linha * COLUNAS + coluna;
}

function definirCelula(linha, coluna, tipo) {
  if (linha < 0 || linha >= LINHAS || coluna < 0 || coluna >= COLUNAS) return;
  mapa[indice(linha, coluna)] = tipo;
}

function obterCelula(linha, coluna) {
  if (linha < 0 || linha >= LINHAS || coluna < 0 || coluna >= COLUNAS) {
    return OBSTACULO; // Fora do mapa é considerado bloqueado.
  }
  return mapa[indice(linha, coluna)];
}

function gerarMapa() {
  mapa.length = 0;
  for (let i = 0; i < LINHAS * COLUNAS; i++) mapa.push(LIVRE);

  // Borda externa de obstáculos.
  for (let coluna = 0; coluna < COLUNAS; coluna++) {
    definirCelula(0, coluna, OBSTACULO);
    definirCelula(LINHAS - 1, coluna, OBSTACULO);
  }
  for (let linha = 0; linha < LINHAS; linha++) {
    definirCelula(linha, 0, OBSTACULO);
    definirCelula(linha, COLUNAS - 1, OBSTACULO);
  }

  // Obstáculos internos aleatórios, mantendo as áreas iniciais livres.
  for (let linha = 2; linha < LINHAS - 2; linha++) {
    for (let coluna = 2; coluna < COLUNAS - 2; coluna++) {
      const pertoDoInicioP1 = linha < 5 && coluna < 5;
      const pertoDoInicioP2 = linha > LINHAS - 6 && coluna > COLUNAS - 6;
      if (!pertoDoInicioP1 && !pertoDoInicioP2 && Math.random() < 0.10) {
        definirCelula(linha, coluna, OBSTACULO);
      }
    }
  }

  // Ponte central: escolhe orientação horizontal ou vertical.
  if (Math.random() < 0.5) {
    const linhaPonte = Math.floor(LINHAS / 2);
    for (let coluna = 15; coluna <= 22; coluna++) definirCelula(linhaPonte, coluna, PONTE);
  } else {
    const colunaPonte = Math.floor(COLUNAS / 2);
    for (let linha = 5; linha <= 13; linha++) definirCelula(linha, colunaPonte, PONTE);
  }

  desenharMapa();
}

function obterGeometria() {
  const rect = canvas.getBoundingClientRect();
  const largura = rect.width;
  const altura = rect.height;
  const tamanhoCelula = Math.min(largura / COLUNAS, altura / LINHAS);
  return {
    tamanhoCelula,
    offsetX: (largura - COLUNAS * tamanhoCelula) / 2,
    offsetY: (altura - LINHAS * tamanhoCelula) / 2
  };
}

function desenharTanque(jogador, geometria) {
  const { tamanhoCelula, offsetX, offsetY } = geometria;
  const x = offsetX + jogador.coluna * tamanhoCelula;
  const y = offsetY + jogador.linha * tamanhoCelula;
  const margem = tamanhoCelula * 0.13;
  const tamanho = tamanhoCelula - margem * 2;
  const espessura = Math.max(2, tamanhoCelula * 0.09);

  // Corpo do tanque e borda externa.
  ctx.fillStyle = jogador.cor;
  ctx.fillRect(x + margem, y + margem, tamanho, tamanho);
  ctx.strokeStyle = jogador.contorno;
  ctx.lineWidth = Math.max(1, tamanhoCelula * 0.045);
  ctx.strokeRect(x + margem, y + margem, tamanho, tamanho);

  // Marcador branco sobre a borda: meio das laterais para N/S/L/O;
  // quinas para as quatro direções diagonais.
  const centroX = x + tamanhoCelula / 2;
  const centroY = y + tamanhoCelula / 2;
  const meio = tamanhoCelula / 2;
  const comprimento = tamanhoCelula * 0.28;
  const canto = tamanhoCelula * 0.16;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = espessura;
  ctx.lineCap = "square";
  ctx.beginPath();

  switch (jogador.direcao) {
    case 0: // Norte: meio da borda superior
      ctx.moveTo(centroX - comprimento / 2, y + margem);
      ctx.lineTo(centroX + comprimento / 2, y + margem);
      break;
    case 1: // Nordeste: quina superior direita
      ctx.moveTo(x + tamanhoCelula - margem - canto, y + margem);
      ctx.lineTo(x + tamanhoCelula - margem, y + margem);
      ctx.lineTo(x + tamanhoCelula - margem, y + margem + canto);
      break;
    case 2: // Leste: meio da borda direita
      ctx.moveTo(x + tamanhoCelula - margem, centroY - comprimento / 2);
      ctx.lineTo(x + tamanhoCelula - margem, centroY + comprimento / 2);
      break;
    case 3: // Sudeste: quina inferior direita
      ctx.moveTo(x + tamanhoCelula - margem, y + tamanhoCelula - margem - canto);
      ctx.lineTo(x + tamanhoCelula - margem, y + tamanhoCelula - margem);
      ctx.lineTo(x + tamanhoCelula - margem - canto, y + tamanhoCelula - margem);
      break;
    case 4: // Sul: meio da borda inferior
      ctx.moveTo(centroX - comprimento / 2, y + tamanhoCelula - margem);
      ctx.lineTo(centroX + comprimento / 2, y + tamanhoCelula - margem);
      break;
    case 5: // Sudoeste: quina inferior esquerda
      ctx.moveTo(x + margem + canto, y + tamanhoCelula - margem);
      ctx.lineTo(x + margem, y + tamanhoCelula - margem);
      ctx.lineTo(x + margem, y + tamanhoCelula - margem - canto);
      break;
    case 6: // Oeste: meio da borda esquerda
      ctx.moveTo(x + margem, centroY - comprimento / 2);
      ctx.lineTo(x + margem, centroY + comprimento / 2);
      break;
    case 7: // Noroeste: quina superior esquerda
      ctx.moveTo(x + margem, y + margem + canto);
      ctx.lineTo(x + margem, y + margem);
      ctx.lineTo(x + margem + canto, y + margem);
      break;
  }
  ctx.stroke();
}

function desenharProjetil(projetil, geometria) {
  if (!projetil.ativo) return;
  const { tamanhoCelula, offsetX, offsetY } = geometria;
  const centroX = offsetX + (projetil.coluna + 0.5) * tamanhoCelula;
  const centroY = offsetY + (projetil.linha + 0.5) * tamanhoCelula;
  const lado = tamanhoCelula * 0.28;
  const [dx, dy] = DIRECOES[projetil.direcao];
  const largura = dx === 0 ? lado * 0.7 : lado;
  const altura = dy === 0 ? lado * 0.7 : lado;

  ctx.save();
  ctx.translate(centroX, centroY);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = projetil.cor;
  ctx.fillRect(-largura / 2, -altura / 2, largura, altura);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1, tamanhoCelula * 0.025);
  ctx.strokeRect(-largura / 2, -altura / 2, largura, altura);
  ctx.restore();
}

function desenharMapa() {
  const rect = canvas.getBoundingClientRect();
  const largura = rect.width;
  const altura = rect.height;
  if (!largura || !altura || mapa.length !== LINHAS * COLUNAS) return;

  const geometria = obterGeometria();
  const { tamanhoCelula, offsetX, offsetY } = geometria;

  ctx.clearRect(0, 0, largura, altura);
  ctx.fillStyle = "#202820";
  ctx.fillRect(0, 0, largura, altura);

  // Cada célula recebe preenchimento e uma borda escura explícita.
  // Isso mantém a grade visível mesmo quando as células são pequenas.
  for (let linha = 0; linha < LINHAS; linha++) {
    for (let coluna = 0; coluna < COLUNAS; coluna++) {
      const tipo = obterCelula(linha, coluna);
      const x = offsetX + coluna * tamanhoCelula;
      const y = offsetY + linha * tamanhoCelula;

      if (tipo === OBSTACULO) ctx.fillStyle = "#59645b";
      else if (tipo === PONTE) ctx.fillStyle = "#c49a5a";
      else ctx.fillStyle = "#829875";

      ctx.fillRect(x, y, tamanhoCelula, tamanhoCelula);
      ctx.strokeStyle = "#263329";
      ctx.lineWidth = Math.max(1, Math.min(2, tamanhoCelula * 0.07));
      ctx.strokeRect(
        x + ctx.lineWidth / 2,
        y + ctx.lineWidth / 2,
        Math.max(0, tamanhoCelula - ctx.lineWidth),
        Math.max(0, tamanhoCelula - ctx.lineWidth)
      );
    }
  }

  // Contorno externo da área de jogo.
  ctx.strokeStyle = "#101810";
  ctx.lineWidth = 2;
  ctx.strokeRect(
    offsetX + 1,
    offsetY + 1,
    COLUNAS * tamanhoCelula - 2,
    LINHAS * tamanhoCelula - 2
  );

  desenharTanque(jogadores[1], geometria);
  desenharTanque(jogadores[2], geometria);
  if (jogadores[1].tiro) desenharProjetil(jogadores[1].tiro, geometria);
  if (jogadores[2].tiro) desenharProjetil(jogadores[2].tiro, geometria);
}

function moverJogador(numero) {
  if (!jogoAtivo) return;
  const jogador = jogadores[numero];
  if (jogador.movimento === null) return;

  const [dx, dy] = DIRECOES[jogador.movimento];
  const novaColuna = jogador.coluna + dx;
  const novaLinha = jogador.linha + dy;

  // Não atravessa obstáculos nem sai do mapa.
  if (obterCelula(novaLinha, novaColuna) === OBSTACULO) return;

  // Evita que o tanque atravesse a quina de dois obstáculos na diagonal.
  if (dx !== 0 && dy !== 0) {
    if (obterCelula(jogador.linha, novaColuna) === OBSTACULO ||
        obterCelula(novaLinha, jogador.coluna) === OBSTACULO) return;
  }

  // Impede que os dois tanques ocupem a mesma célula.
  const outro = jogadores[numero === 1 ? 2 : 1];
  if (outro.coluna === novaColuna && outro.linha === novaLinha) return;

  jogador.coluna = novaColuna;
  jogador.linha = novaLinha;
  desenharMapa();
}

function atirar(numero) {
  if (!jogoAtivo) return;
  const jogador = jogadores[numero];
  if (jogador.tiro && jogador.tiro.ativo) return; // Um projétil ativo por tanque.

  const [dx, dy] = DIRECOES[jogador.direcao];
  const colunaInicial = jogador.coluna + dx;
  const linhaInicial = jogador.linha + dy;
  if (obterCelula(linhaInicial, colunaInicial) === OBSTACULO) return;

  jogador.tiro = {
    coluna: colunaInicial,
    linha: linhaInicial,
    direcao: jogador.direcao,
    passos: 1,
    ativo: true,
    cor: jogador.cor
  };
  desenharMapa();
}

function atualizarProjetil(numero) {
  const jogador = jogadores[numero];
  const tiro = jogador.tiro;
  if (!tiro || !tiro.ativo) return;

  const [dx, dy] = DIRECOES[tiro.direcao];
  const proximaColuna = tiro.coluna + dx;
  const proximaLinha = tiro.linha + dy;
  const outro = jogadores[numero === 1 ? 2 : 1];

  // O projétil para ao atingir um obstáculo ou o outro tanque.
  if (obterCelula(proximaLinha, proximaColuna) === OBSTACULO) {
    tiro.ativo = false;
  } else if (outro.coluna === proximaColuna && outro.linha === proximaLinha) {
    tiro.ativo = false;
    receberDano(numero === 1 ? 2 : 1);
  } else {
    tiro.coluna = proximaColuna;
    tiro.linha = proximaLinha;
    tiro.passos++;
    if (tiro.passos >= 10) tiro.ativo = false; // Alcance máximo de 10 células.
  }

  if (!tiro.ativo) jogador.tiro = null;
  desenharMapa();
}

function configurarBotoesDeTiro() {
  document.querySelectorAll(".fire").forEach(botao => {
    botao.addEventListener("pointerdown", evento => {
      evento.preventDefault();
      atirar(Number(botao.dataset.player));
    });
  });
}

function configurarControles() {
  document.querySelectorAll(".dpad button").forEach(botao => {
    const numero = Number(botao.dataset.player);
    const direcao = Number(botao.dataset.direction);

    // Pointer Events funcionam com mouse e toque; cada jogador tem seu próprio estado.
    botao.addEventListener("pointerdown", evento => {
      evento.preventDefault();
      botao.setPointerCapture(evento.pointerId);
      if (!jogoAtivo) return;
      jogadores[numero].movimento = direcao;
      jogadores[numero].direcao = direcao;
      moverJogador(numero); // Primeiro passo imediato.
      desenharMapa();
    });

    const soltar = evento => {
      evento.preventDefault();
      jogadores[numero].movimento = null;
    };
    botao.addEventListener("pointerup", soltar);
    botao.addEventListener("pointercancel", soltar);
    botao.addEventListener("lostpointercapture", () => {
      jogadores[numero].movimento = null;
    });
  });
}

function redimensionarCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) {
    requestAnimationFrame(redimensionarCanvas);
    return;
  }
  const larguraInterna = Math.max(1, Math.round(rect.width * dpr));
  const alturaInterna = Math.max(1, Math.round(rect.height * dpr));

  if (canvas.width !== larguraInterna || canvas.height !== alturaInterna) {
    canvas.width = larguraInterna;
    canvas.height = alturaInterna;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  desenharMapa();
}

// Repete o movimento enquanto o botão direcional estiver pressionado.
setInterval(() => {
  if (!jogoAtivo) return;
  moverJogador(1);
  moverJogador(2);
  atualizarProjetil(1);
  atualizarProjetil(2);
}, 150);

document.getElementById("newMap").addEventListener("click", () => {
  // Novo mapa também reinicia vidas, posições e projéteis.
  iniciarPartida();
});

overlayButton.addEventListener("click", iniciarPartida);
window.addEventListener("resize", redimensionarCanvas);
if ("ResizeObserver" in window) {
  new ResizeObserver(redimensionarCanvas).observe(canvas);
}

// Inicialização
configurarControles();
configurarBotoesDeTiro();
gerarMapa();
redimensionarCanvas();
atualizarHUD();
mostrarTela("TANK GAME", "Dois tanques, cinco vidas cada. Quem será o vencedor?", "INICIAR PARTIDA", "⚔");
