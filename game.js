// Tank Game: duelo local, rio aleatorio e melhor de três.
const LINHAS = 19;
const COLUNAS = 38;
const LIVRE = 0, OBSTACULO = 1, PONTE = 2, RIO = 3;
const VIDAS_INICIAIS = 5;
const MAX_TIROS = 3;
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const mapa = [];
const DIRECOES = [ [0,-1], [1,0], [0,1], [-1,0] ]; // cima, direita, baixo, esquerda
const teclas = new Set();
let jogoAtivo = false;
let partidaEncerrada = false;
let pontuacao = {1:0, 2:0};
let rodada = 1;
let orientacaoRio = 'horizontal';
let faixaRio = 0;
let pontePos = 0;
let ultimoVencedorRodada = 0;

const jogadores = {
  1: {coluna:2, linha:2, direcao:2, movimento:null, cor:'#24d05a', contorno:'#075b27', vidas:VIDAS_INICIAIS, tiros:[], inicio:{coluna:2,linha:2}},
  2: {coluna:35, linha:16, direcao:0, movimento:null, cor:'#35a8ff', contorno:'#07518a', vidas:VIDAS_INICIAIS, tiros:[], inicio:{coluna:35,linha:16}}
};

const $ = id => document.getElementById(id);
function indice(linha,coluna){ return linha * COLUNAS + coluna; }
function definirCelula(linha,coluna,tipo){ if(linha>=0&&linha<LINHAS&&coluna>=0&&coluna<COLUNAS) mapa[indice(linha,coluna)] = tipo; }
function obterCelula(linha,coluna){ if(linha<0||linha>=LINHAS||coluna<0||coluna>=COLUNAS) return OBSTACULO; return mapa[indice(linha,coluna)]; }
function celulaEhRio(linha,coluna){ return obterCelula(linha,coluna) === RIO; }

function gerarMapa(){
  mapa.length=0;
  for(let i=0;i<LINHAS*COLUNAS;i++) mapa.push(LIVRE);
  for(let c=0;c<COLUNAS;c++){ definirCelula(0,c,OBSTACULO); definirCelula(LINHAS-1,c,OBSTACULO); }
  for(let l=0;l<LINHAS;l++){ definirCelula(l,0,OBSTACULO); definirCelula(l,COLUNAS-1,OBSTACULO); }

  // O rio atravessa o mapa inteiro e tem exatamente três células de largura.
  orientacaoRio = Math.random()<0.5 ? 'horizontal' : 'vertical';
  if(orientacaoRio==='horizontal'){
    faixaRio = Math.floor(LINHAS/2)-1;
    for(let l=faixaRio;l<faixaRio+3;l++) for(let c=1;c<COLUNAS-1;c++) definirCelula(l,c,RIO);
    pontePos = Math.floor(COLUNAS/2);
    // Ponte de uma célula de largura atravessando as três células do rio.
    for(let l=faixaRio;l<faixaRio+3;l++) definirCelula(l,pontePos,PONTE);
  } else {
    faixaRio = Math.floor(COLUNAS/2)-1;
    for(let c=faixaRio;c<faixaRio+3;c++) for(let l=1;l<LINHAS-1;l++) definirCelula(l,c,RIO);
    pontePos = Math.floor(LINHAS/2);
    for(let c=faixaRio;c<faixaRio+3;c++) definirCelula(pontePos,c,PONTE);
  }

  // Obstáculos aleatórios; não bloqueiam o rio, a ponte ou as áreas de nascimento.
  for(let l=2;l<LINHAS-2;l++) for(let c=2;c<COLUNAS-2;c++){
    const pertoP1=l<5&&c<5, pertoP2=l>LINHAS-6&&c>COLUNAS-6;
    if(!pertoP1&&!pertoP2&&obterCelula(l,c)===LIVRE&&Math.random()<0.085) definirCelula(l,c,OBSTACULO);
  }
}

function obterGeometria(){
  const r=canvas.getBoundingClientRect(), tam=Math.min(r.width/COLUNAS,r.height/LINHAS);
  return {tam,ox:(r.width-COLUNAS*tam)/2,oy:(r.height-LINHAS*tam)/2};
}
function desenharTanque(j,g){
  const {tam,ox,oy}=g, x=ox+j.coluna*tam, y=oy+j.linha*tam, m=tam*.13, s=tam-2*m;
  ctx.fillStyle=j.cor; ctx.fillRect(x+m,y+m,s,s); ctx.strokeStyle=j.contorno; ctx.lineWidth=Math.max(1,tam*.045); ctx.strokeRect(x+m,y+m,s,s);
  const cx=x+tam/2, cy=y+tam/2, len=tam*.3;
  ctx.strokeStyle='#fff'; ctx.lineWidth=Math.max(2,tam*.1); ctx.lineCap='square'; ctx.beginPath();
  if(j.direcao===0){ctx.moveTo(cx-len/2,y+m);ctx.lineTo(cx+len/2,y+m);}
  if(j.direcao===1){ctx.moveTo(x+tam-m,cy-len/2);ctx.lineTo(x+tam-m,cy+len/2);}
  if(j.direcao===2){ctx.moveTo(cx-len/2,y+tam-m);ctx.lineTo(cx+len/2,y+tam-m);}
  if(j.direcao===3){ctx.moveTo(x+m,cy-len/2);ctx.lineTo(x+m,cy+len/2);} ctx.stroke();
}
function desenharTiro(t,g){
  const {tam,ox,oy}=g, x=ox+(t.coluna+.5)*tam, y=oy+(t.linha+.5)*tam;
  ctx.fillStyle=t.cor; ctx.beginPath(); ctx.arc(x,y,tam*.17,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='#fff'; ctx.lineWidth=1; ctx.stroke();
}
function desenharMapa(){
  const r=canvas.getBoundingClientRect(); if(!r.width||!r.height||mapa.length!==LINHAS*COLUNAS)return;
  const g=obterGeometria(),{tam,ox,oy}=g; ctx.clearRect(0,0,r.width,r.height); ctx.fillStyle='#829875';ctx.fillRect(0,0,r.width,r.height);
  for(let l=0;l<LINHAS;l++)for(let c=0;c<COLUNAS;c++){
    const tipo=obterCelula(l,c),x=ox+c*tam,y=oy+l*tam;
    ctx.fillStyle=tipo===OBSTACULO?'#59645b':tipo===PONTE?'#c49a5a':tipo===RIO?'#247ca5':'#829875';
    ctx.fillRect(x,y,tam,tam);ctx.strokeStyle='#263329';ctx.lineWidth=Math.max(1,Math.min(2,tam*.07));ctx.strokeRect(x,y,tam,tam);
    if(tipo===RIO){ctx.strokeStyle='#55b6d8';ctx.lineWidth=Math.max(1,tam*.035);ctx.beginPath();if(orientacaoRio==='horizontal'){ctx.moveTo(x+tam*.15,y+tam*.5);ctx.lineTo(x+tam*.85,y+tam*.5);}else{ctx.moveTo(x+tam*.5,y+tam*.15);ctx.lineTo(x+tam*.5,y+tam*.85);}ctx.stroke();}
    if(tipo===PONTE){ctx.strokeStyle='#805b32';ctx.lineWidth=Math.max(1,tam*.07);ctx.beginPath();if(orientacaoRio==='horizontal'){ctx.moveTo(x+tam*.18,y+tam*.25);ctx.lineTo(x+tam*.82,y+tam*.25);ctx.moveTo(x+tam*.18,y+tam*.75);ctx.lineTo(x+tam*.82,y+tam*.75);}else{ctx.moveTo(x+tam*.25,y+tam*.18);ctx.lineTo(x+tam*.25,y+tam*.82);ctx.moveTo(x+tam*.75,y+tam*.18);ctx.lineTo(x+tam*.75,y+tam*.82);}ctx.stroke();}
  }
  ctx.strokeStyle='#101810';ctx.lineWidth=2;ctx.strokeRect(ox+1,oy+1,COLUNAS*tam-2,LINHAS*tam-2);
  for(const n of [1,2]){desenharTanque(jogadores[n],g);jogadores[n].tiros.forEach(t=>desenharTiro(t,g));}
}

function atualizarHUD(){
  $('lives1').textContent='♥ '.repeat(jogadores[1].vidas).trim()||'—';
  $('lives2').textContent='♥ '.repeat(jogadores[2].vidas).trim()||'—';
  $('score1').textContent=pontuacao[1]; $('score2').textContent=pontuacao[2]; $('roundLabel').textContent=`RODADA ${Math.min(rodada,3)}`;
}
function resetarTanques(){
  for(const n of [1,2]){const j=jogadores[n];j.coluna=j.inicio.coluna;j.linha=j.inicio.linha;j.direcao=n===1?2:3;j.movimento=null;j.vidas=VIDAS_INICIAIS;j.tiros=[];}
  atualizarHUD();desenharMapa();
}
function iniciarPartida(){
  pontuacao={1:0,2:0};rodada=1;partidaEncerrada=false;gerarMapa();resetarTanques();jogoAtivo=true;$('status').textContent='Batalha em andamento';$('overlay').classList.add('hidden');
}
function mostrarOverlay(titulo,texto,botao='CONTINUAR'){$('overlayTitle').textContent=titulo;$('overlayText').textContent=texto;$('overlayButton').textContent=botao;$('overlay').classList.remove('hidden');}
function perderVida(numero,motivo){
  const j=jogadores[numero];if(!jogoAtivo||j.vidas<=0)return;
  j.vidas--;j.tiros=[];j.movimento=null;
  $('status').textContent=`Jogador ${numero} ${motivo} — perdeu uma vida`;
  if(j.vidas<=0){encerrarRodada(numero===1?2:1);return;}
  // Reaparece no ponto inicial da sua metade do mapa.
  j.coluna=j.inicio.coluna;j.linha=j.inicio.linha;j.direcao=numero===1?2:3;
  if(jogadores[numero===1?2:1].coluna===j.coluna&&jogadores[numero===1?2:1].linha===j.linha){j.coluna+=numero===1?1:-1;}
  atualizarHUD();desenharMapa();
}
function encerrarRodada(vencedor){
  jogoAtivo=false;ultimoVencedorRodada=vencedor;pontuacao[vencedor]++;atualizarHUD();
  if(pontuacao[vencedor]>=2){partidaEncerrada=true;mostrarOverlay(`JOGADOR ${vencedor} VENCEU!`,`Placar final: ${pontuacao[1]} × ${pontuacao[2]}. Vitória na melhor de 3!`,'NOVA PARTIDA');$('status').textContent=`Jogador ${vencedor} venceu a partida!`;}
  else{rodada++;mostrarOverlay(`JOGADOR ${vencedor} VENCEU A RODADA`,`Placar: ${pontuacao[1]} × ${pontuacao[2]}. A próxima rodada começa no mesmo mapa.`,'PRÓXIMA RODADA');$('status').textContent=`Jogador ${vencedor} venceu a rodada`;}
}
function proximaRodada(){resetarTanques();jogoAtivo=true;$('overlay').classList.add('hidden');$('status').textContent=`Rodada ${rodada} — mesmo mapa`;}

function moverJogador(numero,direcao){
  if(!jogoAtivo)return;const j=jogadores[numero];if(direcao===undefined)direcao=j.movimento;if(direcao===null||direcao===undefined)return;
  j.direcao=direcao;const [dx,dy]=DIRECOES[direcao],nc=j.coluna+dx,nl=j.linha+dy,terreno=obterCelula(nl,nc);
  if(terreno===OBSTACULO)return;
  const outro=jogadores[numero===1?2:1];if(outro.coluna===nc&&outro.linha===nl)return;
  if(terreno===RIO){perderVida(numero,'caiu no rio');return;}
  j.coluna=nc;j.linha=nl;desenharMapa();
}
function atirar(numero){
  if(!jogoAtivo)return;const j=jogadores[numero];if(j.tiros.length>=MAX_TIROS)return;
  const [dx,dy]=DIRECOES[j.direcao],c=j.coluna+dx,l=j.linha+dy;
  if(obterCelula(l,c)===OBSTACULO||obterCelula(l,c)===RIO)return;
  j.tiros.push({coluna:c,linha:l,direcao:j.direcao,passos:1,cor:j.cor});desenharMapa();
}
function atualizarTiros(numero){
  if(!jogoAtivo)return;const j=jogadores[numero],outro=jogadores[numero===1?2:1];
  for(let i=j.tiros.length-1;i>=0;i--){const t=j.tiros[i],[dx,dy]=DIRECOES[t.direcao],nc=t.coluna+dx,nl=t.linha+dy,terreno=obterCelula(nl,nc);
    if(terreno===OBSTACULO||terreno===RIO){j.tiros.splice(i,1);continue;}
    if(outro.coluna===nc&&outro.linha===nl){j.tiros.splice(i,1);perderVida(numero===1?2:1,`foi atingido pelo Jogador ${numero}`);if(!jogoAtivo)return;continue;}
    t.coluna=nc;t.linha=nl;t.passos++;if(t.passos>14)j.tiros.splice(i,1);
  }
  desenharMapa();
}

function configurarDpad(){document.querySelectorAll('.dpad button').forEach(b=>{
  const n=Number(b.dataset.player),d=Number(b.dataset.direction);
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);jogadores[n].movimento=d;moverJogador(n,d);});
  const soltar=e=>{e.preventDefault();if(jogadores[n].movimento===d)jogadores[n].movimento=null;};
  b.addEventListener('pointerup',soltar);b.addEventListener('pointercancel',soltar);b.addEventListener('lostpointercapture',()=>{if(jogadores[n].movimento===d)jogadores[n].movimento=null;});
});}
function configurarTiro(){document.querySelectorAll('.fire').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();atirar(Number(b.dataset.player));}));}
function configurarTeclado(){
  const mapaTeclas={w:[1,0],d:[1,1],s:[1,2],a:[1,3],ArrowUp:[2,0],ArrowRight:[2,1],ArrowDown:[2,2],ArrowLeft:[2,3]};
  window.addEventListener('keydown',e=>{
    const tecla=e.key;
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter'].includes(tecla))e.preventDefault();
    if(teclas.has(tecla))return;teclas.add(tecla);
    if(mapaTeclas[tecla]){const [n,d]=mapaTeclas[tecla];jogadores[n].movimento=d;moverJogador(n,d);}
    if(tecla===' '){atirar(1);}if(tecla==='Enter'){atirar(2);}
  });
  window.addEventListener('keyup',e=>{teclas.delete(e.key);if(mapaTeclas[e.key]){const [n,d]=mapaTeclas[e.key];if(jogadores[n].movimento===d)jogadores[n].movimento=null;}});
  window.addEventListener('blur',()=>{teclas.clear();for(const n of [1,2])jogadores[n].movimento=null;});
}
function redimensionarCanvas(){const dpr=window.devicePixelRatio||1,r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}ctx.setTransform(dpr,0,0,dpr,0,0);desenharMapa();}

$('overlayButton').addEventListener('click',()=>{if(partidaEncerrada||!mapa.length)iniciarPartida();else proximaRodada();});
$('newMap').addEventListener('click',()=>{iniciarPartida();});
setInterval(()=>{if(!jogoAtivo)return;for(const n of [1,2]){moverJogador(n);atualizarTiros(n);}},150);
window.addEventListener('resize',redimensionarCanvas);
if('ResizeObserver'in window)new ResizeObserver(redimensionarCanvas).observe(canvas);
configurarDpad();configurarTiro();configurarTeclado();
gerarMapa();resetarTanques();jogoAtivo=false;mostrarOverlay('TANK GAME','Dois jogadores, cinco vidas cada. Vença duas rodadas para ganhar a melhor de três.','INICIAR PARTIDA');redimensionarCanvas();
