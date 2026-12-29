const TIEMPO_VIDA_MS = 30000; // 30 segundos por mensaje (opcional)
const CANAL_TWITCH = "elviravon_vt";

const container = document.getElementById('chat-container');

/* ---------------- MAPA DE EMOTES ---------------- */
const EMOTES = new Map(); // nombre -> url

// Inyecta un estilo mínimo para los emotes sin tocar style.css
(function inyectarEstiloEmotes() {
  const style = document.createElement('style');
  style.textContent = `
    .message-text img.chat-emote {
      height: 24px;
      width: auto;
      vertical-align: middle;
      margin: 0 2px;
      image-rendering: auto;
    }
  `;
  document.head.appendChild(style);
})();

async function cargarEmotes() {
  try {
    // 1) Resolver ID del canal
    const idResp = await fetch(`https://decapi.me/twitch/id/${CANAL_TWITCH}`);
    const canalId = (await idResp.text()).trim();

    // 2) Twitch global + canal
    const [globalResp, canalResp] = await Promise.all([
      fetch('https://api.twitchemotes.com/api/v4/channels/0'),
      canalId ? fetch(`https://api.twitchemotes.com/api/v4/channels/${canalId}`) : Promise.resolve(null)
    ]);

    if (globalResp.ok) {
      const data = await globalResp.json();
      (data.emotes || []).forEach((e) => {
        EMOTES.set(e.code, `https://static-cdn.jtvnw.net/emoticons/v2/${e.id}/default/dark/2.0`);
      });
    }

    if (canalResp && canalResp.ok) {
      const data = await canalResp.json();
      (data.emotes || []).forEach((e) => {
        EMOTES.set(e.code, `https://static-cdn.jtvnw.net/emoticons/v2/${e.id}/default/dark/2.0`);
      });
    }

    // 3) BTTV del canal
    if (canalId) {
      try {
        const bttvResp = await fetch(`https://api.betterttv.net/3/cached/users/twitch/${canalId}`);
        if (bttvResp.ok) {
          const data = await bttvResp.json();
          const lista = [...(data.channelEmotes || []), ...(data.sharedEmotes || [])];
          lista.forEach((e) => {
            EMOTES.set(e.code, `https://cdn.betterttv.net/emote/${e.id}/2x`);
          });
        }
      } catch (_) {}

      // 4) 7TV del canal
      try {
        const sevenResp = await fetch(`https://7tv.io/v3/users/twitch/${canalId}`);
        if (sevenResp.ok) {
          const data = await sevenResp.json();
          const set = data?.emote_set?.emotes || [];
          set.forEach((e) => {
            const host = e?.data?.host?.url;
            if (host && e.name) {
              EMOTES.set(e.name, `https:${host}/2x.webp`);
            }
          });
        }
      } catch (_) {}

      // 5) FFZ del canal
      try {
        const ffzResp = await fetch(`https://api.frankerfacez.com/v1/room/${CANAL_TWITCH}`);
        if (ffzResp.ok) {
          const data = await ffzResp.json();
          const sets = data?.sets || {};
          Object.values(sets).forEach((set) => {
            (set.emoticons || []).forEach((e) => {
              const url = e?.urls?.['2'] || e?.urls?.['1'] || e?.urls?.['4'];
              if (e.name && url) EMOTES.set(e.name, url.startsWith('//') ? `https:${url}` : url);
            });
          });
        }
      } catch (_) {}
    }
  } catch (err) {
    console.warn('No se pudieron cargar los emotes:', err);
  }
}

/* ---------------- UTILIDADES ---------------- */

function actualizarRosasPorAncho(msgElement) {
  const box = msgElement.querySelector('.message-box');
  if (!box) return;

  const ancho = box.offsetWidth;
  msgElement.classList.remove('nivel-1', 'nivel-2', 'nivel-3');

  if (ancho < 200) {
    msgElement.classList.add('nivel-1');
  } else if (ancho < 290) {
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

/* Reemplaza palabras que coincidan con emotes por <img>, respetando HTML escapado */
function reemplazarEmotes(textoEscapado) {
  // Dividimos por espacios para conservar el formato básico
  return textoEscapado
    .split(/(\s+)/)
    .map((parte) => {
      if (!parte || /^\s+$/.test(parte)) return parte;
      const url = EMOTES.get(parte);
      if (!url) return parte;
      return `<img src="${escapeHTML(url)}" class="chat-emote" alt="${escapeHTML(parte)}" title="${escapeHTML(parte)}">`;
    })
    .join('');
}

/* ---------------- ELIMINAR SOLO POR TIEMPO ---------------- */

function eliminarMensaje(msgElement) {
  if (!msgElement || !msgElement.isConnected) return;

  const timerId = msgElement.dataset.timerId;
  if (timerId) {
    clearTimeout(Number(timerId));
    delete msgElement.dataset.timerId;
  }

  msgElement.remove();
}

/* ---------------- AGREGAR MENSAJE ---------------- */

function agregarMensaje(nombre, texto) {
  if (!container) return;

  const safeNombre = escapeHTML(nombre);
  const safeTexto = escapeHTML(texto);
  const textoConEmotes = reemplazarEmotes(safeTexto);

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

  // Nuevo mensaje SIEMPRE a la izquierda
  container.insertAdjacentHTML('afterbegin', msgHTML);

  const nuevoMsg = container.firstElementChild;
  requestAnimationFrame(() => actualizarRosasPorAncho(nuevoMsg));

  // Temporizador de 30 s por mensaje
  const timerId = setTimeout(() => {
    eliminarMensaje(nuevoMsg);
  }, TIEMPO_VIDA_MS);
  nuevoMsg.dataset.timerId = String(timerId);

  // SIN límite de cantidad: los viejos se van hacia la derecha y se recortan por overflow
}

/* ---------------- CONEXIÓN AL CHAT DE TWITCH (IRC WebSocket) ---------------- */

function conectarChatTwitch() {
  const ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');

  ws.onopen = () => {
    ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
    ws.send('PASS SCHMOOPIIE');
    ws.send('NICK justinfan12345');
    ws.send(`JOIN #${CANAL_TWITCH}`);
  };

  ws.onmessage = (event) => {
    const raw = event.data;

    if (raw.includes('PING')) {
      ws.send('PONG :tmi.twitch.tv');
      return;
    }

    raw.split('\r\n').forEach((line) => {
      if (!line) return;

      const match = line.match(/^(?:@([^ ]+) )?:([^!]+)![^ ]+ PRIVMSG #[^ ]+ :(.*)$/);
      if (!match) return;

      const [, tagString, nick, texto] = match;

      let displayName = nick;
      if (tagString) {
        const tagPairs = tagString.split(';');
        for (const pair of tagPairs) {
          const [k, v] = pair.split('=');
          if (k === 'display-name' && v) {
            displayName = decodeURIComponent(v);
            break;
          }
        }
      }

      agregarMensaje(displayName, texto);
    });
  };

  ws.onerror = (err) => {
    console.warn('Error en WebSocket de Twitch:', err);
  };

  ws.onclose = () => {
    setTimeout(conectarChatTwitch, 3000);
  };
}

/* Arrancar: primero emotes, luego chat */
cargarEmotes().finally(() => {
  conectarChatTwitch();
});
