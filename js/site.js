// Comportamento do site da TQ7: menu no celular, efeitos de rolagem e fotos em tela cheia.
// Sem JavaScript, tudo continua funcionando: o menu fica visível, as seções aparecem
// paradas e cada foto abre como imagem normal no navegador.

// Avisa o <head> de que o script carregou. Se em 3 segundos isso não acontecer, o
// <head> volta a página para o modo sem animação, para nada ficar escondido.
document.documentElement.dataset.pronto = '1';

const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Menu do celular ---------- */
const botaoMenu = document.querySelector('.menu-abrir');
const menu = document.getElementById('menu');
if (botaoMenu && menu) {
  const fecharMenu = () => {
    menu.classList.remove('aberto');
    botaoMenu.setAttribute('aria-expanded', 'false');
  };
  botaoMenu.addEventListener('click', () => {
    const aberto = menu.classList.toggle('aberto');
    botaoMenu.setAttribute('aria-expanded', String(aberto));
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) fecharMenu(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('aberto')) { fecharMenu(); botaoMenu.focus(); }
  });
  // Tocar fora do menu fecha
  document.addEventListener('click', (e) => {
    if (menu.classList.contains('aberto') && !menu.contains(e.target) && !botaoMenu.contains(e.target)) fecharMenu();
  });
  // Voltando para tela larga, o menu do celular não fica aberto por baixo
  window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) fecharMenu(); });
}

/* ---------- Barra de progresso e botão de voltar ao topo ---------- */
const topo = document.querySelector('.topo');
const progresso = document.createElement('div');
progresso.className = 'progresso';
progresso.setAttribute('aria-hidden', 'true');
document.body.prepend(progresso);

const voltar = document.createElement('button');
voltar.className = 'voltar-topo';
voltar.type = 'button';
voltar.setAttribute('aria-label', 'Voltar ao topo da página');
voltar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>';
voltar.addEventListener('click', () => window.scrollTo({ top: 0, behavior: semMovimento ? 'auto' : 'smooth' }));
document.body.append(voltar);

/* ---------- Seções que aparecem ao rolar ---------- */
let observador = null;

function revelar(el) {
  observador?.unobserve(el);
  el.classList.add('visivel');
  // Terminada a entrada, o elemento volta ao normal (o realce ao passar o mouse
  // não fica preso ao atraso da animação).
  const soltar = (e) => {
    if (e.target !== el) return;
    el.classList.remove('revelar', 'visivel', 'zoom', 'esquerda', 'direita');
    el.style.removeProperty('--atraso');
    el.removeEventListener('transitionend', soltar);
  };
  el.addEventListener('transitionend', soltar);
}

if (semMovimento || !('IntersectionObserver' in window)) {
  document.querySelectorAll('.revelar').forEach((el) => el.classList.add('visivel'));
} else {
  observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => { if (entrada.isIntersecting) revelar(entrada.target); });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  document.querySelectorAll('.revelar').forEach((el) => observador.observe(el));
}

// Numa rolagem muito rápida ou num link que pula para o meio da página, um elemento
// pode passar direto de "abaixo da tela" para "acima da tela" sem o observador ver.
// Esses são revelados aqui, para nada ficar invisível para trás.
function revelarPassados() {
  document.querySelectorAll('.revelar:not(.visivel)').forEach((el) => {
    if (el.getBoundingClientRect().bottom < 0) revelar(el);
  });
}

/* ---------- Título da página inicial: entra palavra por palavra ---------- */
document.querySelectorAll('.titulo-animado').forEach((titulo) => {
  let i = 0;
  const separar = (no) => {
    [...no.childNodes].forEach((filho) => {
      if (filho.nodeType === Node.ELEMENT_NODE) { separar(filho); return; }
      if (filho.nodeType !== Node.TEXT_NODE) return;
      const pedacos = document.createDocumentFragment();
      filho.textContent.split(/(\s+)/).forEach((parte) => {
        if (!parte) return;
        if (/^\s+$/.test(parte)) { pedacos.append(parte); return; }
        const palavra = document.createElement('span');
        palavra.className = 'palavra';
        palavra.style.setProperty('--i', i++);
        palavra.textContent = parte;
        pedacos.append(palavra);
      });
      filho.replaceWith(pedacos);
    });
  };
  separar(titulo);
  titulo.classList.add('pronto');
});

/* Foto da abertura desce mais devagar que a página (efeito de profundidade) */
const fotoAbertura = document.querySelector('.abertura-inicio .abertura-foto');

/* ---------- Cabeçalho, barra de progresso e botão de voltar ao topo ---------- */
let agendado = false;
function aoRolar() {
  const y = window.scrollY;
  const total = document.documentElement.scrollHeight - window.innerHeight;
  progresso.style.transform = `scaleX(${total > 0 ? Math.min(y / total, 1) : 0})`;
  topo?.classList.toggle('rolado', y > 20);
  voltar.classList.toggle('visivel', y > 700);
  if (observador) revelarPassados();
  if (fotoAbertura && !semMovimento && y < window.innerHeight * 1.2) fotoAbertura.style.translate = `0 ${Math.round(y * 0.3)}px`;
  agendado = false;
}
window.addEventListener('scroll', () => {
  if (!agendado) { agendado = true; requestAnimationFrame(aoRolar); }
}, { passive: true });
aoRolar();

/* ---------- Fotos em tela cheia ---------- */
const fotos = [...document.querySelectorAll('a.ampliar')];
if (fotos.length && typeof HTMLDialogElement === 'function') {
  const icone = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const visor = document.createElement('dialog');
  visor.className = 'visor';
  visor.setAttribute('aria-label', 'Foto ampliada');
  visor.innerHTML = `
    <div class="visor-topo">
      <span class="visor-contador" aria-live="polite"></span>
      <button type="button" class="visor-fechar" aria-label="Fechar foto">${icone('M6 6l12 12M18 6 6 18')}</button>
    </div>
    <div class="visor-palco">
      <button type="button" class="visor-anterior" aria-label="Foto anterior">${icone('m15 6-6 6 6 6')}</button>
      <img alt="">
      <button type="button" class="visor-proxima" aria-label="Próxima foto">${icone('m9 6 6 6-6 6')}</button>
    </div>
    <p class="visor-legenda"></p>`;
  document.body.append(visor);

  const imagem = visor.querySelector('img');
  const legenda = visor.querySelector('.visor-legenda');
  const contador = visor.querySelector('.visor-contador');
  const anterior = visor.querySelector('.visor-anterior');
  const proxima = visor.querySelector('.visor-proxima');
  let grupo = [];
  let atual = 0;
  let origem = null;

  // Já baixa a foto anterior e a próxima, para a troca ser imediata
  const preCarregadas = new Set();
  function preCarregar(link) {
    if (!link || preCarregadas.has(link.href)) return;
    preCarregadas.add(link.href);
    const img = new Image();
    img.decoding = 'async';
    img.src = link.href;
  }

  imagem.addEventListener('load', () => imagem.classList.remove('carregando'));

  function mostrar(indice) {
    atual = (indice + grupo.length) % grupo.length;
    const link = grupo[atual];
    const miniatura = link.querySelector('img');
    if (imagem.getAttribute('src') !== link.getAttribute('href')) {
      imagem.classList.add('carregando');
      imagem.src = link.href;
      if (imagem.complete) imagem.classList.remove('carregando');
    }
    imagem.alt = miniatura ? miniatura.alt : '';
    legenda.textContent = link.dataset.legenda || (miniatura ? miniatura.alt : '');
    contador.textContent = grupo.length > 1 ? `${atual + 1} de ${grupo.length}` : '';
    imagem.style.animation = 'none';
    void imagem.offsetWidth; // reinicia a animação a cada troca
    imagem.style.animation = '';
    if (grupo.length > 1) {
      preCarregar(grupo[(atual + 1) % grupo.length]);
      preCarregar(grupo[(atual - 1 + grupo.length) % grupo.length]);
    }
  }

  function abrir(link) {
    const nome = link.dataset.galeria;
    grupo = nome ? fotos.filter((f) => f.dataset.galeria === nome) : [link];
    const variasFotos = grupo.length > 1;
    anterior.hidden = !variasFotos;
    proxima.hidden = !variasFotos;
    origem = link;
    mostrar(grupo.indexOf(link));
    visor.showModal();
    document.documentElement.style.overflow = 'hidden';
  }

  fotos.forEach((link) => link.addEventListener('click', (e) => { e.preventDefault(); abrir(link); }));
  anterior.addEventListener('click', () => mostrar(atual - 1));
  proxima.addEventListener('click', () => mostrar(atual + 1));
  visor.querySelector('.visor-fechar').addEventListener('click', () => visor.close());
  visor.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    origem?.focus();
  });
  // Clicar fora da foto fecha
  visor.addEventListener('click', (e) => {
    if (e.target === visor || e.target.classList.contains('visor-palco')) visor.close();
  });
  visor.addEventListener('keydown', (e) => {
    if (grupo.length < 2) return;
    if (e.key === 'ArrowLeft') mostrar(atual - 1);
    if (e.key === 'ArrowRight') mostrar(atual + 1);
  });
  // Arrastar o dedo para os lados troca de foto no celular
  let inicioX = null;
  visor.addEventListener('touchstart', (e) => { inicioX = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener('touchend', (e) => {
    if (inicioX === null || grupo.length < 2) return;
    const dx = e.changedTouches[0].clientX - inicioX;
    if (Math.abs(dx) > 50) mostrar(atual + (dx < 0 ? 1 : -1));
    inicioX = null;
  });
}

/* ---------- Linhas que se preenchem conforme a rolagem (processo) ---------- */
const trilhos = [...document.querySelectorAll('[data-progresso]')];
if (trilhos.length) {
  const atualizarTrilhos = () => {
    const meio = window.innerHeight * 0.6;
    trilhos.forEach((el) => {
      const r = el.getBoundingClientRect();
      const p = Math.min(Math.max((meio - r.top) / r.height, 0), 1);
      el.style.setProperty('--progresso', semMovimento ? 1 : p.toFixed(3));
    });
  };
  let pedido = false;
  window.addEventListener('scroll', () => {
    if (!pedido) { pedido = true; requestAnimationFrame(() => { atualizarTrilhos(); pedido = false; }); }
  }, { passive: true });
  window.addEventListener('resize', atualizarTrilhos);
  atualizarTrilhos();
}

/* ---------- Números que contam até o valor quando aparecem ---------- */
const contadores = [...document.querySelectorAll('[data-contar]')];
if (contadores.length) {
  const contar = (el) => {
    const fim = Number(el.dataset.contar);
    const inicio = Number(el.dataset.desde || 0);
    if (semMovimento) { el.textContent = fim; return; }
    const duracao = 1400;
    const t0 = performance.now();
    const passo = (t) => {
      const k = Math.min((t - t0) / duracao, 1);
      const suave = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(inicio + (fim - inicio) * suave);
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  };
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { contar(e.target); obs.unobserve(e.target); }
    }), { threshold: 0.6 });
    contadores.forEach((el) => obs.observe(el));
  } else {
    contadores.forEach((el) => { el.textContent = el.dataset.contar; });
  }
}

/* ---------- Trajetória em abas (clique, setas do teclado e arrastar no celular) ---------- */
document.querySelectorAll('.trajetoria').forEach((bloco) => {
  const abas = [...bloco.querySelectorAll('[role="tab"]')];
  const paineis = abas.map((a) => document.getElementById(a.getAttribute('aria-controls')));
  const barra = bloco.querySelector('.trajetoria-progresso');
  let atual = abas.findIndex((a) => a.getAttribute('aria-selected') === 'true');
  if (atual < 0) atual = 0;

  const ir = (i, focar) => {
    atual = (i + abas.length) % abas.length;
    abas.forEach((a, k) => {
      const ativo = k === atual;
      a.setAttribute('aria-selected', String(ativo));
      a.tabIndex = ativo ? 0 : -1;
      paineis[k].hidden = !ativo;
    });
    if (barra) barra.style.setProperty('--passo', abas.length > 1 ? atual / (abas.length - 1) : 1);
    if (focar) abas[atual].focus();
  };

  abas.forEach((a, k) => {
    a.addEventListener('click', () => ir(k));
    a.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); ir(atual + 1, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); ir(atual - 1, true); }
      if (e.key === 'Home') { e.preventDefault(); ir(0, true); }
      if (e.key === 'End') { e.preventDefault(); ir(abas.length - 1, true); }
    });
  });
  bloco.querySelector('.trajetoria-anterior')?.addEventListener('click', () => ir(atual - 1));
  bloco.querySelector('.trajetoria-proxima')?.addEventListener('click', () => ir(atual + 1));

  let x0 = null;
  const area = bloco.querySelector('.trajetoria-paineis');
  area?.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  area?.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) ir(atual + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  ir(atual);
});

/* ---------- Formulário de contato: monta a mensagem e abre no WhatsApp da TQ7 ----------
   Nada é guardado no site. Sem JavaScript, o formulário abre o WhatsApp só com o texto
   do campo "O que você precisa?" (que tem name="text"). */
document.querySelectorAll('.form-contato').forEach((form) => {
  const campo = (nome) => form.querySelector(`[data-campo="${nome}"]`)?.value.trim() || '';
  const montar = () => [
    'Olá, TQ7! Vim pelo site.',
    '',
    `Nome: ${campo('nome')}`,
    campo('telefone') ? `Telefone: ${campo('telefone')}` : null,
    campo('email') ? `E-mail: ${campo('email')}` : null,
    campo('interesse') ? `Assunto: ${campo('interesse')}` : null,
    campo('mensagem') ? '' : null,
    campo('mensagem') || null,
  ].filter((linha) => linha !== null).join('\n');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    window.open('https://wa.me/5534991274316?text=' + encodeURIComponent(montar()), '_blank', 'noopener');
  });

  form.querySelector('.enviar-email')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const assunto = 'Contato pelo site' + (campo('interesse') ? ` - ${campo('interesse')}` : '');
    window.location.href = `mailto:tq7reciclados@gmail.com?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(montar())}`;
  });
});

/* ---------- Perguntas frequentes: abre uma por vez, com animação de altura ---------- */
document.querySelectorAll('.perguntas').forEach((lista) => {
  const itens = [...lista.querySelectorAll('details.pergunta')];
  const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const animar = (item, abrir) => {
    const resposta = item.querySelector('.resposta');
    if (!resposta) { item.open = abrir; return; }
    const inicio = item.open ? resposta.getBoundingClientRect().height : 0;
    item._animacao?.cancel();
    if (semMovimento()) { item.open = abrir; return; }
    item.open = true;
    const fim = abrir ? resposta.scrollHeight : 0;
    const anim = resposta.animate(
      [{ height: `${inicio}px`, opacity: abrir ? 0.4 : 1 }, { height: `${fim}px`, opacity: abrir ? 1 : 0 }],
      { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' }
    );
    item._animacao = anim;
    const soltar = () => { if (item._animacao === anim) item._animacao = null; };
    anim.onfinish = () => { soltar(); if (!abrir) item.open = false; };
    anim.oncancel = soltar;
  };

  itens.forEach((item) => {
    item.querySelector('summary').addEventListener('click', (e) => {
      e.preventDefault();
      const abrir = !item.open || item._animacao?.effect?.getKeyframes()?.[1]?.height === '0px';
      if (abrir) itens.forEach((outro) => { if (outro !== item && outro.open) animar(outro, false); });
      animar(item, abrir);
    });
  });
});
