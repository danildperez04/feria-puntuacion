import {
  api,
  byId,
  isApiError,
  type AdminParticipant,
  type ParticipantType,
  type RankingResponse,
  type VotesResponse,
} from './api.ts';

const REFRESH_MS = 15_000;
const PAGE_SIZE = 25;
const TYPE_ONE: Record<ParticipantType, string> = {
  cooperativa: 'Productor lácteo',
  emprendimiento: 'Emprendimiento',
};

type View = 'loading' | 'login' | 'panel';

const nf = new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tf = new Intl.DateTimeFormat('es', { dateStyle: 'short', timeStyle: 'medium' });

const filter = byId<HTMLSelectElement>('filter');
const loginErr = byId('loginErr');
const passwordInput = byId<HTMLInputElement>('password');
const prev = byId<HTMLButtonElement>('prev');
const next = byId<HTMLButtonElement>('next');

let offset = 0;
let timer: ReturnType<typeof setInterval> | undefined;
let peopleShown = ''; // last rendered list, to redraw only when it changes

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  { className, text }: { className?: string; text?: string } = {},
  ...children: Node[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  node.append(...children);
  return node;
}

function view(name: View): void {
  byId('loading').hidden = name !== 'loading';
  byId('login').hidden = name !== 'login';
  byId('panel').hidden = name !== 'panel';
  byId('actions').hidden = name !== 'panel';
}

function stop(): void {
  clearInterval(timer);
  timer = undefined;
}

async function guarded(fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (error) {
    if (isApiError(error) && error.status === 401) {
      stop();
      view('login');
      loginErr.textContent = 'Tu sesión terminó. Vuelve a entrar.';
    } else {
      byId('updated').textContent = 'No se pudo actualizar. Se reintentará en unos segundos.';
    }
  }
}

function renderFigures(data: RankingResponse): void {
  const figs: [string, string][] = [
    [String(data.totalVotes), 'votos'],
    [String(data.voters), 'votantes'],
    [`${data.participantsWithVotes} / ${data.ranking.length}`, 'participantes con votos'],
    [data.totalVotes ? nf.format(data.globalAvg) : '–', 'promedio global'],
  ];
  byId('figs').replaceChildren(
    ...figs.map(([n, l]) =>
      el(
        'div',
        {},
        el('span', { className: 'fig-n', text: n }),
        el('span', { className: 'fig-l', text: l }),
      ),
    ),
  );
}

function renderRanking(data: RankingResponse): void {
  byId('rankNote').textContent =
    `El puntaje es un promedio bayesiano: acerca al promedio global (${nf.format(data.globalAvg)}) ` +
    `a quien tiene pocos votos, con un peso de ${data.m} votos. Ordena por puntaje.`;
  const rows = data.ranking.map((r) => {
    const name = el(
      'td',
      { className: 'name', text: r.name },
      el('small', { text: TYPE_ONE[r.type] }),
    );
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
      el('td', { className: 'pos', text: r.position === null ? '–' : String(r.position) }),
      name,
      el('td', { className: 'num', text: String(r.votes) }),
      el('td', { className: 'num', text: r.avg === null ? '–' : nf.format(r.avg) }),
      el('td', { className: 'num v', text: r.bayes === null ? '–' : nf.format(r.bayes) }),
      dist,
    );
  });
  byId('ranking').replaceChildren(...rows);
}

function renderFilter(people: AdminParticipant[]): void {
  const keep = filter.value;
  const options = people
    .filter((p) => p.active || p.hasVotes)
    .map((p) => {
      const o = el('option', { text: p.active ? p.name : `${p.name} (oculto)` });
      o.value = p.id;
      return o;
    });
  filter.replaceChildren(...[...filter.options].slice(0, 1), ...options);
  filter.value = options.some((o) => o.value === keep) ? keep : '';
  if (filter.value !== keep) offset = 0;
}

function renderPeople(list: AdminParticipant[]): void {
  const snapshot = JSON.stringify(list);
  if (snapshot === peopleShown) return;
  peopleShown = snapshot;
  const people = [...list].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const item = (p: AdminParticipant) => {
    const button = el('button', {
      className: 'ghost',
      text: p.active ? 'Quitar' : 'Volver a mostrar',
    });
    button.type = 'button';
    button.setAttribute('aria-label', `${button.textContent}: ${p.name}`);
    button.addEventListener('click', () => void setActive(p, button));
    return el(
      'li',
      {},
      el('span', { className: 'n', text: p.name }, el('small', { text: TYPE_ONE[p.type] })),
      button,
    );
  };
  const active = people.filter((p) => p.active);
  const hidden = people.filter((p) => !p.active);
  byId('activeTitle').textContent = `En la votación (${active.length})`;
  byId('activeList').replaceChildren(...active.map(item));
  byId('hiddenTitle').textContent = `Ocultos (${hidden.length})`;
  byId('hiddenList').replaceChildren(...hidden.map(item));
  byId('hiddenBox').hidden = hidden.length === 0;
  renderFilter(people);
}

function manageResult(message: string, error = ''): void {
  byId('manageMsg').textContent = message;
  byId('manageErr').textContent = error;
}

async function setActive(p: AdminParticipant, button: HTMLButtonElement): Promise<void> {
  if (p.active && !confirm(`¿Quitar a «${p.name}» de la votación y del ranking?`)) return;
  button.disabled = true;
  manageResult('');
  await guarded(async () => {
    try {
      await api(`/api/admin/participants/${p.id}/active`, {
        method: 'POST',
        body: { active: !p.active },
      });
    } catch (error) {
      if (isApiError(error) && error.status === 401) throw error;
      manageResult('', 'No se pudo guardar el cambio. Inténtalo de nuevo.');
      return;
    }
    manageResult(p.active ? `Se quitó a «${p.name}».` : `«${p.name}» vuelve a estar en la lista.`);
    await refresh();
  });
  button.disabled = false;
}

async function loadVotes(): Promise<void> {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
  if (filter.value) params.set('participant', filter.value);
  const data = await api<VotesResponse>(`/api/admin/votes?${params}`);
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
  byId('votes').replaceChildren(...rows);
  const from = data.total ? offset + 1 : 0;
  const to = Math.min(offset + PAGE_SIZE, data.total);
  byId('pageInfo').textContent = `${from}–${to} de ${data.total}`;
  prev.disabled = offset === 0;
  next.disabled = offset + PAGE_SIZE >= data.total;
}

async function refresh(): Promise<void> {
  const [data, people] = await Promise.all([
    api<RankingResponse>('/api/admin/ranking'),
    api<{ participants: AdminParticipant[] }>('/api/admin/participants'),
  ]);
  renderFigures(data);
  renderRanking(data);
  renderPeople(people.participants);
  await loadVotes();
  byId('updated').textContent =
    `Actualizado a las ${new Date().toLocaleTimeString('es')}. Se actualiza cada 15 segundos.`;
}

async function openPanel(): Promise<void> {
  view('panel');
  await guarded(refresh);
  stop();
  timer = setInterval(() => void guarded(refresh), REFRESH_MS);
}

async function start(): Promise<void> {
  try {
    await api('/api/admin/me');
    await openPanel();
  } catch (error) {
    view('login');
    if (!(isApiError(error) && error.status === 401)) {
      loginErr.textContent = 'No se pudo conectar con el servidor.';
    }
    passwordInput.focus();
  }
}

byId<HTMLFormElement>('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = passwordInput.value;
  if (!password) {
    loginErr.textContent = 'Escribe la contraseña.';
    return;
  }
  const button = byId<HTMLButtonElement>('loginBtn');
  button.disabled = true;
  try {
    await api('/api/admin/login', { method: 'POST', body: { password } });
    passwordInput.value = '';
    loginErr.textContent = '';
    await openPanel();
  } catch (error) {
    const status = isApiError(error) ? error.status : 0;
    loginErr.textContent =
      status === 401
        ? 'Contraseña incorrecta.'
        : status === 429
          ? 'Demasiados intentos. Espera 15 minutos.'
          : 'No se pudo conectar con el servidor.';
  } finally {
    button.disabled = false;
  }
});

byId('logout').addEventListener('click', async () => {
  stop();
  try {
    await api('/api/admin/logout', { method: 'POST' });
  } finally {
    view('login');
    passwordInput.focus();
  }
});

byId<HTMLFormElement>('addForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget as HTMLFormElement;
  const nameInput = byId<HTMLInputElement>('newName');
  const typeInput = byId<HTMLSelectElement>('newType');
  const name = nameInput.value.trim();
  if (!name) {
    manageResult('', 'Escribe el nombre del participante.');
    nameInput.focus();
    return;
  }
  if (!typeInput.value) {
    manageResult('', 'Elige el tipo de participante.');
    typeInput.focus();
    return;
  }
  const button = byId<HTMLButtonElement>('addBtn');
  button.disabled = true;
  manageResult('');
  await guarded(async () => {
    try {
      await api('/api/admin/participants', {
        method: 'POST',
        body: { name, type: typeInput.value },
      });
    } catch (error) {
      const status = isApiError(error) ? error.status : 0;
      if (status === 401) throw error;
      manageResult(
        '',
        status === 409
          ? 'Ya hay un participante con ese nombre. Si está oculto, vuelve a mostrarlo abajo.'
          : status === 400
            ? 'Ese nombre no es válido. Revísalo e inténtalo de nuevo.'
            : 'No se pudo añadir. Revisa la conexión e inténtalo de nuevo.',
      );
      return;
    }
    form.reset();
    manageResult(
      `Se añadió «${name}». Quien ya tenga abierta la votación debe recargar la página.`,
    );
    await refresh();
  });
  button.disabled = false;
});

filter.addEventListener('change', () => {
  offset = 0;
  void guarded(loadVotes);
});
prev.addEventListener('click', () => {
  offset = Math.max(0, offset - PAGE_SIZE);
  void guarded(loadVotes);
});
next.addEventListener('click', () => {
  offset += PAGE_SIZE;
  void guarded(loadVotes);
});

void start();
