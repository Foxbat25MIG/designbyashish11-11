/* Project (case study) page. The project is picked from the URL: /<slug>/ . Content: src/content/projects.json */
import { $, esc, md, url, routePath } from "../utils.js";
import { placeMedia } from "../media.js";
import { renderFooter, getLenis } from "../chrome.js";
import { initReveals } from "../reveals.js";

const kindOf = (m) => m.type || (/\.(mp4|webm|mov|m4v)$/i.test(m.src || "") ? "video" : "image");

export function renderProject(site, data) {
  const crumbHome = $("#crumbHome"), crumbWorks = $("#crumbWorks");
  if (crumbHome) crumbHome.href = url("");
  if (crumbWorks) crumbWorks.href = url("#works");

  const slug = (new URLSearchParams(location.search).get("slug") || routePath())
    .replace(/^\/+|\/+$/g, "")
    .replace(/\.html$/, "");
  const idx = data.projects.findIndex((p) => p.slug === slug);
  const page = $("#page");

  if (idx < 0) {
    document.title = "Page not found";
    $("#crumb").textContent = "404";
    page.innerHTML = '<div class="nf"><h1>404</h1><p>This page does not exist.</p><a class="pill" href="' + url("") + '">← Back to home</a></div>';
    renderFooter(site);
    return;
  }

  const p = data.projects[idx];
  const prev = data.projects[idx - 1];
  const next = data.projects[idx + 1];
  document.title = p.title + " - Projects";
  $("#crumb").textContent = p.title;

  const hasIntro = p.intro_title || p.intro_text || p.intro_video || p.intro_image;
  page.innerHTML =
    '<section class="p-head"><div class="p-title"><div id="logo"></div><h1>' + esc(p.title) + "</h1></div>" +
    (p.overview || p.study
      ? '<div class="p-over"><small>Overview</small>' + md(p.overview || "") +
        (p.study ? '<div class="pills p-pills"><a class="pill" href="' + esc(url(p.study.src)) + '" data-drawer>' + esc(p.study.label || "UX/UI Study") + "</a></div>" : "") +
        "</div>"
      : "") + "</section>" +
    ((p.top_images || []).length ? '<section class="p-top" id="top" style="--n:' + Math.min(2, p.top_images.length) + '"></section>' : "") +
    (p.about_text
      ? '<section class="about"><h2>About the project</h2><div class="body">' + md(p.about_text) + "</div></section>"
      : '<div style="height:clamp(60px,8vw,120px)"></div>') +
    (hasIntro
      ? '<section class="pax">' + (p.intro_title ? "<h2>" + esc(p.intro_title) + "</h2>" : "") + md(p.intro_text) + '<div class="pax-v"></div></section>'
      : "") +
    '<section class="shots" id="shots"></section>' +
    (p.study
      ? '<section class="p-study-end"><p>Want the thinking behind it?</p><div class="pills p-pills"><a class="pill" href="' + esc(url(p.study.src)) + '" data-drawer>' + esc(p.study.label || "UX/UI Study") + "</a></div></section>"
      : "");

  const logo = $("#logo");
  if (p.logo) {
    logo.style.display = "contents";
    placeMedia(logo, p.logo, "image", "");
    logo.firstChild.style.cssText = "width:clamp(48px,6vw,86px);aspect-ratio:1;background:none";
  } else logo.remove();

  (p.top_images || []).slice(0, 2).forEach((s) => placeMedia($("#top"), s, "image", p.title));

  const paxV = $(".pax-v");
  if (p.intro_video) placeMedia(paxV, p.intro_video, "video", p.intro_title);
  else if (p.intro_image) placeMedia(paxV, p.intro_image, "image", p.intro_title);
  else if (paxV) paxV.remove();

  (p.media || []).forEach((m, i) => {
    const t = kindOf(m);
    const heading = m.heading || m.caption;
    const fig = document.createElement("figure");
    fig.className = "shot" + (t === "image" ? " is-image" : "") + (t === "embed" ? " is-embed" : "");
    if (heading) {
      const h = document.createElement("h3");
      h.textContent = heading;
      fig.appendChild(h);
    }
    if (m.text) {
      const d = document.createElement("div");
      d.className = "shot-text";
      d.innerHTML = md(m.text);
      fig.appendChild(d);
    }
    if (m.study) {
      const key = "m" + i;
      const pills = document.createElement("div");
      pills.className = "pills p-pills shot-pills";
      pills.innerHTML = '<a class="pill" href="' + esc(url(m.study.src)) + '" data-drawer="' + key + '">' + esc(m.study.label || "UX/UI Study") + "</a>";
      fig.appendChild(pills);
      initStudyDrawer(m.study, key);
    }
    if (t === "embed") placeEmbed(fig, m, heading);
    else placeMedia(fig, m.src, t, heading);
    $("#shots").appendChild(fig);
  });

  if (p.study) initStudyDrawer(p.study);

  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() =>
    setTimeout(() => {
      try { initReveals(); } catch (e) { console.error(e); }
    }, 700)
  );

  renderFooter(
    site,
    '<div class="back-next">' +
      (prev ? '<a href="' + url(prev.slug + "/") + '">← PREVIOUS PROJECT</a>' : '<a href="' + url("") + '">← BACK TO HOME</a>') +
      (next ? '<a href="' + url(next.slug + "/") + '">NEXT PROJECT →</a>' : '<a href="' + url("") + '">HOME →</a>') +
      "</div>"
  );
}

/* Optional case study ("study" in projects.json): the pill opens it in a side window that slides in
   over the page, like scrolling a PDF inside the page (same pattern as the Steam page). */
function initStudyDrawer(study, key = "") {
  const src = url(study.src);
  const d = document.createElement("div");
  d.className = "drawer";
  d.id = "drawer" + key;
  d.hidden = true;
  d.innerHTML =
    '<div class="dr-scrim" data-close></div>' +
    '<aside class="dr-panel" role="dialog" aria-modal="true" aria-labelledby="drTitle">' +
    '<header class="dr-head"><small>' + esc(study.kind || "UX/UI study") + '</small><h2 id="drTitle">' + esc(study.title || study.label || "") + "</h2>" +
    '<span class="sp"></span><a href="' + esc(src) + '" target="_blank" rel="noopener">Open in new tab ↗</a>' +
    '<button type="button" data-close aria-label="Close">Close ✕</button></header>' +
    '<div class="dr-body"><div class="dr-load">LOADING…</div><iframe title="' + esc(study.kind || "UX/UI study") + '"></iframe></div></aside>';
  document.body.appendChild(d);
  const f = d.querySelector("iframe");
  const theme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
  let back = null, loaded = false;
  const open = () => {
    back = document.activeElement;
    if (!loaded) { f.src = src + (src.includes("?") ? "&" : "?") + "embed=1&theme=" + theme(); loaded = true; }
    else { try { f.contentWindow.postMessage({ dbaTheme: theme() }, "*"); } catch (e) { /* ignore */ } }
    d.hidden = false;
    document.documentElement.classList.add("dr-lock");
    const l = getLenis(); if (l) l.stop();
    requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("on")));
    setTimeout(() => d.querySelector("button[data-close]").focus(), 300);
  };
  const close = () => {
    d.classList.remove("on");
    document.documentElement.classList.remove("dr-lock");
    const l = getLenis(); if (l) l.start();
    setTimeout(() => { d.hidden = true; }, 600);
    if (back) back.focus({ preventScroll: true });
  };
  // Capture phase, so this runs before the page-transition handler (curtain.js skips handled clicks).
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("[data-drawer]");
    if (a && (a.dataset.drawer || "") === key && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.button) { e.preventDefault(); open(); }
    if (!d.hidden && e.target.closest && e.target.closest("[data-close]") && d.contains(e.target)) close();
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !d.hidden) close(); });
  f.addEventListener("load", () => { const l = d.querySelector(".dr-load"); if (l) l.style.display = "none"; });
}

/* A live page shown in the project ("type": "embed" in projects.json), set up like the NIO page:
   a bar with a hint and "Open full screen", the page in a rounded frame of a fixed shape, and the page's
   controls drawn here as site pills ("controls", "hold"), sent to the page with postMessage. */
function placeEmbed(fig, m, title) {
  const src = url(m.src);
  const bar = document.createElement("div");
  bar.className = "emb-bar";
  bar.innerHTML = '<span class="hint">' + esc(m.hint || "Live prototype") + '</span><div class="pills"><a class="pill" href="' + esc(src) + '" target="_blank" rel="noopener">Open full screen ↗</a></div>';
  const box = document.createElement("div");
  box.className = "media embed";
  box.style.aspectRatio = m.ratio || "16 / 9";
  box.innerHTML = '<div class="emb-load">LOADING…</div>';
  const f = document.createElement("iframe");
  f.title = title || "Interactive prototype";
  f.loading = "lazy";
  f.allow = "fullscreen";
  f.src = src + (src.includes("?") ? "&" : "?") + "embed=1";
  box.appendChild(f);
  // one card holds the bar, the live frame and its controls, so they read as one piece
  const card = document.createElement("div");
  card.className = "emb-card";
  card.appendChild(bar);
  card.appendChild(box);
  fig.appendChild(card);
  const send = (msg) => { try { f.contentWindow.postMessage(msg, "*"); } catch (e) { /* not ready */ } };
  // say hello until the page answers with its state (covers a slow or cached load), then hide "Loading"
  let answered = false, tries = 0;
  const hello = () => { if (answered || tries++ > 40) return; send({ dbaHello: 1 }); setTimeout(hello, 500); };
  f.addEventListener("load", () => { box.classList.add("ready"); hello(); });
  window.addEventListener("message", (e) => {
    if (e.source === f.contentWindow && e.data && e.data.dbaState) { answered = true; box.classList.add("ready"); }
  });
  if (!(m.controls || []).length && !m.hold) return;
  const ctl = document.createElement("div");
  ctl.className = "emb-ctl";
  ctl.innerHTML =
    (m.controls || []).map((c) =>
      '<div class="emb-grp" data-key="' + esc(c.key) + '"' + (c.lock_on ? ' data-lock="' + esc(c.lock_on) + '"' : "") + '><small>' + esc(c.label) + '</small><div class="pills">' +
      c.options.map((o) => '<button type="button" class="pill" data-v="' + esc(String(o.value)) + '">' + esc(o.label) + "</button>").join("") +
      "</div></div>").join("") +
    (m.hold ? '<button type="button" class="pill emb-hold">' + esc(m.hold) + "</button>" : "");
  card.appendChild(ctl);
  ctl.addEventListener("click", (e) => {
    const b = e.target.closest(".emb-grp button");
    if (b && !b.disabled) send({ dbaCtl: { key: b.closest(".emb-grp").dataset.key, value: b.dataset.v } });
  });
  const hold = ctl.querySelector(".emb-hold");
  if (hold) {
    const set = (on) => { hold.classList.toggle("on", on); send({ dbaHold: on }); };
    hold.addEventListener("pointerdown", (e) => { e.preventDefault(); hold.setPointerCapture(e.pointerId); set(true); });
    hold.addEventListener("contextmenu", (e) => e.preventDefault());
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) => hold.addEventListener(t, () => set(false)));
  }
  window.addEventListener("message", (e) => {
    const st = e.source === f.contentWindow && e.data && e.data.dbaState;
    if (!st) return;
    ctl.querySelectorAll(".emb-grp").forEach((g) => {
      const locked = g.dataset.lock && st[g.dataset.lock];
      g.querySelectorAll("button").forEach((b) => {
        b.classList.toggle("on", String(st[g.dataset.key]) === b.dataset.v);
        b.disabled = !!locked;
      });
    });
  });
}
