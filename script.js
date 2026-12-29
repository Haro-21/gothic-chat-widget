const MAX_MENSAJES = 4;
const container = document.getElementById('chat-container');

function actualizarRosasPorAncho(msgElement) {
  const box = msgElement.querySelector('.message-box');
  if (!box) return;

  const ancho = box.offsetWidth;
  msgElement.classList.remove('nivel-1', 'nivel-2', 'nivel-3');

  if (ancho < 210) {
    msgElement.classList.add('nivel-1');
  } else if (ancho < 310) {
    msgElement.classList.add('nivel-2');
  } else {
    msgElement.classList.add('nivel-3');
  }
}

function escapeHTML(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function agregarMensaje(nombre, texto) {
  if (!container) return;

  const safeNombre = escapeHTML(nombre);
  const safeTexto = escapeHTML(texto);

   const msgHTML = `
    <div class="chat-message">
      <div class="username-box">
        <img src="img/rosa-izq.png" class="deco-rosa-izq" alt="">
        <span class="heart-icon">♡</span>
        <span class="username-text">${safeNombre}</span>
        <img src="img/rosa-der-nombre.png" class="deco-rosa-der" alt="">
      </div>

      <div class="rosas-mirror">
        <div class="lado-der">
          <img src="img/rosa-der-2.png" class="pieza r2" alt="">
          <img src="img/rosa-der-3.png" class="pieza r3" alt="">
        </div>

        <div class="lado-izq">
          <img src="img/rosa-der-2.png" class="pieza r2" alt="">
          <img src="img/rosa-der-3.png" class="pieza r3" alt="">
        </div>
      </div>

      <div class="message-box">
        <span class="message-text">${safeTexto}</span>
      </div>

      <img src="img/murcielago.png" class="deco-bat" alt="">
    </div>


  `;

  container.insertAdjacentHTML('beforeend', msgHTML);

  const nuevoMsg = container.lastElementChild;
  while (container.children.length > MAX_MENSAJES) {
    container.firstElementChild.remove();
  }

  requestAnimationFrame(() => actualizarRosasPorAncho(nuevoMsg));
}

// --- MODO PRUEBA LOCAL ---
const mensajesPrueba = [
  { user: 'Kuro', text: 'hola!' },
  { user: 'Username_sdfgs', text: 'esto es un texto de prueba, para ver que tal va la cosa' },
  { user: 'Un_Nombre_De_Usuario_Largo', text: 'ok' },
  { user: 'Noctis_VT', text: 'si el texto es demasiado largo va a respetar el ancho máximo y empezará a bajar el marco automáticamente' },
  { user: 'Momo', text: 'qué buen overlay gótico' },
  { user: 'VampireBat99', text: 'jajaja se ve increíble en horizontal' }
];

let indicePrueba = 0;
const testBtn = document.getElementById('test-btn');

if (testBtn) {
  testBtn.addEventListener('click', () => {
    const prueba = mensajesPrueba[indicePrueba];
    agregarMensaje(prueba.user, prueba.text);
    indicePrueba = (indicePrueba + 1) % mensajesPrueba.length;
  });
}

// --- STREAMELEMENTS ---
window.addEventListener('onEventReceived', (obj) => {
  if (!obj.detail || obj.detail.listener !== 'message') return;
  const data = obj.detail.event?.data;
  if (!data) return;
  agregarMensaje(data.displayName || data.nick || 'Viewer', data.text || '');
});

const BADGE_CONFIG = {
  broadcaster: { label: 'MOD', symbol: '★', className: 'badge-mod', title: 'Streamer' },
  moderator:   { label: 'MOD', symbol: '⚔', className: 'badge-mod', title: 'Moderador' },
  vip:         { label: 'VIP', symbol: '◆', className: 'badge-vip', title: 'VIP' },
  subscriber:  { label: 'SUB', symbol: '✦', className: 'badge-sub', title: 'Suscriptor' },
  follower:    { label: 'FLW', symbol: '♡', className: 'badge-flw', title: 'Follower' }
};

const BADGE_PRIORIDAD = ['broadcaster', 'moderator', 'vip', 'subscriber', 'follower'];

function normalizarBadges(badges = [], isFollower = false) {
  const lista = Array.isArray(badges) ? badges.slice() : [];

  if (lista.length === 0 && isFollower) {
    lista.push({ type: 'follower' });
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

function renderBadges(badges = [], isFollower = false) {
  const items = normalizarBadges(badges, isFollower);

  return items
    .map((b) => {
      const rawType = String(b?.type || 'follower').toLowerCase();
      const cfg = BADGE_CONFIG[rawType] || BADGE_CONFIG.follower;
      const safeType = escapeHTML(rawType);
      const safeTitle = escapeHTML(cfg.title);

      if (b?.url) {
        const safeUrl = escapeHTML(b.url);
        return `<img src="${safeUrl}" class="twitch-badge badge-${safeType}" alt="${safeTitle}" title="${safeTitle}">`;
      }

      if (b?.fallbackHeart) {
        return `<span class="twitch-badge-pill badge-flw" title="Sin badge (corazón)">♡</span>`;
      }

      return `
        <span class="twitch-badge-pill ${cfg.className}" title="${safeTitle}">
          <span class="badge-icon">${escapeHTML(cfg.symbol)}</span>
          <span class="badge-text">${escapeHTML(cfg.label)}</span>
        </span>
      `;
    })
    .join('');
}
function conectarTwitchChat(canal) {
  const channel = String(canal || '').trim().toLowerCase().replace(/^#/, '');
  if (!channel) return;

  const socket = new WebSocket('wss://irc-ws.chat.twitch.tv:443');

  socket.addEventListener('open', () => {
    socket.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
    socket.send('PASS SCHMOOPIIE');
    socket.send('NICK justinfan12345');
    socket.send(`JOIN #${channel}`);
  });

  socket.addEventListener('message', (event) => {
    const raw = String(event.data || '');

    // Responder PING para no desconectarse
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
      if (idx > -1) {
        tags[par.slice(0, idx)] = par.slice(idx + 1);
      }
    });

    const nombre = tags['display-name'] || fallbackNick;
    const badges = (tags['badges'] || '')
      .split(',')
      .filter(Boolean)
      .map((item) => {
        const [type, version] = item.split('/');
        return { type, version };
      });

    agregarMensaje(nombre, texto, badges);
  });
}

// Cambia 'TU_CANAL' por el nombre real de tu canal de Twitch
const params = new URLSearchParams(window.location.search);
conectarTwitchChat(params.get('channel') || 'ElviraVon_VT');

const params = new URLSearchParams(window.location.search);
const modoTest = params.get('test') === '1';
const panel = document.getElementById('panel-pruebas');

if (modoTest && panel) {
  panel.style.display = 'flex';
  const casos = {
    broadcaster: { user: 'ElviraVoz_VT', text: 'Probando streamer', badges: [{ type: 'broadcaster', version: '1' }] },
    moderator:   { user: 'Kuro_Mod', text: 'Probando moderador', badges: [{ type: 'moderator', version: '1' }] },
    vip:         { user: 'Luna_VIP', text: 'Hola desde VIP', badges: [{ type: 'vip', version: '1' }] },
    subscriber:  { user: 'NoctisSub', text: 'Suscriptor activo', badges: [{ type: 'subscriber', version: '0' }] },
    follower:    { user: 'Momo', text: 'Sin badge oficial -> ♡', badges: [] }
  };

  panel.addEventListener('click', (e) => {
    const rol = e.target?.dataset?.rol;
    if (!rol || !casos[rol]) return;
    const c = casos[rol];
    agregarMensaje(c.user, c.text, c.badges);
  });
} else {
  conectarTwitchChat(params.get('channel') || 'ElviraVon_VT');
}

const badgeCache = new Map();
const STORAGE_KEY = 'twitch_badges_cache_v1';

try {
  const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
  Object.entries(saved).forEach(([k, v]) => badgeCache.set(k, v));
} catch (_) {}

function guardarCacheBadges() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(badgeCache)));
  } catch (_) {}
}

async function resolverUrlBadgeTwitch(channelLogin, type, version = '1') {
  const key = `${channelLogin}:${type}:${version}`;
  if (badgeCache.has(key)) return badgeCache.get(key);

  // Consulta global + canal (si falla CORS o red, devuelve '' y cae a tu píldora/♡)
  try {
    const res = await fetch(`https://api.ivr.fi/v2/twitch/chat/badges?channel=${encodeURIComponent(channelLogin)}`);
    if (!res.ok) throw new Error('HTTP');
    const data = await res.json();
    const grupos = Array.isArray(data) ? data : [];

    for (const grupo of grupos) {
      const setId = grupo?.set_id;
      const versions = Array.isArray(grupo?.versions) ? grupo.versions : [];
      for (const ver of versions) {
        const url = ver?.image_url_2x || ver?.image_url_1x || ver?.image_url_4x || '';
        if (setId && ver?.id && url) {
          badgeCache.set(`${channelLogin}:${setId}:${ver.id}`, url);
        }
      }
    }
    guardarCacheBadges();
    return badgeCache.get(key) || '';
  } catch (_) {
    badgeCache.set(key, '');
    return '';
  }
}

async function enriquecerBadgesOficiales(badges, channelLogin) {
  const lista = Array.isArray(badges) ? badges : [];
  return Promise.all(
    lista.map(async (b) => {
      if (b?.url) return b;
      const tipo = String(b?.type || '').toLowerCase();
      const ver = String(b?.version || '1');
      if (!tipo || tipo === 'follower') return b;
      const url = await resolverUrlBadgeTwitch(channelLogin, tipo, ver);
      return url ? { ...b, url } : b;
    })
  );
}

