import { shotAudio } from "./shot-audio.mjs";
import { initMotionPreference } from "./motion-preference.mjs";

export const INTERFACE_SIZE_KEY = "intuicao.interface-size.v1";
export function normalizeInterfaceSize(value) {
  return value === "large" ? "large" : "standard";
}

/** Reúne preferências existentes; não copia jogos nem recria seus controles. */
export function initPreferencesDialog(doc = globalThis.document, win = doc?.defaultView) {
  const trigger = doc?.getElementById('preferences-open');
  if (!trigger || doc.getElementById('preferences-dialog')) return;
  const page = doc.createElement('section');
  page.id = 'preferences-page'; page.className = 'app-top-page'; page.hidden = true;
  page.setAttribute('aria-labelledby', 'preferences-title');
  const dialog = doc.createElement('dialog');
  dialog.id = 'preferences-dialog';
  dialog.setAttribute('aria-labelledby', 'preferences-title');
  const content = doc.createElement('div');
  content.className = 'preferences-content';
  content.innerHTML = `
    <div class="preferences-heading"><h2 id="preferences-title">Ajustes</h2><button type="button" data-preferences-close hidden aria-label="Fechar configurações">Fechar</button></div>
    <p class="preferences-intro">Suas preferências ficam neste navegador. Elas não alteram as fases, as partidas nem o progresso salvo.</p>
    <section data-motion-slot aria-labelledby="preferences-motion-title"><h3 id="preferences-motion-title">Movimento</h3></section>
    <section aria-labelledby="preferences-sound-title"><h3 id="preferences-sound-title">Som</h3>
      <div class="sound-preferences">
        <label><input id="shot-audio" type="checkbox" aria-describedby="shot-audio-description" /> Som dos disparos em Reflexos</label>
        <p id="shot-audio-description">Desligado por padrão. Não toca ao abrir o jogo nem ao mover espelhos.</p>
      </div></section>
    <section aria-labelledby="preferences-size-title"><h3 id="preferences-size-title">Tamanho da interface</h3>
      <div class="preferences-options" role="group" aria-label="Tamanho dos textos e controles">
        <button type="button" data-interface-size="standard">Padrão</button><button type="button" data-interface-size="large">Ampliado</button>
      </div><p>Amplia textos e controles de navegação. O zoom do navegador continua disponível.</p></section>
    <section data-backup-slot aria-labelledby="preferences-backup-title"><h3 id="preferences-backup-title">Progresso e backup</h3></section>`;
  page.append(content); doc.getElementById('main').append(page); doc.body.append(dialog);
  const motion = doc.querySelector('.motion-preferences');
  if (motion) content.querySelector('[data-motion-slot]').append(motion);
  initMotionPreference(doc, win);
  shotAudio.bind(content.querySelector('#shot-audio'));
  const backup = doc.getElementById('progress-backup-panel');
  if (backup) { backup.hidden = false; content.querySelector('[data-backup-slot]').append(backup); }
  let storage;
  try { storage = win.localStorage; } catch { /* Preferências continuam na sessão. */ }
  let size = 'standard';
  try { size = normalizeInterfaceSize(storage?.getItem(INTERFACE_SIZE_KEY)); } catch {}
  const applySize = () => {
    doc.documentElement.dataset.interfaceSize = size;
    content.querySelectorAll('[data-interface-size]').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.interfaceSize === size)));
    win.dispatchEvent(new win.Event('resize'));
  };
  applySize();
  content.addEventListener('click', event => {
    const button = event.target.closest('[data-interface-size]');
    if (!button) return;
    size = normalizeInterfaceSize(button.dataset.interfaceSize);
    try { storage?.setItem(INTERFACE_SIZE_KEY, size); } catch {}
    applySize();
  });
  const close = content.querySelector('[data-preferences-close]');
  trigger.addEventListener('click', () => {
    // Durante uma fase, os mesmos controles abrem sem abandonar ou recriar a partida.
    // Fora dos jogos, Ajustes é uma página de primeiro nível, com URL e histórico.
    if (doc.querySelector('#main > .games')?.hidden) {
      if (backup) backup.hidden = false;
      dialog.append(content); close.hidden = false;
      dialog.showModal(); close.focus();
    } else win.dispatchEvent(new win.CustomEvent('intuicao:navigate-main', { detail: 'config' }));
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    close.hidden = true; page.prepend(content);
    trigger.focus({ preventScroll: true });
  });
  win.addEventListener('storage', event => {
    if (event.key === INTERFACE_SIZE_KEY) { size = normalizeInterfaceSize(event.newValue); applySize(); }
  });
}
if (typeof document !== "undefined") initPreferencesDialog();
