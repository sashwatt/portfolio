// Dai: a little Kathmandu local who lives at the bottom of the screen.
// Drag him or use ← → to walk, W or double-tap to jump, hold him to dance, tap him to chat.
// He collects the momos that turn up, some on the ground and some floating (jump for those).
(function () {
  const dai = document.getElementById("dai");
  if (!dai) return;
  const bubble = document.getElementById("daiBubble");
  const W = () => window.innerWidth;
  const SIZE = 40;
  const SPEED = 190;          // px/s with the keyboard
  const DRAG_SPEED = 280;     // px/s when following a drag
  const JUMP_V = 340;         // px/s upward at take-off
  const GRAVITY = 1150;       // px/s²

  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  let x = Math.min(56, W() - SIZE - 8);
  let y = 0, vy = 0;          // height above the ground while jumping
  let target = null;          // x to walk to while dragging
  let dir = 0;                // -1, 0, 1 from the keyboard
  let facing = 1;
  let lastMove = performance.now();
  let momos = store.get("dai-momos", 0);
  let momo = null;            // { el, x, born, high }

  // ---------- speech bubble ----------
  let bubbleT, lastSaid = 0;
  function say(text, sub, ms = 2000) {
    bubble.textContent = text;
    if (sub) {
      const s = document.createElement("small");
      s.textContent = sub;
      bubble.appendChild(s);
    }
    dai.classList.add("talking");
    lastSaid = performance.now();
    clearTimeout(bubbleT);
    bubbleT = setTimeout(() => dai.classList.remove("talking"), ms);
  }
  const quiet = (ms) => performance.now() - lastSaid > ms;

  // ---------- states ----------
  const STATES = ["walking", "idle", "waving", "dancing"];
  function setState(name) {
    for (const s of STATES) dai.classList.toggle(s, s === name);
  }
  const busy = () => dai.classList.contains("waving") || dai.classList.contains("dancing");

  // tapping him cycles through things he likes to say
  const PHRASES = [
    ["Namaste! 🙏"],
    ["K cha?", "How's it going?"],
    ["Khana khanu bhayo?", "Have you eaten?"],
    ["Dal bhat power, 24 hour!"],
    ["Double-tap me to jump"],
    ["Chiya khane?", "Fancy some tea?"],
    ["Hold me, I'll dance"],
    ["Ramro cha!", "Looking good!"],
  ];
  let phraseI = 0;
  function chat() {
    lastMove = performance.now();
    setState("waving");
    const [t, sub] = PHRASES[phraseI++ % PHRASES.length];
    say(t, sub);
    setTimeout(() => { if (dai.classList.contains("waving")) setState(""); }, 1400);
  }

  function dance(text = "Resham firiri 🎶", sub) {
    lastMove = performance.now();
    setState("dancing");
    say(text, sub, 2600);
    setTimeout(() => { if (dai.classList.contains("dancing")) setState(""); }, 2600);
  }

  function jump() {
    if (y > 0.5) return;
    vy = JUMP_V;
    lastMove = performance.now();
    if (busy()) setState("");
  }

  // ---------- keyboard ----------
  const held = new Set();
  const keyDir = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
  const typing = (e) => e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return;
    if (e.key === "w" || e.key === "W" || (e.key === "ArrowUp" && e.target === dai)) {
      if (e.key === "ArrowUp") e.preventDefault();
      jump();
      return;
    }
    if (!(e.key in keyDir)) return;
    held.add(keyDir[e.key]);
    dir = keyDir[e.key];
    target = null;
  });
  window.addEventListener("keyup", (e) => {
    if (!(e.key in keyDir)) return;
    held.delete(keyDir[e.key]);
    dir = held.size ? [...held].pop() : 0;
  });
  window.addEventListener("blur", () => { held.clear(); dir = 0; });

  // ---------- drag / tap / double-tap / hold ----------
  let downX = 0, dragging = false, moved = false;
  let holdT, held2Dance = false, lastTap = 0, tapT;
  dai.addEventListener("pointerdown", (e) => {
    dragging = true; moved = false; held2Dance = false; downX = e.clientX;
    dai.setPointerCapture(e.pointerId);
    dai.classList.add("held");
    clearTimeout(holdT);
    holdT = setTimeout(() => { if (dragging && !moved) { held2Dance = true; dance(); } }, 650);
  });
  dai.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    if (Math.abs(e.clientX - downX) > 4) { moved = true; clearTimeout(holdT); }
    if (moved) target = e.clientX - SIZE / 2;
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    clearTimeout(holdT);
    dai.classList.remove("held");
    if (moved || held2Dance) return;
    target = null;
    const now = performance.now();
    if (now - lastTap < 300) {           // double-tap: jump
      clearTimeout(tapT);
      lastTap = 0;
      jump();
    } else {                             // single tap: chat (after a beat, in case a second tap follows)
      lastTap = now;
      tapT = setTimeout(chat, 260);
    }
  };
  dai.addEventListener("pointerup", release);
  dai.addEventListener("pointercancel", release);
  dai.addEventListener("dblclick", (e) => e.preventDefault());
  dai.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); chat(); } });

  // ---------- he turns to look at your cursor when it's near him ----------
  let lookX = null;
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const near = e.clientY > window.innerHeight * 0.6 && Math.abs(e.clientX - (x + SIZE / 2)) < 280;
    lookX = near ? e.clientX : null;
  }, { passive: true });

  // ---------- momos ----------
  function spawnMomo() {
    if (momo || document.hidden) return;
    const high = Math.random() < 0.4;
    const el = document.createElement("div");
    el.className = "momo" + (high ? " high" : "");
    el.setAttribute("aria-hidden", "true");
    el.innerHTML =
      '<svg viewBox="0 0 22 16"><path class="steam" d="M8 3 q-1.5 -1.5 0 -3 M13 3 q1.5 -1.5 0 -3"/>' +
      '<path class="dough" d="M2 14 Q1.5 6.5 11 4.5 Q20.5 6.5 20 14 Z"/>' +
      '<path class="pleat" d="M11 4.5 L7.5 8.5 M11 4.5 L11 9 M11 4.5 L14.5 8.5"/></svg>';
    let mx;
    do { mx = 30 + Math.random() * (W() - 90); } while (Math.abs(mx - x) < 140 && W() > 400);
    el.style.transform = `translateX(${mx}px)`;
    document.body.appendChild(el);
    momo = { el, x: mx, born: performance.now(), high };
    if (high && !store.get("dai-jump-hint", false) && quiet(1500)) {
      say("A flying momo!", window.matchMedia("(hover: hover)").matches ? "Press W or double-click me to jump" : "Double-tap me to jump", 3600);
      store.set("dai-jump-hint", true);
    }
  }
  function eatMomo() {
    const el = momo.el;
    momo = null;
    momos += 1;
    store.set("dai-momos", momos);
    el.classList.add("eaten");
    setTimeout(() => el.remove(), 500);
    if (momos % 5 === 0) setTimeout(() => dance(`${momos} momos! 🎉`, "Ramailo bhayo!"), y > 1 ? 450 : 0);
    else say(momos === 1 ? "Momo! +1" : `Momo! ${momos} so far`);
  }
  function scheduleMomo(delay) {
    setTimeout(() => { spawnMomo(); scheduleMomo(12000 + Math.random() * 10000); }, delay);
  }
  scheduleMomo(6000);

  // on touch screens he fades back while you scroll, so he never covers what you're reading
  if (window.matchMedia("(hover: none)").matches) {
    let shyT;
    window.addEventListener("scroll", () => {
      dai.classList.add("shy");
      clearTimeout(shyT);
      shyT = setTimeout(() => dai.classList.remove("shy"), 900);
    }, { passive: true });
  }

  // scrolling too fast makes him wobble
  let lastY = window.scrollY, lastT = performance.now(), lastWobble = 0;
  window.addEventListener("scroll", () => {
    const now = performance.now();
    const v = Math.abs(window.scrollY - lastY) / Math.max(1, now - lastT);
    lastY = window.scrollY; lastT = now;
    if (v > 7 && now - lastWobble > 20000) {
      lastWobble = now;
      dai.classList.remove("wobble"); void dai.offsetWidth; dai.classList.add("wobble");
    }
  }, { passive: true });

  // ---------- loop ----------
  let prev = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    let v = 0;
    if (dir) v = dir * SPEED;
    else if (target !== null) {
      const d = target - x;
      if (Math.abs(d) < 2) { if (!dragging) target = null; }
      else v = Math.sign(d) * Math.min(DRAG_SPEED, Math.abs(d) * 8);
    }

    // jumping
    if (y > 0 || vy > 0) {
      vy -= GRAVITY * dt;
      y = Math.max(0, y + vy * dt);
      if (y === 0) { vy = 0; dai.classList.remove("airborne"); dai.classList.add("land"); setTimeout(() => dai.classList.remove("land"), 180); }
      else dai.classList.add("airborne");
    }

    if (v) {
      if (dai.classList.contains("dancing")) setState("");
      x = Math.max(6, Math.min(W() - SIZE - 6, x + v * dt));
      facing = v > 0 ? 1 : -1;
      lastMove = now;
      if (!dai.classList.contains("walking")) setState("walking");
    } else {
      if (dai.classList.contains("walking")) setState("");
      if (lookX !== null && !busy()) facing = lookX >= x + SIZE / 2 ? 1 : -1;
      if (!busy() && y === 0 && now - lastMove > 7000 && !dai.classList.contains("idle")) {
        setState("idle"); // a cup of chiya while he waits
      }
    }
    dai.style.transform = `translate(${x.toFixed(1)}px, ${(-y).toFixed(1)}px)`;
    if (dai.classList.contains("talking")) {
      // keep the speech bubble inside the window
      const bw = bubble.offsetWidth, mid = x + SIZE / 2;
      const left = Math.max(8, Math.min(W() - 8 - bw, mid - bw / 2));
      bubble.style.setProperty("--bx", `${(left - (mid - bw / 2)).toFixed(1)}px`);
    }
    dai.style.setProperty("--face", facing);
    dai.style.setProperty("--lift", y.toFixed(1));

    if (momo) {
      const close = Math.abs(x + SIZE / 2 - (momo.x + 11)) < 20;
      const reach = momo.high ? y > 28 : y < 14;
      if (close && reach) eatMomo();
      else if (now - momo.born > 30000) { const el = momo.el; momo = null; el.classList.add("gone"); setTimeout(() => el.remove(), 600); }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.addEventListener("resize", () => { x = Math.max(6, Math.min(W() - SIZE - 6, x)); });

  // first visit only: a small hint
  if (!store.get("dai-met", false)) {
    setTimeout(() => {
      say("Namaste! 🙏", window.matchMedia("(hover: hover)").matches ? "Drag me, or use ← →" : "Drag me around", 4200);
      store.set("dai-met", true);
    }, 2600);
  }
})();
