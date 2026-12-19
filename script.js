/* =====================================================================
   FitFuel - script.js
   O que este arquivo faz, em ordem:
   1) Guarda as preferências (tema e cor) no localStorage do navegador
   2) Aplica tema claro/escuro e a cor de destaque
   3) Navegação entre as telas (pelo # da URL)
   4) Interruptores (liga/desliga)
   5) Cardio: ao ar livre x esteira
   6) Tela Aparência: escolher modo e cor
   ===================================================================== */

/* 1) PREFERÊNCIAS ------------------------------------------------------
   localStorage guarda texto no navegador e sobrevive ao recarregar.
   O try/catch evita erro caso o navegador bloqueie o armazenamento. */
function lerPref(chave, padrao) {
  try { return localStorage.getItem(chave) || padrao; } catch (e) { return padrao; }
}
function gravarPref(chave, valor) {
  try { localStorage.setItem(chave, valor); } catch (e) {}
}

/* 2) TEMA E COR --------------------------------------------------------
   Em vez de mudar cores uma a uma, só trocamos atributos no <html>.
   O CSS (style.css) reage a data-theme e data-accent. */
const CORES = { lima: 'Lima', azul: 'Azul', roxo: 'Roxo', rosa: 'Rosa', turquesa: 'Turquesa', ambar: 'Âmbar' };

function aplicarTema(tema) {                 // tema: 'dark' ou 'light'
  document.documentElement.dataset.theme = tema;
  gravarPref('fitfuel-theme', tema);
  document.querySelectorAll('[data-theme-set]').forEach(function (b) {
    b.classList.toggle('on', b.dataset.themeSet === tema);
  });
}
function aplicarCor(cor) {                   // cor: uma chave de CORES
  if (!CORES[cor]) cor = 'lima';
  document.documentElement.dataset.accent = cor;
  gravarPref('fitfuel-accent', cor);
  document.querySelectorAll('[data-pick]').forEach(function (b) {
    b.classList.toggle('on', b.dataset.pick === cor);
  });
  document.querySelectorAll('[data-accent-name]').forEach(function (el) {
    el.textContent = CORES[cor];
  });
}

/* 3) NAVEGAÇÃO ---------------------------------------------------------
   Os links do app são do tipo <a href="#Home">. Ao clicar, o # da URL
   muda e o evento "hashchange" dispara: mostramos a tela com o id
   "screen-Home" e escondemos as outras. */
let telaAtual = '';
function mostrarTela() {
  const nome = location.hash.replace('#', '') || 'Main';
  const alvo = document.getElementById('screen-' + nome) || document.getElementById('screen-Main');
  /* Ao SAIR da tela de notificações, o que era novo vira lido. */
  if (telaAtual === 'Notificacoes' && nome !== 'Notificacoes') marcarLidas();
  telaAtual = nome;
  /* O sino só aparece nas telas que têm barra de abas (<nav>). */
  document.querySelector('.phone').dataset.tabs = alvo.querySelector('nav') ? '1' : '0';
  atualizarSino();
  document.querySelectorAll('.screen').forEach(function (s) {
    s.classList.toggle('active', s === alvo);
  });
  alvo.scrollTop = 0;
  document.title = 'FitFuel - ' + alvo.dataset.title;
}
window.addEventListener('hashchange', mostrarTela);

/* 4) INTERRUPTORES -----------------------------------------------------
   Um único "ouvinte" no documento cuida de todos os .switch
   (técnica chamada delegação de eventos). */
document.addEventListener('click', function (e) {
  const sw = e.target.closest('.switch');
  if (sw) {
    sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
    return;
  }

  /* 5) CARDIO: ao ar livre x esteira. data-env="out" ou "tread" */
  const env = e.target.closest('[data-env]');
  if (env) { escolherAmbiente(env.dataset.env); return; }

  if (e.target.closest('[data-notif-ler]')) { marcarLidas(); return; }

  const add = e.target.closest('[data-add]');
  if (add) { alternarItem(add); return; }

  const esporte = e.target.closest('[data-sport]');
  if (esporte) { escolherEsporte(esporte.dataset.sport); return; }

  /* 6) APARÊNCIA */
  const modo = e.target.closest('[data-theme-set]');
  if (modo) { aplicarTema(modo.dataset.themeSet); return; }
  const cor = e.target.closest('[data-pick]');
  if (cor) { aplicarCor(cor.dataset.pick); return; }
  if (e.target.closest('[data-accent-reset]')) { aplicarCor('lima'); }
});

function escolherAmbiente(valor) {
  document.querySelectorAll('[data-env]').forEach(function (b) {
    b.classList.toggle('on', b.dataset.env === valor);
  });
  document.querySelectorAll('[data-env-show]').forEach(function (el) {
    el.classList.toggle('show', el.dataset.envShow === valor);
  });
}

/* CARDIO: Corrida, Bike ou Caminhada. Cada esporte tem seus números de
   exemplo; ao escolher, trocamos o texto dos campos marcados com data-stat. */
const ESPORTES = {
  run:  { dist: '4,82', ritmo: '5\u203251\u2033', ritmoUn: ' /km',  ritmoLabel: 'RITMO',      kcal: '312' },
  bike: { dist: '12,4', ritmo: '24,1',             ritmoUn: ' km/h', ritmoLabel: 'VELOCIDADE', kcal: '385' },
  walk: { dist: '3,20', ritmo: '8\u203240\u2033', ritmoUn: ' /km',  ritmoLabel: 'RITMO',      kcal: '168' }
};
function escolherEsporte(chave) {
  document.querySelectorAll('[data-sport]').forEach(function (b) {
    b.classList.toggle('on', b.dataset.sport === chave);
  });
  const dados = ESPORTES[chave];
  Object.keys(dados).forEach(function (campo) {
    document.querySelectorAll('[data-stat="' + campo + '"]').forEach(function (el) {
      el.textContent = dados[campo];
    });
  });
}

/* ADICIONAR AO ALMOÇO: o botão (+) dos recentes.
   Guardamos os itens escolhidos numa lista (array). Tocar no (+) coloca o
   item na lista; tocar de novo tira. A barra de baixo mostra a soma. */
let almoco = [];
function atualizarAlmoco() {
  document.querySelectorAll('[data-add]').forEach(function (b) {
    const dentro = almoco.some(function (i) { return i.nome === b.dataset.name; });
    b.classList.toggle('added', dentro);
    b.setAttribute('aria-pressed', dentro ? 'true' : 'false');
    b.innerHTML = dentro
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  });
  const total = almoco.reduce(function (soma, i) { return soma + i.kcal; }, 0);
  document.querySelector('[data-almoco-n]').textContent = almoco.length;
  document.querySelector('[data-almoco-kcal]').textContent = total;
  document.querySelector('[data-almoco-bar]').hidden = almoco.length === 0;
}
function alternarItem(botao) {
  const nome = botao.dataset.name;
  const existe = almoco.some(function (i) { return i.nome === nome; });
  almoco = existe
    ? almoco.filter(function (i) { return i.nome !== nome; })
    : almoco.concat({ nome: nome, kcal: Number(botao.dataset.kcal) });
  atualizarAlmoco();
}

/* NOTIFICAÇÕES -----------------------------------------------------------
   Cada aviso novo tem a classe "novo". O número no sino é quantos avisos
   ainda têm essa classe. "Lidas" fica guardado no localStorage. */
function atualizarSino() {
  const n = document.querySelectorAll('.notif.novo').length;
  const badge = document.querySelector('[data-bell-badge]');
  badge.textContent = n;
  badge.hidden = n === 0;
}
function marcarLidas() {
  document.querySelectorAll('.notif.novo').forEach(function (el) { el.classList.remove('novo'); });
  gravarPref('fitfuel-notifs-lidas', '1');
  atualizarSino();
}

/* PERFIL: nome e e-mail ---------------------------------------------------
   Cada vez que você digita (evento "input"), gravamos o valor no
   localStorage. Ao abrir o app, lemos de volta e preenchemos os campos.
   O avatar mostra a primeira letra do nome. */
let timerSalvo;
function atualizarAvatar() {
  const nome = document.querySelector('[data-perfil="nome"]').value.trim();
  document.querySelector('[data-avatar]').textContent = nome ? nome[0].toUpperCase() : '?';
}
document.addEventListener('input', function (e) {
  const campo = e.target.closest('[data-perfil]');
  if (!campo) return;
  gravarPref('fitfuel-perfil-' + campo.dataset.perfil, campo.value);
  atualizarAvatar();
  const aviso = document.querySelector('[data-perfil-salvo]');
  aviso.hidden = false;
  clearTimeout(timerSalvo);
  timerSalvo = setTimeout(function () { aviso.hidden = true; }, 1500);
});
function carregarPerfil() {
  document.querySelectorAll('[data-perfil]').forEach(function (c) {
    c.value = lerPref('fitfuel-perfil-' + c.dataset.perfil, c.value);
  });
  atualizarAvatar();
}

/* INÍCIO ----------------------------------------------------------------
   Roda uma vez, quando a página abre. */
if (lerPref('fitfuel-notifs-lidas', '') === '1') {
  document.querySelectorAll('.notif.novo').forEach(function (el) { el.classList.remove('novo'); });
}
aplicarTema(lerPref('fitfuel-theme', 'dark'));
aplicarCor(lerPref('fitfuel-accent', 'lima'));
escolherAmbiente('out');
escolherEsporte('run');
atualizarAlmoco();
carregarPerfil();
mostrarTela();

/* PWA: SERVICE WORKER ----------------------------------------------------
   Liga o service-worker.js, que guarda o app para abrir sem internet.
   Só funciona em localhost ou https; com dois cliques (file:) é ignorado.
   Esperamos o "load" para não atrasar a primeira abertura. */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('service-worker.js').catch(function (erro) {
      console.warn('FitFuel: não foi possível ativar o modo offline.', erro);
    });
  });
}
