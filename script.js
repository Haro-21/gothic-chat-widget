const CANAL_DEFAULT = 'ElviraVon_VT';
const MAX_MENSAJES = 5;
const DURACION_MENSAJE_MS = 30000; // 30 segundos por mensaje

const ASSETS = {
  murcielago: 'https://github.com/Haro-21/gothic-chat-widget/blob/97c09c5c60736a7b3850307bbab94ccb0ffb07ff/img/murcielago.png?raw=true',
  rosaDer2: 'https://github.com/Haro-21/gothic-chat-widget/blob/97c09c5c60736a7b3850307bbab94ccb0ffb07ff/img/rosa-der-2.png?raw=true',
  rosaDer3: 'https://github.com/Haro-21/gothic-chat-widget/blob/97c09c5c60736a7b3850307bbab94ccb0ffb07ff/img/rosa-der-3.png?raw=true',
  rosaDerNombre: 'https://github.com/Haro-21/gothic-chat-widget/blob/97c09c5c60736a7b3850307bbab94ccb0ffb07ff/img/rosa-der-nombre.png?raw=true',
  rosaIzq: 'https://github.com/Haro-21/gothic-chat-widget/blob/97c09c5c60736a7b3850307bbab94ccb0ffb07ff/img/rosa-izq.png?raw=true'
};

const BADGE_CONFIG = {
  broadcaster: { label: 'LIVE', symbol: 'cam', className: 'badge-broadcaster', title: 'Streamer' },
  moderator:   { label: 'MOD',  symbol: '⚔',   className: 'badge-mod',         title: 'Moderador' },
  vip:         { label: 'VIP',  symbol: '◆',   className: 'badge-vip',         title: 'VIP' },
  subscriber:  { label: 'SUB',  symbol: '✦',   className: 'badge-sub',         title: 'Suscriptor' },
  follower:    { label: 'FLW',  symbol: '♡',   className: 'badge-flw',         title: 'Follower' }
};

const BADGE_PRIORIDAD = ['broadcaster', 'moderator', 'vip', 'subscriber', 'follower'];

const container = document.getElementById('chat-container');
const STORAGE_KEY = 'elviravon_twitch_badges_v3';
const badgeCache = new Map();
let badgesFetchPromise = null;
let canalActivo = CANAL_DEFAULT.toLowerCase();

try {
  const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
  Object.entries(saved).forEach(([k, v]) => badgeCache.set(k, v));
} catch (_) {}

function persistirCacheBadges() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(badgeCache)));
  } catch (_) {}
}

function indexarSetsBadges(grupos, prefijo) {
  if (!Array.isArray(grupos)) return;
  for (const grupo of grupos) {
    const setId = String(grupo?.set_id || '').toLowerCase();
    const versiones = Array.isArray(grupo?.versions) ? grupo.versions : [];
    for (const ver of versiones) {
      const id = String(ver?.id || '');
      const url = ver?.image_url_2x || ver?.image_url_4x || ver?.image_url_1x || '';
      if (setId && id && url) {
        badgeCache.set(`${prefijo}:${setId}:${id}`, url);
      }
    }
  }
}

async function precargarBadgesTwitch(channelLogin) {
  const canal = String(channelLogin || CANAL_DEFAULT).toLowerCase();
  if (badgesFetchPromise) return badgesFetchPromise;

  badgesFetchPromise = (async () => {
    try {
      const res = await fetch(
        `https://api.ivr.fi/v2/twitch/chat/badges?channel=${encodeURIComponent(canal)}`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      if (Array.isArray(data)) {
        indexarSetsBadges(data, canal);
        indexarSetsBadges(data, 'global');
      } else if (data && typeof data === 'object') {
        indexarSetsBadges(data.global_badges, 'global');
        indexarSetsBadges(data.channel_badges, canal);
      }

      persistirCacheBadges();
    } catch (_) {
    } finally {
      badgesFetchPromise = null;
    }
  })();

  return badgesFetchPromise;
}

async function enriquecerBadges(badges, channelLogin) {
  const canal = String(channelLogin || canalActivo).toLowerCase();
  const lista = Array.isArray(badges) ? badges : [];

  const tieneFaltantes = lista.some((b) => {
    const t = String(b?.type || '').toLowerCase();
    if (!t || t === 'follower' || b?.url) return false;
    const v = String(b?.version || '1');
    return !badgeCache.has(`${canal}:${t}:${v}`) && !badgeCache.has(`global:${t}:${v}`);
  });

  if (tieneFaltantes) {
    await precargarBadgesTwitch(canal);
  }

  return lista.map((b) => {
    if (b?.url) return b;
    const tipo = String(b?.type || '').toLowerCase();
    const version = String(b?.version || '1');
    const url =
      badgeCache.get(`${canal}:${tipo}:${version}`) ||
      badgeCache.get(`global:${tipo}:${version}`) ||
      '';
    return url ? { ...b, url } : b;
  });
}

function escapeHTML(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function svgCamaraBroadcaster() {
  return `
    <svg class="twitch-badge-svg" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2.5" y="5.5" width="14.5" height="13" rx="2.5" fill="#ff4da6" stroke="#fff3f9" stroke-width="1.5"/>
      <path d="M17 10l4.5-2.8v9.6L17 14z" fill="#ff4da6" stroke="#fff3f9" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>
  `;
}

function normalizarBadges(badges = [], nombre = '') {
  const lista = Array.isArray(badges) ? badges.slice() : [];
  const esCanal =
    lista.some((b) => String(b?.type || '').toLowerCase() === 'broadcaster') ||
    String(nombre || '').trim().toLowerCase() === canalActivo;

  if (esCanal && !lista.some((b) => String(b?.type || '').toLowerCase() === 'broadcaster')) {
    lista.unshift({ type: 'broadcaster', version: '1' });
  }

  if (lista.length === 0) {
    return [{ type: 'follower', fallbackHeart: true }];
  }

  lista.sort((a, b) => {
    const ia = BADGE_PRIORIDAD.indexOf(String(a?.type || '').toLowerCase());
    const ib = BADGE_PRIORIDAD.indexOf(String(b?.type || '').toLowerCase());
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  return lista.slice(0, 2);
}

function renderBadges(badges = [], nombre = '') {
  return normalizarBadges(badges, nombre)
    .map((b) => {
      const tipo = String(b?.type || 'follower').toLowerCase();
      const cfg = BADGE_CONFIG[tipo] || BADGE_CONFIG.follower;

      if (b?.url) {
        return `<img src="${escapeHTML(b.url)}" class="twitch-badge" alt="${escapeHTML(cfg.title)}" title="${escapeHTML(cfg.title)}">`;
      }
      if (tipo === 'broadcaster') {
        return `<span title="Streamer">${svgCamaraBroadcaster()}</span>`;
      }
      if (b?.fallbackHeart) {
        return `<span class="twitch-badge-pill badge-flw" title="Follower">♡</span>`;
      }
      return `
        <span class="twitch-badge-pill ${cfg.className}" title="${escapeHTML(cfg.title)}">
          <span class="badge-icon">${escapeHTML(cfg.symbol)}</span>
          <span class="badge-text">${escapeHTML(cfg.label)}</span>
        </span>
      `;
    })
    .join('');
}

function expulsarElemento(el) {
  if (!el || el.dataset.expulsando === '1') return;
  el.dataset.expulsando = '1';
  if (el._timerId) clearTimeout(el._timerId);

  el.style.width = `${el.offsetWidth}px`;
  el.style.flexShrink = '0';
  el.classList.add('desapareciendo');

  setTimeout(() => el.remove(), 560);
}

function expulsarAntiguosConBlur() {
  if (!container) return;

  const activos = () =>
    Array.from(container.children).filter((el) => el.dataset.expulsando !== '1');

  while (activos().length > MAX_MENSAJES || container.scrollWidth > container.clientWidth + 4) {
    const lista = activos();
    if (lista.length <= 1) break;
    expulsarElemento(lista[lista.length - 1]);
  }
}

async function agregarMensaje(nombre, texto, badges = []) {
  if (!container) return;

  const badgesEnriquecidos = await enriquecerBadges(badges, canalActivo);

  const msg = document.createElement('div');
  msg.className = 'chat-message';
  msg.innerHTML = `
    <div class="username-box">
      <img src="${ASSETS.rosaIzq}" class="deco-rosa-izq" alt="">
      <div class="badges-wrap">${renderBadges(badgesEnriquecidos, nombre)}</div>
      <span class="username-text">${escapeHTML(nombre)}</span>
      <img src="${ASSETS.rosaDerNombre}" class="deco-rosa-nombre" alt="">
    </div>
    <div class="message-box">
      <img src="${ASSETS.murcielago}" class="deco-murcielago" alt="">
      <span class="message-text">${escapeHTML(texto)}</span>
      <img src="${ASSETS.rosaDer2}" class="deco-rosa-msg-1" alt="">
      <img src="${ASSETS.rosaDer3}" class="deco-rosa-msg-2" alt="">
    </div>
  `;

  // Temporizador individual de 30 segundos
  msg._timerId = setTimeout(() => {
    expulsarElemento(msg);
  }, DURACION_MENSAJE_MS);

  container.prepend(msg);
  expulsarAntiguosConBlur();
}

function conectarTwitchChat(canal) {
  canalActivo = String(canal || CANAL_DEFAULT).trim().toLowerCase().replace(/^#/, '');
  precargarBadgesTwitch(canalActivo);

  const socket = new WebSocket('wss://irc-ws.chat.twitch.tv:443');

  socket.addEventListener('open', () => {
    socket.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
    socket.send('PASS SCHMOOPIIE');
    socket.send('NICK justinfan77742');
    socket.send(`JOIN #${canalActivo}`);
  });

  socket.addEventListener('message', (event) => {
    const raw = String(event.data || '');

    if (raw.startsWith('PING')) {
      socket.send('PONG :tmi.twitch.tv');
      return;
    }

    const match = raw.match(/^@([^\s]+)\s+:([^!]+)![^ ]+\s+PRIVMSG\s+#[^\s]+\s+:(.*)$/m);
    if (!match) return;

    const tagsRaw = match[1];
    const fallbackNick = match[2];
    const texto = match[3].replace(/\r$/, '');

    const tags = {};
    tagsRaw.split(';').forEach((par) => {
      const idx = par.indexOf('=');
      if (idx > -1) tags[par.slice(0, idx)] = par.slice(idx + 1);
    });

    const nombre = tags['display-name'] || fallbackNick;
    const badges = (tags['badges'] || '')
      .split(',')
      .filter(Boolean)
      .map((item) => {
        const [type, version = '1'] = item.split('/');
        return { type: type.toLowerCase(), version };
      });

    agregarMensaje(nombre, texto, badges);
  });
}

const params = new URLSearchParams(window.location.search);
const modoTest = params.get('test') === '1';
const panel = document.getElementById('panel-pruebas');

if (modoTest && panel) {
  panel.style.display = 'flex';
  const casos = {
    broadcaster: { user: 'ElviraVon_VT', text: 'Probando streamer', badges: [{ type: 'broadcaster', version: '1' }] },
    moderator:   { user: 'Kuro_Mod',     text: 'Probando moderador', badges: [{ type: 'moderator', version: '1' }] },
    vip:         { user: 'Luna_VIP',     text: 'Hola desde VIP',     badges: [{ type: 'vip', version: '1' }] },
    subscriber:  { user: 'NoctisSub',  text: 'Suscriptor activo',  badges: [{ type: 'subscriber', version: '0' }] },
    follower:    { user: 'Momo',         text: 'Sin badge -> ♡',     badges: [] }
  };

  panel.addEventListener('click', (e) => {
    const rol = e.target?.dataset?.rol;
    if (!rol || !casos[rol]) return;
    const c = casos[rol];
    agregarMensaje(c.user, c.text, c.badges);
  });
} else {
  conectarTwitchChat(params.get('channel') || CANAL_DEFAULT);
}
