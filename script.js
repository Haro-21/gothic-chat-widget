* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  background: transparent !important;
  overflow: hidden;
  font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
}

/* Nuevo mensaje a la izquierda; los anteriores avanzan hacia la derecha */
#chat-container {
  position: relative;
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: flex-start;
  gap: 28px;
  width: 100%;
  padding: 36px 56px 24px 36px;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(
    to right,
    #000 0%,
    #000 82%,
    rgba(0, 0, 0, 0.35) 93%,
    transparent 100%
  );
  mask-image: linear-gradient(
    to right,
    #000 0%,
    #000 82%,
    rgba(0, 0, 0, 0.35) 93%,
    transparent 100%
  );
}

.chat-message {
  position: relative;
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  max-width: 440px;
  overflow: visible;
  transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.38s ease, filter 0.38s ease;
  animation: msgEntradaIzquierda 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.username-box {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 22px 6px 28px;
  margin-left: 10px;
  border-radius: 14px 14px 4px 4px;
  background: linear-gradient(90deg, #1b0711 0%, #3a0b22 60%, #16060e 100%);
  border: 1.5px solid #ff4da6;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.65);
  z-index: 2;
  white-space: nowrap;
}

.username-text {
  color: #fff3f9;
  font-weight: 800;
  font-size: 15px;
  letter-spacing: 0.3px;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.9);
}

.badges-wrap {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.twitch-badge {
  height: 18px;
  width: auto;
  object-fit: contain;
  vertical-align: middle;
  filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.85));
}

.twitch-badge-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.4px;
  line-height: 1.25;
  border: 1px solid rgba(255, 255, 255, 0.78);
  box-shadow: 0 1px 5px rgba(0, 0, 0, 0.7);
}

.twitch-badge-svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.85));
}

.badge-broadcaster {
  background: linear-gradient(90deg, #5e0b2c 0%, #e91916 100%);
  color: #fff5f5;
}

.badge-mod {
  background: linear-gradient(90deg, #0d4a2b 0%, #198754 100%);
  color: #e9fff4;
}

.badge-vip {
  background: linear-gradient(90deg, #5b1147 0%, #c21d82 100%);
  color: #ffe8f6;
}

.badge-sub {
  background: linear-gradient(90deg, #6e3b08 0%, #d48217 100%);
  color: #fff7dc;
}

.badge-flw {
  background: linear-gradient(90deg, #3c0915 0%, #8c1630 100%);
  color: #ffd8e0;
}

.message-box {
  position: relative;
  margin-top: -4px;
  padding: 16px 34px 16px 30px;
  min-width: 200px;
  max-width: 420px;
  border-radius: 6px 18px 18px 18px;
  background-color: rgba(14, 7, 13, 0.92);
  background-image:
    linear-gradient(135deg, rgba(25, 8, 19, 0.86) 0%, rgba(12, 6, 12, 0.94) 100%),
    url("./img/telarana-bg.png");
  background-size: cover, 220px auto;
  background-position: center, right top;
  background-repeat: no-repeat, repeat;
  border: 1.5px solid rgba(255, 77, 166, 0.65);
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.75);
  overflow: visible;
}

.message-text {
  position: relative;
  z-index: 2;
  color: #f7eef4;
  font-size: 16px;
  line-height: 1.35;
  word-break: break-word;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.95);
}

#chat-container img {
  max-width: none !important;
  max-height: none !important;
  object-fit: contain !important;
  pointer-events: none !important;
}

.deco-rosa-izq    { position: absolute; left: -14px; top: -10px; width: 34px !important; height: 34px !important; z-index: 3; }
.deco-rosa-nombre { position: absolute; right: -12px; top: -8px; width: 28px !important; height: 28px !important; z-index: 3; }
.deco-murcielago  { position: absolute; left: -14px; bottom: -14px; width: 38px !important; height: 38px !important; z-index: 3; }
.deco-rosa-msg-1  { position: absolute; right: -12px; top: -10px; width: 34px !important; height: 34px !important; z-index: 3; }
.deco-rosa-msg-2  { position: absolute; right: -10px; bottom: -14px; width: 32px !important; height: 32px !important; z-index: 3; }

@keyframes msgEntradaIzquierda {
  0% {
    opacity: 0;
    filter: blur(8px);
    transform: translateX(-65px) scale(0.96);
  }
  100% {
    opacity: 1;
    filter: blur(0);
    transform: translateX(0) scale(1);
  }
}

@keyframes msgSalidaDerechaBlur {
  0% {
    opacity: 1;
    filter: blur(0);
    transform: translateX(0) scale(1);
  }
  100% {
    opacity: 0;
    filter: blur(14px);
    transform: translateX(95px) scale(0.92);
  }
}

.chat-message.desapareciendo {
  animation: msgSalidaDerechaBlur 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  pointer-events: none;
}

#panel-pruebas {
  display: none;
  position: fixed;
  left: 12px;
  bottom: 12px;
  z-index: 9999;
  gap: 6px;
}

#panel-pruebas button {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid #ff4da6;
  background: #1d0914;
  color: #fff;
  font-size: 12px;
  cursor: pointer;
}
