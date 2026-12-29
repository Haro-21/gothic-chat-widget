const MAX_MENSAJES = 4;
const CANAL_TWITCH = "elviravon_vt"; // tu canal en minúsculas para IRC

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

/* ---------------- BADGES TWITCH ---------------- */

const BADGE_CONFIG = {
  broadcaster: { label: 'MOD', symbol: '★', className: 'badge-mod', title: 'Streamer' },
  moderator:   { label: 'MOD', symbol: '⚔', className: 'badge-mod', title: 'Moderador' },
  vip:         { label: 'VIP', symbol: '◆', className: 'badge-vip', title: 'VIP' },
  subscriber:  { label: 'SUB', symbol: '✦', className: 'badge-sub', title: 'Suscriptor' },
  follower:    { label: 'FLW', symbol: '♡', className: 'badge-flw', title: 'Follower' }
};

const BADGE_PRIORIDAD = ['broadcaster', 'moderator', 'vip', 'subscriber', 'follower'];

function normalizarBadges(badges = []) {
  const lista = Array.isArray(badges) ? badges.slice() : [];
  if (lista.length === 0) return [{ type: 'follower', fallbackHeart: true }];

  lista.sort((a, b) => {
    const ia = BADGE_PRIORIDAD.indexOf(String(a?.type || '').toLowerCase());
    const ib = BADGE_PRIORIDAD.indexOf(String(b?.type || '').toLowerCase());
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  return lista.slice(0, 2);
}

function renderBadges(badges = []) {
  const items = normalizarBadges(badges);

  return items
    .map((b) => {
      const rawType = String(b?.type || 'follower').toLowerCase();
      const cfg = BADGE_CONFIG[rawType] || BADGE_CONFIG.follower;
      const safeTitle = escapeHTML(cfg.title);

      if (b?.url) {
        const safeUrl = escapeHTML(b.url);
        return `<img src="${safeUrl}" class="twitch-badge badge-${escapeHTML(rawType)}" alt="${safeTitle}" title="${safeTitle}">`;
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

/* ---------------- AGREGAR MENSAJE ---------------- */

function agregarMensaje(nombre, texto, badges = []) {
  if (!container) return;

  const safeNombre = escapeHTML(nombre);
  const safeTexto = escapeHTML(texto);
  const badgesHTML = renderBadges(badges);

  const msgHTML = `
    <div class="chat-message">
      <div class="username-box">
        <img src="img/rosa-izq.png" class="deco-rosa-izq" alt="">
        <span class="badges-wrap">${badgesHTML}</span>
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
  requestAnimationFrame(() => actualizarRosasPorAncho(nuevoMsg));

  /* Si pasa del límite, desvanece al más viejo (NO borra todo) */
  while (container.children.length > MAX_MENSAJES) {
    const viejo = container.firstElementChild;
    if (!viejo) break;

    if (viejo.classList.contains('desapareciendo')) break;

    viejo.classList.add('desapareciendo');

    const eliminar = () => viejo.remove();
    viejo.addEventListener('animationend', eliminar, { once: true });
    setTimeout(eliminar, 500);
    break;
  }
}

/* ---------------- CONEXIÓN AL CHAT DE TWITCH (IRC WebSocket) ---------------- */

function parseTags(tagString = '') {
  const tags = {};
  tagString.split(';').forEach((pair) => {
    const [k, v] = pair.split('=');
    if (!k) return;
    tags[k] = v ?? '';
  });
  return tags;
}

function obtenerBadgesDesdeTwitch(tags) {
  // IRC entrega: badges=broadcaster/1,subscriber/12
  const raw = tags['badges'] || '';
  if (!raw) return [];

  return raw
    .split(',')
    .map((entry) => {
      const [type] = entry.split('/');
      return { type };
    })
    .filter((b) => b.type);
}

function conectarChatTwitch() {
  const ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');

  ws.onopen = () => {
    // Login anónimo: no requiere token
    ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
    ws.send('PASS SCHMOOPIIE');
    ws.send('NICK justinfan12345');
    ws.send(`JOIN #${CANAL_TWITCH}`);
  };

  ws.onmessage = (event) => {
    const raw = event.data;

    // Mantener viva la conexión
    if (raw.includes('PING')) {
      ws.send('PONG :tmi.twitch.tv');
      return;
    }

    // Pueden venir varias líneas en un solo frame
    raw.split('\r\n').forEach((line) => {
      if (!line) return;

      // Formato con tags: @badge-info=;badges=... :nick!nick@nick.tmi.twitch.tv PRIVMSG #canal :mensaje
      const match = line.match(/^(?:@([^ ]+) )?:([^!]+)![^ ]+ PRIVMSG #[^ ]+ :(.*)$/);
      if (!match) return;

      const [, tagString, nick, texto] = match;
      const tags = parseTags(tagString || '');

      const displayName = tags['display-name'] || nick;
      const badges = obtenerBadgesDesdeTwitch(tags);

      agregarMensaje(displayName, texto, badges);
    });
  };

  ws.onerror = (err) => {
    console.warn('Error en WebSocket de Twitch:', err);
  };

  ws.onclose = () => {
    // Reconectar automáticamente si se cae
    setTimeout(conectarChatTwitch, 3000);
  };
}

conectarChatTwitch();
