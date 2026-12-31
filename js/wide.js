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

  // P17-23: a phone held sideways is wider than 16:9. Its picture is as wide as it is, up to 21:9.
  const PHONE = { height: 500, most: 1260 };

  /** How many game pixels wide a screen of this many CSS pixels shows: 960, or more on a wide phone. */
  function viewFor(width, height) {
    if (!(height > 0) || height >= PHONE.height) return CL.W;
    const w = Math.min(PHONE.most, Math.round((CL.H * width) / height));
    return w > CL.W * 1.02 ? w : CL.W; // a hair wider is not worth another scale
  }

  /** Size the stage to the screen, inside its notches and rounded corners; returns the view's width. */
  function fitStage() {
    const shell = $('#shell');
    const stage = $('#stage');
    if (!shell || !stage || !root.getComputedStyle) return CL.view.w;
    const s = root.getComputedStyle(shell);
    const px = (v) => Number.parseFloat(v) || 0;
    const edge = px(root.getComputedStyle(stage).borderTopWidth) * 2;
    const w = shell.clientWidth - px(s.paddingLeft) - px(s.paddingRight) - edge;
    const h = shell.clientHeight - px(s.paddingTop) - px(s.paddingBottom) - edge;
    CL.view.w = viewFor(w, h);
    const filled = CL.view.w > CL.W;
    const k = Math.min(w / CL.view.w, h / CL.H);
    stage.dataset.view = filled ? 'wide' : '';
    stage.style.width = filled ? `${Math.round(CL.view.w * k) + edge}px` : '';
    stage.style.height = filled ? `${Math.round(CL.H * k) + edge}px` : '';
    return CL.view.w;
  }

  // P17-23: on a phone the bars of a page fold away as you scroll down it, and come back as you scroll a little up.
  const FOLD = { down: 24, up: 16, room: 90, rest: 250 };
  const scrolled = new WeakMap(); // the scrolling box: { top, turn: where it last turned, down }
  let restless = 0; // folding changes the page's height, which scrolls it: not the player's doing

  function fold(on) {
    const stage = $('#stage');
    if ((stage.dataset.folded === '1') === on) return;
    if (on) stage.dataset.folded = '1';
    else delete stage.dataset.folded;
    restless = performance.now() + FOLD.rest;
  }

  /** @param {any} e a scroll inside the menus */
  function onScroll(e) {
    const stage = $('#stage');
    const box = e.target;
    if (stage.dataset.sheet !== '1' || stage.dataset.layout !== 'phone' || !box.closest) return;
    const top = box.scrollTop;
    const was = scrolled.get(box) || { top: 0, turn: 0, down: true };
    scrolled.set(box, was);
    const down = top > was.top;
    if (down !== was.down || performance.now() < restless) Object.assign(was, { down, turn: performance.now() < restless ? top : was.top });
    was.top = top;
    if (performance.now() < restless) return;
    if (top <= 0) fold(false);
    else if (down && top - was.turn > FOLD.down && box.scrollHeight - box.clientHeight > FOLD.room && $('#tipCard')?.classList.contains('hidden') !== false) fold(true);
    else if (!down && was.turn - top > FOLD.up) fold(false);
  }

  /** Folded, with nothing left to scroll (the page was drawn again, shorter): the bars come back by themselves. */
  function settle() {
    if ($('#stage').dataset.folded !== '1' || performance.now() < restless) return;
    if (['#overlay > .modal', '#journalScreen', '#realmScreen'].every((s) => ($(s)?.scrollTop || 0) <= 0)) fold(false);
  }

  /** A row of tabs as a menu too: style.css shows one or the other. @param {HTMLElement} row @param {string} label */
  function tabMenu(row, label) {
    const menu = document.createElement('select');
    menu.className = 'tabMenu';
    menu.setAttribute('aria-label', label);
    const tabs = [...row.querySelectorAll('button')];
    tabs.forEach((b, i) => {
      const o = new Option(b.textContent || '', String(i), false, b.classList.contains('active') || b.classList.contains('on'));
      o.disabled = b.disabled;
      menu.add(o);
    });
    menu.onchange = () => tabs[Number(menu.value)].click();
    row.prepend(menu);
    row.classList.add('hasMenu');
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

  CL.wide = { fold, settle, onScroll, tabMenu, viewFor, fitStage, layoutFor, isWide, measure, keep, nearest, arrow };
})(typeof window !== 'undefined' ? window : globalThis);
