import {
  api,
  byId,
  isApiError,
  type ParticipantType,
  type RankingResponse,
  type VotesResponse,
} from './api.ts';

const REFRESH_MS = 15_000;
const PAGE_SIZE = 25;
const TYPE_ONE: Record<ParticipantType, string> = {
  cooperativa: 'Cooperativa láctea',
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
let filterFilled = false;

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

  if (!filterFilled) {
    for (const r of [...data.ranking].sort((a, b) => a.name.localeCompare(b.name, 'es'))) {
      const o = el('option', { text: r.name });
      o.value = r.id;
      filter.append(o);
    }
    filterFilled = true;
  }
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
  const data = await api<RankingResponse>('/api/admin/ranking');
  renderFigures(data);
  renderRanking(data);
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
