const MAX_MENSAJES = 6;          // 6 mensajes visibles a la vez
const TIEMPO_VIDA_MS = 30000;    // 30 segundos por mensaje
const CANAL_TWITCH = "elviravon_vt";

const container = document.getElementById('chat-container');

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

/* ---------------- ELIMINAR SIN DESVANECER ---------------- */

function eliminarMensaje(msgElement) {
  if (!msgElement || !msgElement.isConnected) return;

  const timerId = msgElement.dataset.timerId;
  if (timerId) {
    clearTimeout(Number(timerId));
    delete msgElement.dataset.timerId;
  }

  // Sin animación de salida: se elimina directo y el resto se desplaza
  msgElement.remove();
}

/* ---------------- AGREGAR MENSAJE ---------------- */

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

  // Nuevo mensaje SIEMPRE a la izquierda
  container.insertAdjacentHTML('afterbegin', msgHTML);

  const nuevoMsg = container.firstElementChild;
  requestAnimationFrame(() => actualizarRosasPorAncho(nuevoMsg));

  // Temporizador de 30 s por mensaje
  const timerId = setTimeout(() => {
    eliminarMensaje(nuevoMsg);
  }, TIEMPO_VIDA_MS);

  nuevoMsg.dataset.timerId = String(timerId);

  // Si supera el máximo, se elimina el más viejo (derecha) sin desvanecer
  while (container.children.length > MAX_MENSAJES) {
    const viejo = container.lastElementChild;
    if (!viejo) break;
    eliminarMensaje(viejo);
  }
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

conectarChatTwitch();
