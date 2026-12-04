import { api } from './api.js';

const REFRESH_MS = 15_000;
const PAGE_SIZE = 25;
const TYPE_ONE = { cooperativa: 'Cooperativa láctea', emprendimiento: 'Emprendimiento' };

const $ = (id) => document.getElementById(id);
const nf = new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tf = new Intl.DateTimeFormat('es', { dateStyle: 'short', timeStyle: 'medium' });

let offset = 0;
let timer = null;
let filterFilled = false;

function el(tag, { className, text } = {}, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  node.append(...children);
  return node;
}

function view(name) {
  $('loading').hidden = name !== 'loading';
  $('login').hidden = name !== 'login';
  $('panel').hidden = name !== 'panel';
  $('actions').hidden = name !== 'panel';
}

function stop() {
  clearInterval(timer);
  timer = null;
}

async function guarded(fn) {
  try {
    await fn();
  } catch (error) {
    if (error.status === 401) {
      stop();
      view('login');
      $('loginErr').textContent = 'Tu sesión terminó. Vuelve a entrar.';
    } else {
      $('updated').textContent = 'No se pudo actualizar. Se reintentará en unos segundos.';
    }
  }
}

function renderFigures(data) {
  const figs = [
    [data.totalVotes, 'votos'],
    [data.voters, 'votantes'],
    [`${data.participantsWithVotes} / ${data.ranking.length}`, 'participantes con votos'],
    [data.totalVotes ? nf.format(data.globalAvg) : '–', 'promedio global'],
  ];
  $('figs').replaceChildren(
    ...figs.map(([n, l]) => el('div', {}, el('span', { className: 'fig-n', text: String(n) }), el('span', { className: 'fig-l', text: l }))),
  );
}

function renderRanking(data) {
  $('rankNote').textContent =
    `El puntaje es un promedio bayesiano: acerca al promedio global (${nf.format(data.globalAvg)}) ` +
    `a quien tiene pocos votos, con un peso de ${data.m} votos. Ordena por puntaje.`;
  const rows = data.ranking.map((r) => {
    const name = el('td', { className: 'name', text: r.name }, el('small', { text: TYPE_ONE[r.type] }));
    const bar = el('span', { className: 'bar' });
    for (const count of r.dist) {
      const seg = el('i');
      seg.style.width = r.votes ? `${(count / r.votes) * 100}%` : '0%';
      bar.append(seg);
    }
    const dist = el('td', { className: 'dist' }, bar);
    dist.title = r.dist.map((c, i) => `${i + 1}: ${c}`).join(' · ');
    return el(
      'tr',
      {},
      el('td', { className: 'pos', text: r.position ?? '–' }),
      name,
      el('td', { className: 'num', text: String(r.votes) }),
      el('td', { className: 'num', text: r.avg === null ? '–' : nf.format(r.avg) }),
      el('td', { className: 'num v', text: r.bayes === null ? '–' : nf.format(r.bayes) }),
      dist,
    );
  });
  $('ranking').replaceChildren(...rows);

  if (!filterFilled) {
    const sel = $('filter');
    for (const r of [...data.ranking].sort((a, b) => a.name.localeCompare(b.name, 'es'))) {
      const o = el('option', { text: r.name });
      o.value = r.id;
      sel.append(o);
    }
    filterFilled = true;
  }
}

async function loadVotes() {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
  if ($('filter').value) params.set('participant', $('filter').value);
  const data = await api(`/api/admin/votes?${params}`);
  if (!data.items.length && offset > 0) {
    offset = Math.max(0, offset - PAGE_SIZE);
    return loadVotes();
  }
  const rows = data.items.map((v) =>
    el(
      'tr',
      {},
      el('td', { text: tf.format(new Date(v.createdAt)) }),
      el('td', { text: v.participantName }),
      el('td', { className: 'num' }, el('span', { className: 'chip', text: String(v.score) })),
      el('td', {}, el('code', { className: 'voter', text: v.voter })),
    ),
  );
  if (!rows.length) {
    const td = el('td', { className: 'note', text: 'Todavía no hay votos.' });
    td.colSpan = 4;
    rows.push(el('tr', {}, td));
  }
  $('votes').replaceChildren(...rows);
  const from = data.total ? offset + 1 : 0;
  const to = Math.min(offset + PAGE_SIZE, data.total);
  $('pageInfo').textContent = `${from}–${to} de ${data.total}`;
  $('prev').disabled = offset === 0;
  $('next').disabled = offset + PAGE_SIZE >= data.total;
}

async function refresh() {
  const data = await api('/api/admin/ranking');
  renderFigures(data);
  renderRanking(data);
  await loadVotes();
  $('updated').textContent = `Actualizado a las ${new Date().toLocaleTimeString('es')}. Se actualiza cada 15 segundos.`;
}

async function openPanel() {
  view('panel');
  await guarded(refresh);
  stop();
  timer = setInterval(() => guarded(refresh), REFRESH_MS);
}

async function start() {
  try {
    await api('/api/admin/me');
    await openPanel();
  } catch (error) {
    view('login');
    if (error.status !== 401) $('loginErr').textContent = 'No se pudo conectar con el servidor.';
    $('password').focus();
  }
}

$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = $('password').value;
  if (!password) {
    $('loginErr').textContent = 'Escribe la contraseña.';
    return;
  }
  $('loginBtn').disabled = true;
  try {
    await api('/api/admin/login', { method: 'POST', body: { password } });
    $('password').value = '';
    $('loginErr').textContent = '';
    await openPanel();
  } catch (error) {
    $('loginErr').textContent =
      error.status === 401
        ? 'Contraseña incorrecta.'
        : error.status === 429
          ? 'Demasiados intentos. Espera 15 minutos.'
          : 'No se pudo conectar con el servidor.';
  } finally {
    $('loginBtn').disabled = false;
  }
});

$('logout').addEventListener('click', async () => {
  stop();
  try {
    await api('/api/admin/logout', { method: 'POST' });
  } finally {
    view('login');
    $('password').focus();
  }
});

$('filter').addEventListener('change', () => {
  offset = 0;
  guarded(loadVotes);
});
$('prev').addEventListener('click', () => {
  offset = Math.max(0, offset - PAGE_SIZE);
  guarded(loadVotes);
});
$('next').addEventListener('click', () => {
  offset += PAGE_SIZE;
  guarded(loadVotes);
});

start();
