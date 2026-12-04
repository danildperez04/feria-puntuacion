import { api } from './api.js';

const LABELS = ['Malo', 'Regular', 'Bueno', 'Muy bueno', 'Excelente'];
const TYPE_GROUP = { cooperativa: 'Cooperativas lácteas', emprendimiento: 'Emprendimientos' };
const TYPE_ONE = { cooperativa: 'Cooperativa láctea', emprendimiento: 'Emprendimiento' };

const $ = (id) => document.getElementById(id);
const sel = $('part');
const frm = $('frm');
const err = $('err');
const go = $('go');

let participants = [];
const myVotes = new Map(); // participantId -> score

const byId = (id) => participants.find((p) => p.id === id);

function show(view) {
  $('loading').hidden = view !== 'loading';
  $('failed').hidden = view !== 'failed';
  frm.hidden = view !== 'form';
  $('ok').hidden = view !== 'ok';
}

function renderRates() {
  const box = $('rates');
  box.textContent = '';
  LABELS.forEach((label, i) => {
    const wrap = document.createElement('label');
    wrap.className = 'r';
    const input = document.createElement('input');
    Object.assign(input, { type: 'radio', name: 'score', id: `score-${i + 1}`, value: String(i + 1) });
    const span = document.createElement('span');
    const b = document.createElement('b');
    b.textContent = String(i + 1);
    const small = document.createElement('small');
    small.textContent = label;
    span.append(b, small);
    wrap.append(input, span);
    box.append(wrap);
  });
}

function renderSelect() {
  const keep = sel.value;
  sel.querySelectorAll('optgroup').forEach((g) => g.remove());
  for (const type of Object.keys(TYPE_GROUP)) {
    const list = participants.filter((p) => p.type === type);
    if (!list.length) continue;
    const group = document.createElement('optgroup');
    group.label = TYPE_GROUP[type];
    for (const p of list) {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = myVotes.has(p.id) ? `${p.name} (ya puntuado)` : p.name;
      o.disabled = myVotes.has(p.id);
      group.append(o);
    }
    sel.append(group);
  }
  sel.value = myVotes.has(keep) ? '' : keep;
}

function renderSum() {
  const ul = $('sum');
  ul.textContent = '';
  const ids = [...myVotes.keys()].filter(byId);
  if (!ids.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'Todavía no has puntuado a nadie.';
    ul.append(li);
  }
  for (const id of ids) {
    const p = byId(id);
    const score = myVotes.get(id);
    const li = document.createElement('li');
    const n = document.createElement('span');
    n.className = 'n';
    n.textContent = p.name;
    const small = document.createElement('small');
    small.textContent = TYPE_ONE[p.type];
    n.append(small);
    const bar = document.createElement('span');
    bar.className = 'bar';
    const fill = document.createElement('i');
    fill.style.width = `${(score / 5) * 100}%`;
    bar.append(fill);
    const v = document.createElement('span');
    v.className = 'v';
    v.textContent = `${score} / 5`;
    li.append(n, bar, v);
    ul.append(li);
  }
  const all = participants.length > 0 && ids.length === participants.length;
  go.disabled = all;
  if (all) err.textContent = 'Ya puntuaste a todos los participantes. ¡Gracias!';
}

async function load() {
  show('loading');
  try {
    const data = await api('/api/participants');
    participants = data.participants;
    myVotes.clear();
    for (const v of data.myVotes) myVotes.set(v.participantId, v.score);
    renderSelect();
    renderSum();
    show('form');
  } catch {
    show('failed');
  }
}

frm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const participantId = sel.value;
  const score = Number(frm.querySelector('input[name=score]:checked')?.value);
  if (!participantId) {
    err.textContent = 'Elige una cooperativa o emprendimiento.';
    sel.focus();
    return;
  }
  if (!(score >= 1 && score <= 5)) {
    err.textContent = 'Elige una puntuación del 1 al 5.';
    $('score-1').focus();
    return;
  }
  err.textContent = '';
  go.disabled = true;
  go.textContent = 'Enviando…';
  try {
    await api('/api/votes', { method: 'POST', body: { participantId, score } });
    myVotes.set(participantId, score);
    $('okScore').textContent = String(score);
    $('okText').textContent = `Le diste ${score} (${LABELS[score - 1].toLowerCase()}) a ${byId(participantId).name}.`;
    frm.reset();
    renderSelect();
    renderSum();
    show('ok');
    $('again').focus();
  } catch (error) {
    if (error.status === 409) {
      err.textContent = 'Ya puntuaste a este participante desde este teléfono.';
      await load();
    } else if (error.status === 404) {
      err.textContent = 'Este participante ya no está disponible.';
      await load();
    } else if (error.status === 401) {
      err.textContent = 'Tu sesión expiró. Vuelve a intentarlo.';
      await load();
    } else {
      err.textContent = 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.';
    }
  } finally {
    go.textContent = 'Enviar puntuación';
    go.disabled = participants.length > 0 && myVotes.size >= participants.length;
  }
});

frm.addEventListener('change', () => {
  if (err.textContent && !go.disabled) err.textContent = '';
});

$('again').addEventListener('click', () => {
  show('form');
  sel.focus();
});

$('retry').addEventListener('click', load);

renderRates();
load();
