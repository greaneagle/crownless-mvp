/* Magnify the full game view without changing world coordinates or hit testing. */
(function (root) {
  'use strict';
  function bind() {
    const doc = root.document;
    const stage = doc.querySelector('#stage');
    const shell = doc.querySelector('#shell');
    const out = doc.querySelector('#stonebridge-zoom-out');
    const fit = doc.querySelector('#stonebridge-zoom-fit');
    const zoomIn = doc.querySelector('#stonebridge-zoom-in');
    const pan = doc.querySelector('#stonebridge-pan');
    const surface = doc.querySelector('#stonebridge-pan-surface');
    const steps = [.75, 1, 1.25, 1.50, 1.75, 2, 2.25, 2.5];
    let index = 1;
    let x = 0;
    let y = 0;
    let dragging = null;

    function bounds() {
      const z = steps[index];
      return {
        x: Math.max(0, (stage.offsetWidth * z - shell.clientWidth) / 2),
        y: Math.max(0, (stage.offsetHeight * z - shell.clientHeight) / 2)
      };
    }

    function paint() {
      const limit = bounds();
      x = Math.max(-limit.x, Math.min(limit.x, x));
      y = Math.max(-limit.y, Math.min(limit.y, y));
      stage.style.transform = `translate(${x}px,${y}px) scale(${steps[index]})`;
      pan.disabled = !limit.x && !limit.y;
      if (pan.disabled) setPan(false);
    }

    function setPan(active) {
      surface.hidden = !active;
      pan.setAttribute('aria-pressed', String(active));
      if (!active && dragging) finish();
    }

    function finish() {
      if (!dragging) return;
      const { id } = dragging;
      dragging = null;
      surface.classList.remove('dragging');
      if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
    }

    function refresh() {
      paint();
      fit.textContent = `${Math.round(steps[index] * 100)}%`;
      out.disabled = index === 0;
      zoomIn.disabled = index === steps.length - 1;
      root.Crownless.render.fit();
    }

    function step(delta) {
      const next = index + delta;
      if (!steps[next]) return;
      const ratio = steps[next] / steps[index];
      x *= ratio;
      y *= ratio;
      index = next;
      refresh();
    }

    out.addEventListener('click', () => step(-1));
    zoomIn.addEventListener('click', () => step(1));
    fit.addEventListener('click', () => {
      index = 1;
      x = y = 0;
      refresh();
    });
    pan.addEventListener('click', () => setPan(surface.hidden));
    surface.addEventListener('pointerdown', (event) => {
      if (dragging || event.button > 0) return;
      dragging = { id: event.pointerId, px: event.clientX, py: event.clientY, x, y };
      surface.setPointerCapture(event.pointerId);
      surface.classList.add('dragging');
    });
    surface.addEventListener('pointermove', (event) => {
      if (event.pointerId !== dragging?.id) return;
      x = dragging.x + event.clientX - dragging.px;
      y = dragging.y + event.clientY - dragging.py;
      paint();
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      surface.addEventListener(event, finish);
    }
    pan.addEventListener('keydown', (event) => {
      const offsets = { ArrowUp: [0, 60], ArrowDown: [0, -60], ArrowLeft: [60, 0], ArrowRight: [-60, 0] };
      const offset = offsets[event.key];
      if (!offset) return;
      event.preventDefault();
      x += offset[0];
      y += offset[1];
      paint();
    });
    root.addEventListener('resize', refresh);
    refresh();
  }

  root.bindStonebridgeZoom = bind;
})(window);
