import {
  api,
  byId,
  isApiError,
  type MyVote,
  type Participant,
  type ParticipantType,
} from './api.ts';

const LABELS = ['Malo', 'Regular', 'Bueno', 'Muy bueno', 'Excelente'];
const TYPE_GROUP: Record<ParticipantType, string> = {
  cooperativa: 'Productores lácteos',
  emprendimiento: 'Emprendimientos',
};
const TYPE_ONE: Record<ParticipantType, string> = {
  cooperativa: 'Productor lácteo',
  emprendimiento: 'Emprendimiento',
};

type View = 'loading' | 'failed' | 'form' | 'ok';

const sel = byId<HTMLSelectElement>('part');
const frm = byId<HTMLFormElement>('frm');
const err = byId('err');
const go = byId<HTMLButtonElement>('go');

let participants: Participant[] = [];
const myVotes = new Map<string, number>(); // participantId -> score

/** True when every visible participant has a vote; hidden ones do not count. */
const allRated = (): boolean =>
  participants.length > 0 && participants.every((p) => myVotes.has(p.id));

const findParticipant = (id: string): Participant | undefined =>
  participants.find((p) => p.id === id);

function show(view: View): void {
  byId('loading').hidden = view !== 'loading';
  byId('failed').hidden = view !== 'failed';
  frm.hidden = view !== 'form';
  byId('ok').hidden = view !== 'ok';
}

function renderRates(): void {
  const box = byId('rates');
  box.textContent = '';
  LABELS.forEach((label, i) => {
    const wrap = document.createElement('label');
    wrap.className = 'r';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'score';
    input.id = `score-${i + 1}`;
    input.value = String(i + 1);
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

function renderSelect(): void {
  const keep = sel.value;
  sel.querySelectorAll('optgroup').forEach((g) => g.remove());
  for (const type of Object.keys(TYPE_GROUP) as ParticipantType[]) {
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

function renderSum(): void {
  const ul = byId('sum');
  ul.textContent = '';
  const ids = [...myVotes.keys()].filter((id) => findParticipant(id));
  if (!ids.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'Todavía no has puntuado a nadie.';
    ul.append(li);
  }
  for (const id of ids) {
    const p = findParticipant(id);
    const score = myVotes.get(id);
    if (!p || score === undefined) continue;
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
  const all = allRated();
  go.disabled = all;
  if (all) err.textContent = 'Ya puntuaste a todos los participantes. ¡Gracias!';
}

async function load(): Promise<void> {
  show('loading');
  try {
    const data = await api<{ participants: Participant[]; myVotes: MyVote[] }>('/api/participants');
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
  const checked = frm.querySelector<HTMLInputElement>('input[name=score]:checked');
  const score = Number(checked?.value);
  if (!participantId) {
    err.textContent = 'Elige una cooperativa o emprendimiento.';
    sel.focus();
    return;
  }
  if (!(score >= 1 && score <= 5)) {
    err.textContent = 'Elige una puntuación del 1 al 5.';
    byId('score-1').focus();
    return;
  }
  err.textContent = '';
  go.disabled = true;
  go.textContent = 'Enviando…';
  try {
    await api('/api/votes', { method: 'POST', body: { participantId, score } });
    myVotes.set(participantId, score);
    byId('okScore').textContent = String(score);
    const label = LABELS[score - 1]?.toLowerCase() ?? '';
    const name = findParticipant(participantId)?.name ?? '';
    byId('okText').textContent = `Le diste ${score} (${label}) a ${name}.`;
    frm.reset();
    renderSelect();
    renderSum();
    show('ok');
    byId('again').focus();
  } catch (error) {
    const status = isApiError(error) ? error.status : 0;
    if (status === 409) {
      err.textContent = 'Ya puntuaste a este participante desde este teléfono.';
      await load();
    } else if (status === 404) {
      err.textContent = 'Este participante ya no está disponible.';
      await load();
    } else if (status === 401) {
      err.textContent = 'Tu sesión expiró. Vuelve a intentarlo.';
      await load();
    } else {
      err.textContent = 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.';
    }
  } finally {
    go.textContent = 'Enviar puntuación';
    go.disabled = allRated();
  }
});

frm.addEventListener('change', () => {
  if (err.textContent && !go.disabled) err.textContent = '';
});

byId('again').addEventListener('click', () => {
  show('form');
  sel.focus();
});

byId('retry').addEventListener('click', () => void load());

renderRates();
void load();
