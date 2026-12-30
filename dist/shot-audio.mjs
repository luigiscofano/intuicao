export const SHOT_AUDIO_KEY = "intuicao.shot-audio.v1";

export function createShotAudio(win = globalThis.window) {
  let storage;
  let enabled = false;
  let context;
  let previousShot;
  try {
    storage = win?.localStorage;
    enabled = storage?.getItem(SHOT_AUDIO_KEY) === "on";
  } catch {
    /* Sem armazenamento, a escolha vale só nesta visita. */
  }

  function stopPreviousShot() {
    previousShot?.stop();
    previousShot = null;
  }

  function apply(value, checkbox) {
    enabled = value;
    checkbox.checked = value;
    if (!enabled) stopPreviousShot();
  }

  function bind(checkbox) {
    apply(enabled, checkbox);
    checkbox.addEventListener("change", () => {
      apply(checkbox.checked, checkbox);
      try {
        storage?.setItem(SHOT_AUDIO_KEY, enabled ? "on" : "off");
      } catch {}
    });
    win?.addEventListener("storage", (event) => {
      if (event.key === SHOT_AUDIO_KEY || event.key === null) {
        apply(event.newValue === "on", checkbox);
      }
    });
  }

  async function play() {
    if (!enabled) return;
    try {
      // Crie e libere o contexto só no gesto de disparo, nunca ao abrir a página.
      context ??= new win.AudioContext();
      if (context.state === "suspended") await context.resume();
      if (!enabled || context.state !== "running") return;
      stopPreviousShot();
      const start = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      // Ataque e cauda curtos evitam estalos; disparos seguidos não empilham volume.
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(520, start);
      oscillator.frequency.exponentialRampToValueAtTime(780, start + 0.075);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.035, start + 0.012);
      gain.gain.linearRampToValueAtTime(0, start + 0.09);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
        if (previousShot === oscillator) previousShot = null;
      };
      oscillator.start(start);
      oscillator.stop(start + 0.095);
      previousShot = oscillator;
    } catch {
      /* Áudio é opcional e nunca deve impedir a jogada. */
    }
  }

  return { bind, play };
}

export const shotAudio = createShotAudio();
