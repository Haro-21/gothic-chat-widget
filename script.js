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

/* ---------------- BADGES TWITCH ---------------- */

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

/* ---------------- AGREGAR MENSAJE ---------------- */

function agregarMensaje(nombre, texto, badges = [], isFollower = false) {
  if (!container) return;

  const safeNombre = escapeHTML(nombre);
  const safeTexto = escapeHTML(texto);
  const badgesHTML = renderBadges(badges, isFollower);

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
    setTimeout(eliminar, 500); // respaldo por si la animación no dispara
    break; // solo uno por mensaje nuevo
  }
}

/* ---------------- TWITCH / STREAMELEMENTS ---------------- */

window.addEventListener('onEventReceived', (obj) => {
  const detail = obj.detail;
  if (!detail) return;

  /* Mensajes de chat */
  if (detail.listener === 'message') {
    const data = detail.event?.data;
    if (!data) return;

    const nombre = data.displayName || data.nick || 'Viewer';
    const texto = data.text || '';

    const badges = (data.badges || []).map((b) => ({
      type: b.type,
      url: b.url
    }));

    agregarMensaje(nombre, texto, badges, false);
  }
});

/* Soporte opcional para eventos directos de Twitch IRC / widgets que usen otro formato */
window.addEventListener('message', (event) => {
  const d = event.data;
  if (!d || d.type !== 'twitch-chat') return;

  agregarMensaje(
    d.displayName || d.nick || 'Viewer',
    d.text || '',
    d.badges || [],
    false
  );
});
