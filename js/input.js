const KEY_DIR = {
  ArrowUp: "n",
  ArrowDown: "s",
  ArrowLeft: "w",
  ArrowRight: "e",
  w: "n",
  W: "n",
  a: "w",
  A: "w",
  s: "s",
  S: "s",
  d: "e",
  D: "e",
};

export function createInput(target, onMove) {
  let lockedUntil = 0;
  let touchStart = null;
  const cooldown = 110;

  function emit(dir) {
    const now = performance.now();
    if (now < lockedUntil) return;
    lockedUntil = now + cooldown;
    onMove(dir);
  }

  function onKey(e) {
    const dir = KEY_DIR[e.key];
    if (!dir) return;
    e.preventDefault();
    if (e.repeat) return;
    emit(dir);
  }

  function onTouchStart(e) {
    if (e.touches.length !== 1) return;
    if (e.target.closest("button")) return;
    const t = e.touches[0];
    touchStart = { x: t.clientX, y: t.clientY, t: performance.now() };
  }

  function onTouchMove(e) {
    if (touchStart) e.preventDefault();
  }

  function onTouchEnd(e) {
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    const dt = performance.now() - touchStart.t;
    touchStart = null;
    if (dt > 700) return;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) emit(dx > 0 ? "e" : "w");
    else emit(dy > 0 ? "s" : "n");
  }

  window.addEventListener("keydown", onKey, { passive: false });
  target.addEventListener("touchstart", onTouchStart, { passive: true });
  target.addEventListener("touchmove", onTouchMove, { passive: false });
  target.addEventListener("touchend", onTouchEnd, { passive: true });

  return {
    emit,
    destroy() {
      window.removeEventListener("keydown", onKey);
      target.removeEventListener("touchstart", onTouchStart);
      target.removeEventListener("touchmove", onTouchMove);
      target.removeEventListener("touchend", onTouchEnd);
    },
  };
}
