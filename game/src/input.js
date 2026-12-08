/** Keyboard and mobile touch controls. */
export const ACTION_START = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas, touchRoot) {
  const keys = new Set();
  let actions = 0;
  let plunger = 0;
  const hold = { left: false, right: false, plunger: false };

  function onKey(e, down) {
    const k = e.code;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'KeyA', 'KeyD', 'KeyZ', 'Slash', 'Enter', 'KeyP', 'KeyM', 'KeyS'].includes(k)) {
      e.preventDefault();
    }
    if (down) keys.add(k); else keys.delete(k);
    if (down && (k === 'Space' || k === 'Enter')) actions |= ACTION_START;
    if (down && k === 'KeyP') actions |= ACTION_PAUSE;
    if (down && k === 'KeyM') actions |= ACTION_MUTE;
  }

  window.addEventListener('keydown', (e) => onKey(e, true), { passive: false });
  window.addEventListener('keyup', (e) => onKey(e, false), { passive: false });
  canvas.addEventListener('pointerdown', () => { actions |= ACTION_START; });

  if (touchRoot) {
    const bind = (el, which) => {
      const set = (v) => { hold[which] = v; };
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        set(true);
        actions |= ACTION_START;
      }, { passive: false });
      const off = (e) => { e.preventDefault(); set(false); };
      el.addEventListener('pointerup', off, { passive: false });
      el.addEventListener('pointercancel', () => set(false));
      el.addEventListener('lostpointercapture', () => set(false));
    };
    touchRoot.querySelectorAll('[data-flip="left"]').forEach((el) => bind(el, 'left'));
    touchRoot.querySelectorAll('[data-flip="right"]').forEach((el) => bind(el, 'right'));
    touchRoot.querySelectorAll('[data-plunger]').forEach((el) => bind(el, 'plunger'));
  }

  return {
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    sample() {
      const left = hold.left || keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('KeyZ');
      const right = hold.right || keys.has('ArrowRight') || keys.has('KeyD') || keys.has('Slash');
      const holding = hold.plunger || keys.has('ArrowDown') || keys.has('KeyS');
      let released = 0;
      if (holding) plunger = Math.min(1, plunger + 0.035);
      else if (plunger > 0.05) {
        released = plunger;
        plunger = 0;
      } else {
        plunger = 0;
      }
      return {
        left,
        right,
        plungerCharge: holding ? plunger : 0,
        plungerRelease: released,
      };
    },
  };
}
