const TIEMPO_VIDA_MS = 30000; // 30 segundos por mensaje
const CANAL_TWITCH = "elviravon_vt";
const CANAL_ID = "929813068"; // Tu ID real de Twitch

const container = document.getElementById('chat-container');

/* ---------------- DICCIONARIO DE EMOTES ---------------- */
const EMOTES = new Map(); // nombre del emote -> URL de la imagen

// Inyecta un estilo mínimo para los emotes sin tocar style.css
(function inyectarEstiloEmotes() {
  const style = document.createElement('style');
  style.textContent = `
    .message-text img.chat-emote {
      height: 24px;
      width: auto;
      vertical-align: middle;
      margin: 0 2px;
    }
  `;
  document.head.appendChild(style);
})();

/* ---------------- FETCH CON TIMEOUT ---------------- */
function fetchConTimeout(url, ms = 4000) {
  return new Promise((resolve, reject) => {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), ms);
    fetch(url, { signal: controller.signal })
      .then(res => { clearTimeout(id); resolve(res); })
      .catch(err => { clearTimeout(id); reject(err); });
  });
}

/* ---------------- CARGAR EMOTES DE TERCEROS ---------------- */
async function cargarEmotes() {
  // 1. BTTV del canal
  try {
    const r = await fetchConTimeout(`https://api.betterttv.net/3/cached/users/twitch/${929813068}`);
    if (r.ok) {
      const d = await r.json();
      [...(d.channelEmotes || []), ...(d.sharedEmotes || [])].forEach(e => {
        EMOTES.set(e.code, `https://cdn.betterttv.net/emote/${e.id}/2x`);
      });
    }
  } catch (e) { console.warn('BTTV falló:', e.message); }

  // 2. 7TV del canal
  try {
    const r = await fetchConTimeout(`https://7tv.io/v3/users/twitch/${929813068}`);
    if (r.ok) {
      const d = await r.json();
      (d?.emote_set?.emotes || []).forEach(e => {
        const host = e?.data?.host?.url;
        if (host && e.name) EMOTES.set(e.name, `https:${host}/2x.webp`);
      });
    }
  } catch (e) { console.warn('7TV falló:', e.message); }

  // 3. FFZ del canal
  try {
    const r = await fetchConTimeout(`https://api.frankerfacez.com/v1/room/${elviravon_vt}`);
    if (r.ok) {
      const d = await r.json();
      Object.values(d?.sets || {}).forEach(set => {
        (set.emoticons || []).forEach(e => {
          const url = e?.urls?.['2'] || e?.urls?.['1'];
          if (e.name && url) EMOTES.set(e.name, url.startsWith('//') ? `https:${url}` : url);
        });
      });
    }
  } catch (e) { console.warn('FFZ falló:', e.message); }

  console.log('Emotes de terceros cargados:', EMOTES.size);
}

/* ---------------- UTILIDADES ---------------- */
function actualizarRosasPorAncho(msgElement) {
  const box = msgElement.querySelector('.message-box');
  if (!box) return;
  const ancho = box.offsetWidth;
  msgElement.classList.remove('nivel-1', 'nivel-2', 'nivel-3');
  if (ancho < 200) msgElement.classList.add('nivel-1');
  else if (ancho < 290) msgElement.classList.add('nivel-2');
  else msgElement.classList.add('nivel-3');
}

function escapeHTML(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/* ---------------- PARSEAR EMOTES NATIVOS DE TWITCH ---------------- */
function parseTwitchEmotes(emotesTag) {
  if (!emotesTag) return [];
  const result = [];
  emotesTag.split('/').forEach(entry => {
    const [id, rangesStr] = entry.split(':');
    if (!id || !rangesStr) return;
    const ranges = rangesStr.split(',').map(r => {
      const [s, e] = r.split('-').map(Number);
      return [s, e];
    });
    result.push({ id, ranges });
  });
  return result;
}

/* ---------------- REEMPLAZAR EMOTES EN EL TEXTO ---------------- */
function reemplazarEmotes(textoEscapado, twitchEmotes = []) {
  const chars = Array.from(textoEscapado);

  const emoteMap = new Map(); // inicio -> { fin, id }
  twitchEmotes.forEach(({ id, ranges }) => {
    ranges.forEach(([start, end]) => {
      emoteMap.set(start, { end, id });
    });
  });

  let html = '';
  let i = 0;
  while (i < chars.length) {
    if (emoteMap.has(i)) {
      const { end, id } = emoteMap.get(i);
      const emoteName = chars.slice(i, end + 1).join('');
      const url = `https://static-cdn.jtvnw.net/emoticons/v2/${id}/default/dark/2.0`;
      html += `<img src="${url}" class="chat-emote" alt="${escapeHTML(emoteName)}" title="${escapeHTML(emoteName)}">`;
      i = end + 1;
    } else {
      html += chars[i];
      i++;
    }
  }

  // Buscar emotes de terceros por palabra
  return html.split(/(<[^>]+>|\s+)/).map(part => {
    if (part.startsWith('<') || /^\s+$/.test(part) || !part) return part;
    const url = EMOTES.get(part);
    if (url) {
      return `<img src="${escapeHTML(url)}" class="chat-emote" alt="${escapeHTML(part)}" title="${escapeHTML(part)}">`;
    }
    return part;
  }).join('');
}

/* ---------------- ELIMINAR Y AGREGAR MENSAJES ---------------- */
function eliminarMensaje(msgElement) {
  if (!msgElement || !msgElement.isConnected) return;
  const timerId = msgElement.dataset.timerId;
  if (timerId) {
    clearTimeout(Number(timerId));
    delete msgElement.dataset.timerId;
  }
  msgElement.remove();
}

function agregarMensaje(nombre, texto, twitchEmotes = []) {
  if (!container) return;
  const safeNombre = escapeHTML(nombre);
  const safeTexto = escapeHTML(texto);
  const textoConEmotes = reemplazarEmotes(safeTexto, twitchEmotes);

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
        <span class="message-text">${textoConEmotes}</span>
      </div>
      <img src="img/murcielago.png" class="deco-bat" alt="">
    </div>
  `;

  container.insertAdjacentHTML('afterbegin', msgHTML);
  const nuevoMsg = container.firstElementChild;
  requestAnimationFrame(() => actualizarRosasPorAncho(nuevoMsg));

  const timerId = setTimeout(() => eliminarMensaje(nuevoMsg), TIEMPO_VIDA_MS);
  nuevoMsg.dataset.timerId = String(timerId);
}

/* ---------------- CONEXIÓN AL CHAT DE TWITCH ---------------- */
function conectarChatTwitch() {
  const ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');

  ws.onopen = () => {
    ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
    ws.send('PASS SCHMOOPIIE');
    ws.send('NICK justinfan12345');
    ws.send(`JOIN #${elviravon_vt}`);
    console.log('Conectado al chat de', elviravon_vt);
  };

  ws.onmessage = (event) => {
    const raw = event.data;
    if (raw.includes('PING')) {
      ws.send('PONG :tmi.twitch.tv');
      return;
    }

    raw.split('\r\n').forEach(line => {
      if (!line) return;
      const match = line.match(/^(?:@([^ ]+) )?:([^!]+)![^ ]+ PRIVMSG #[^ ]+ :(.*)$/);
      if (!match) return;

      const [, tagString, nick, texto] = match;
      let displayName = nick;
      let emotesTag = '';

      if (tagString) {
        tagString.split(';').forEach(pair => {
          const [k, v] = pair.split('=');
          if (k === 'display-name' && v) displayName = decodeURIComponent(v);
          if (k === 'emotes' && v) emotesTag = v;
        });
      }

      const twitchEmotes = parseTwitchEmotes(emotesTag);
      agregarMensaje(displayName, texto, twitchEmotes);
    });
  };

  ws.onerror = (err) => console.warn('Error de WebSocket:', err);
  ws.onclose = () => {
    console.warn('WebSocket cerrado, reconectando en 3s...');
    setTimeout(conectarChatTwitch, 3000);
  };
}

/* Arrancar: el chat se conecta YA, los emotes cargan en paralelo */
conectarChatTwitch();
cargarEmotes();
