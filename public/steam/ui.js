// Steam redesign UI toolkit behaviour: edge glint tracking, click ripples, and button state morphs.
(function () {
  var FX = '.pb,.ghost,.ico,.seg button,.hb,.tabs a';
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.addEventListener('pointermove', function (e) {
    var b = e.target.closest && e.target.closest(FX); if (!b) return;
    var r = b.getBoundingClientRect();
    b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest(FX);
    if (!b || calm || b.classList.contains('pb-green')) return;
    var add = function (cls, d) { setTimeout(function () { if (!b.isConnected) return; var s = document.createElement('span'); s.className = 'rp ' + cls; b.appendChild(s); s.addEventListener('animationend', function () { s.remove(); }); }, d); };
    if (b.classList.contains('pb')) { add('big', 0); add('big', 140); } else add('small', 0);
  });
  // Tooltip: one floating label for every [data-tip]; '|' starts a new line, '*text*' is bold.
  var tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'tooltip');
  var show = function (el) {
    var t = el.getAttribute('data-tip'); if (!t) return;
    if (!tip.isConnected) document.body.appendChild(tip);
    tip.innerHTML = t.split('|').map(function (l) { return l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*(.+?)\*/g, '<b>$1</b>').replace(/_(.+?)_/g, '<i>$1</i>'); }).join('\n');
    var r = el.getBoundingClientRect(); tip.style.left = (r.left + r.width / 2) + 'px'; tip.style.top = r.top + 'px';
    tip.classList.add('on');
  };
  var hide = function () { tip.classList.remove('on'); };
  document.addEventListener('pointerover', function (e) { var el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el); else hide(); });
  document.addEventListener('focusin', function (e) { var el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(el); else hide(); });
  document.addEventListener('scroll', hide, true);
  // Menus and panels. UI.menu(anchor, items) builds a dropdown; UI.panel(anchor, el) opens a prebuilt panel.
  // items: { label, act, k (hint), dot (colour), checked, warn } or { sep: true } or { head: html } or { label, group: true }
  var open = null;
  var calmNow = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var fold = function (el, done) { if (calmNow()) { done(); return; } el.classList.add('closing'); clearTimeout(el._ct); el._ct = setTimeout(function () { el.classList.remove('closing'); done(); }, 260); };
  var close = function (refocus) { if (!open) return; var o = open; open = o.parent || null; if (o.prebuilt) fold(o.el, function () { o.el.hidden = true; }); else fold(o.el, function () { o.el.remove(); }); if (o.anchor) { o.anchor.setAttribute('aria-expanded', 'false'); if (refocus && o.anchor.isConnected) o.anchor.focus({ preventScroll: true }); } };
  var closeAll = function () { while (open) close(false); };
  var place = function (el, anchor, align) {
    var r = anchor.getBoundingClientRect(), w = el.offsetWidth, x = align === 'left' ? r.left : r.right - w;
    el.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px'; el.style.top = (r.bottom + 8) + 'px';
  };
  var items = function (el) { return [].slice.call(el.querySelectorAll('.mi,[data-mi]')); };
  var keys = function (e) {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    var list = items(open.el); if (!list.length) return; e.preventDefault();
    var i = list.indexOf(document.activeElement); i = e.key === 'ArrowDown' ? (i + 1) % list.length : (i <= 0 ? list.length - 1 : i - 1); list[i].focus();
  };
  document.addEventListener('keydown', keys);
  document.addEventListener('pointerdown', function (e) { while (open && !open.el.contains(e.target) && !(open.anchor && open.anchor.contains(e.target))) close(false); }, true);
  window.addEventListener('resize', function () { if (!document.documentElement.classList.contains('is-shot')) closeAll(); });
  document.addEventListener('scroll', function (e) { if (open && !open.el.contains(e.target) && !(open.parent && open.parent.el.contains(e.target))) closeAll(); }, true);
  var build = function (list) {
    var m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
    list.forEach(function (it) {
      if (it.sep) { var s = document.createElement('div'); s.className = 'msep'; m.appendChild(s); return; }
      if (it.head) { var h = document.createElement('div'); h.className = 'mhead'; h.innerHTML = it.head; m.appendChild(h); return; }
      if (it.group) { var g = document.createElement('div'); g.className = 'mlbl'; g.textContent = it.label; m.appendChild(g); return; }
      var b = document.createElement('button'); b.type = 'button'; b.className = 'mi' + (it.warn ? ' warn' : '');
      b.setAttribute('role', it.checked != null ? 'menuitemradio' : 'menuitem'); if (it.checked != null) b.setAttribute('aria-checked', String(!!it.checked));
      if (it.icon && window.PX) { var ic = document.createElement('span'); ic.style.cssText = 'display:flex;color:var(--text-3)'; ic.innerHTML = PX(it.icon, 16); b.appendChild(ic); }
      if (it.dot) { var d = document.createElement('span'); d.className = 'dot'; d.style.background = it.dot; b.appendChild(d); }
      var t = document.createElement('span'); t.textContent = it.label; b.appendChild(t);
      if (it.k) { var k = document.createElement('span'); k.className = 'k'; k.textContent = it.k; b.appendChild(k); }
      b.addEventListener('click', function () { close(true); if (it.act) it.act(); });
      m.appendChild(b);
    });
    [].forEach.call(m.children, function (c, i) { c.style.setProperty('--n', i); });
    return m;
  };
  var toastEl = null, toastT = 0;
  window.UI = window.UI || {};
  UI.menu = function (anchor, list, align) {
    if (open && open.anchor === anchor) { close(false); return; }
    var parent = open && open.el.contains(anchor) ? open : null; if (!parent) closeAll();
    var m = build(list); document.body.appendChild(m); place(m, anchor, align); open = { el: m, anchor: anchor, parent: parent };
    anchor.setAttribute('aria-expanded', 'true'); var f = items(m)[0]; if (f) f.focus({ preventScroll: true });
  };
  UI.panel = function (anchor, el, align) {
    var again = open && open.anchor === anchor; closeAll(); if (again) return;
    clearTimeout(el._ct); el.classList.remove('closing'); el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; [].forEach.call(el.children, function (c, i) { c.style.setProperty('--n', Math.min(i, 12)); }); place(el, anchor, align); open = { el: el, anchor: anchor, prebuilt: true }; anchor.setAttribute('aria-expanded', 'true');
  };
  // Dialog: UI.modal({ title, html, actions: [{ label, primary, act }] }) returns { close, set }
  UI.modal = function (o) {
    closeAll();
    var back = document.activeElement, s = document.createElement('div'); s.className = 'scrim';
    var d = document.createElement('div'); d.className = 'modal'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    s.appendChild(d); document.body.appendChild(s);
    var ctl = {
      close: function () { d.classList.add('closing'); setTimeout(function () { s.classList.add('out'); }, 120); setTimeout(function () { s.remove(); }, 300); document.removeEventListener('keydown', esc, true); if (back && back.focus) back.focus({ preventScroll: true }); },
      set: function (p) {
        d.style.animation = 'none'; void d.offsetWidth; d.style.animation = '';
        d.setAttribute('aria-label', p.title || '');
        d.innerHTML = '<div class="modal-b">' + (p.title ? '<h2>' + p.title + '</h2>' : '') + (p.html || '') + (p.actions ? '<div class="act" style="justify-content:flex-end;margin-top:var(--s2)"></div>' : '') + '</div>';
        var row = d.querySelector('.act');
        (p.actions || []).forEach(function (a) { var b = document.createElement('button'); b.type = 'button'; b.className = a.primary ? 'pb pb-blue' : 'ghost md'; b.innerHTML = a.primary ? '<span class="pb-l">' + a.label + '</span>' : a.label; if (a.primary && a.id) b.id = a.id; b.addEventListener('click', function () { a.act ? a.act(ctl, b) : ctl.close(); }); row.appendChild(b); });
        [].forEach.call(d.firstChild.children, function (c, i) { c.style.setProperty('--n', i); });
        var f = d.querySelector('.pb, button, input'); if (f) f.focus({ preventScroll: true });
      }
    };
    var esc = function (e) { if (e.key === 'Escape') { e.stopPropagation(); ctl.close(); } };
    document.addEventListener('keydown', esc, true);
    s.addEventListener('pointerdown', function (e) { if (e.target === s) ctl.close(); });
    ctl.set(o); return ctl;
  };
  UI.close = function (refocus) { closeAll(); };
  UI.toast = function (msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  };
  // links and buttons that only exist in the full Steam app say so instead of doing nothing
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-toast]'); if (!a) return; e.preventDefault(); UI.toast(a.getAttribute('data-toast')); });
  // Morph: call UI.snap(root) before a re-render and UI.morph(root) after it.
  // A button that keeps its data-k but changes data-st grows or shrinks to its new width,
  // fades its colour across and slides its new label in.
  var EASE = 'cubic-bezier(.16,1,.3,1)';
  Object.assign(window.UI, {
    snap: function (root) {
      var m = {};
      root.querySelectorAll('[data-k]').forEach(function (el) { var k = el.dataset.k; (m[k] = m[k] || []).push({ st: el.dataset.st, w: el.getBoundingClientRect().width, bg: getComputedStyle(el).backgroundColor, sh: getComputedStyle(el).boxShadow }); });
      root.querySelectorAll('[data-m]').forEach(function (el) { var r = el.getBoundingClientRect(); m['m:' + el.dataset.m] = { w: r.width, h: r.height, o: getComputedStyle(el).strokeDasharray, bv: getComputedStyle(el).getPropertyValue('--bv') }; });
      return m;
    },
    morph: function (root, m) {
      if (!m) return; var seen = {};
      if (!calm) root.querySelectorAll('[data-m]').forEach(function (el) {
        var o = m['m:' + el.dataset.m]; if (!o || !el.animate) return; var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        if (el.classList.contains('blk')) { var nb = cs.getPropertyValue('--bv'); if (o.bv && nb && o.bv !== nb) el.animate([{ '--bv': o.bv }, { '--bv': nb }], { duration: 600, easing: EASE }); return; }
        if (el instanceof SVGElement) { if (o.o && o.o !== cs.strokeDasharray) el.animate([{ strokeDasharray: o.o }, { strokeDasharray: cs.strokeDasharray }], { duration: 600, easing: EASE }); return; }
        if (Math.abs(o.w - r.width) > .5 || Math.abs(o.h - r.height) > .5) el.animate([{ width: o.w + 'px', height: o.h + 'px' }, { width: r.width + 'px', height: r.height + 'px' }], { duration: 600, easing: EASE });
      });
      root.querySelectorAll('[data-k]').forEach(function (el) {
        var k = el.dataset.k, i = seen[k] = (seen[k] || 0); seen[k]++;
        var o = (m[k] || [])[i]; if (!o || o.st === el.dataset.st || calm || !el.animate) return;
        var cs = getComputedStyle(el), w = el.getBoundingClientRect().width;
        el.animate([{ width: o.w + 'px', backgroundColor: o.bg, boxShadow: o.sh }, { width: w + 'px', backgroundColor: cs.backgroundColor, boxShadow: cs.boxShadow }], { duration: 520, easing: EASE });
        el.querySelectorAll('.pb-l,.pb-s').forEach(function (l, j) { l.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 80 + j * 40, easing: EASE, fill: 'backwards' }); });
      });
    }
  });
})();
