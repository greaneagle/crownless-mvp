/* P17-22: which arrangement a menu gets by the room it has, and the keys and focus of the wide one.
 * One set of content: js/ui.js draws it, style.css places it by the stage's data-layout. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const $ = (selector) => document.querySelector(selector);

  // In CSS pixels of the stage; larger text needs more of them.
  const WIDE = { width: 1100, height: 600, text: 960 };
  const MIDDLE = { width: 820, height: 500, text: 760 };

  /** 'phone', 'middle' or 'wide', by the stage's size and the text's scale. */
  function layoutFor(width, height, scale = 1) {
    const fits = (m) => width >= m.width && height >= m.height && width / scale >= m.text;
    return fits(WIDE) ? 'wide' : fits(MIDDLE) ? 'middle' : 'phone';
  }

  const isWide = () => $('#stage')?.dataset.layout === 'wide';

  /** Measure the stage and mark it; returns whether the arrangement changed. */
  function measure(scale) {
    const stage = $('#stage');
    const now = layoutFor(stage.clientWidth, stage.clientHeight, scale);
    if (stage.dataset.layout === now) return false;
    stage.dataset.layout = now;
    return true;
  }

  const CONTROLS = 'button, summary, select, input, a[href], [tabindex="0"]';
  const seen = (e) => !e.disabled && e.getClientRects().length > 0;
  /** What a control is, so the same one is found again once its screen is drawn anew. */
  const nameOf = (e) => e.dataset.focus || e.id || `${e.tagName}|${e.getAttribute('aria-label') || e.textContent}`;

  /** Draw `box` anew, keeping the focused control and how far its lists were scrolled. */
  function keep(box, draw) {
    const at = document.activeElement;
    const name = at && at !== box && box.contains(at) ? nameOf(at) : null;
    const scrolled = [...box.querySelectorAll('[data-scroll]')].map((e) => [e.dataset.scroll, e.scrollTop]);
    draw();
    for (const [key, top] of scrolled) {
      const e = box.querySelector(`[data-scroll="${key}"]`);
      if (e) e.scrollTop = top;
    }
    if (!name || box.contains(document.activeElement)) return;
    [...box.querySelectorAll(CONTROLS)].find((e) => seen(e) && nameOf(e) === name)?.focus({ preventScroll: true });
  }

  /**
   * The nearest box in a direction, or -1. Straight on counts first; to the side costs more.
   * @param {{ left: number, right: number, top: number, bottom: number }} from @param {any[]} boxes
   */
  function nearest(from, boxes, way) {
    const across = way === 'left' || way === 'right';
    const sign = way === 'left' || way === 'up' ? -1 : 1;
    const mid = (b, x) => (x ? (b.left + b.right) / 2 : (b.top + b.bottom) / 2);
    let best = -1;
    let least = Number.POSITIVE_INFINITY;
    boxes.forEach((b, i) => {
      const on = (mid(b, across) - mid(from, across)) * sign;
      const [a0, a1, b0, b1] = across ? [from.top, from.bottom, b.top, b.bottom] : [from.left, from.right, b.left, b.right];
      const gap = Math.max(0, b0 - a1, a0 - b1); // 0 when they face each other
      if (on <= 1 || (across ? (sign > 0 ? b.left < from.right - 1 : b.right > from.left + 1) : sign > 0 ? b.top < from.bottom - 1 : b.bottom > from.top + 1)) return;
      const cost = on + gap * 4 + Math.abs(mid(b, !across) - mid(from, !across)) * 0.2;
      if (cost < least) [best, least] = [i, cost];
    });
    return best;
  }

  const WAYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  /** The arrow keys go from control to control on a wide menu. Returns whether the key was used. */
  function arrow(code) {
    const way = WAYS[code];
    const modal = $('#overlay:not(.hidden) .modal');
    if (!way || !modal || !isWide() || document.querySelector('dialog[open], #settingsPanel:not(.hidden), #helpPanel:not(.hidden)')) return false;
    const all = [...modal.querySelectorAll(CONTROLS)].filter(seen);
    if (!all.length) return false;
    const at = document.activeElement;
    let to = all.find((e) => e.matches('[aria-pressed="true"], [aria-current]')) || all[0];
    if (modal.contains(at) && at.matches(CONTROLS)) {
      const others = all.filter((e) => e !== at);
      const i = nearest(at.getBoundingClientRect(), others.map((e) => e.getBoundingClientRect()), way);
      if (i < 0) return true;
      to = others[i];
    }
    to.focus();
    to.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return true;
  }

  CL.wide = { layoutFor, isWide, measure, keep, nearest, arrow };
})(typeof window !== 'undefined' ? window : globalThis);
