const MAX_MENSAJES = 4;
const TIEMPO_VIDA_MS = 30000; // 30 segundos por mensaje
const CANAL_TWITCH = "elviravon_vt";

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

/* ---------------- DESVANECER Y ELIMINAR ---------------- */

function desvanecerYEliminar(msgElement) {
  if (!msgElement || !msgElement.isConnected) return;
  if (msgElement.classList.contains('desapareciendo')) return;

  const timerId = msgElement.dataset.timerId;
  if (timerId) {
    clearTimeout(Number(timerId));
    delete msgElement.dataset.timerId;
  }

  msgElement.classList.add('desapareciendo');

  const eliminar = () => {
    if (msgElement.isConnected) msgElement.remove();
  };

  msgElement.addEventListener('animationend', eliminar, { once: true });
  setTimeout(eliminar, 500);
}

/* ---------------- AGREGAR MENSAJE ---------------- */

function agregarMensaje(nombre, texto) {
  if (!container) return;

  const safeNombre = escapeHTML(nombre);
  const safeTexto = escapeHTML(texto);

  // Sin badges: siempre el corazón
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
    desvanecerYEliminar(nuevoMsg);
  }, TIEMPO_VIDA_MS);

  nuevoMsg.dataset.timerId = String(timerId);

  // Si supera el máximo, sale el más viejo (el de la derecha)
  const activos = Array.from(container.children).filter(
    (el) => !el.classList.contains('desapareciendo')
  );

  while (activos.length > MAX_MENSAJES) {
    const viejo = activos.pop();
    if (viejo) desvanecerYEliminar(viejo);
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

      // Obtener display-name si viene en tags, sin usar badges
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
