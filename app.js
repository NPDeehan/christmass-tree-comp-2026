(() => {
  "use strict";

  const cfg = window.TREE_CONFIG || {};
  const DEMO = !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY;
  const VOTED_KEY = "tree-showdown-2026-voted";
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (id) => document.getElementById(id);
  const form = $("vote-form");
  const ballot = $("ballot");
  const thanks = $("thanks");
  const errorBox = $("error");
  const submitBtn = $("submit");

  /* ================= snow ================= */
  const snowCanvas = $("snow");
  const sctx = snowCanvas.getContext("2d");
  let flakes = [];

  function sizeSnow() {
    snowCanvas.width = innerWidth;
    snowCanvas.height = innerHeight;
    const count = Math.min(120, Math.floor(innerWidth / 10));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      r: Math.random() * 2.8 + 0.8,
      v: Math.random() * 0.8 + 0.4,
      d: Math.random() * Math.PI * 2,
    }));
  }
  function drawSnow() {
    sctx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
    sctx.fillStyle = "rgba(255,255,255,.85)";
    for (const f of flakes) {
      f.d += 0.01;
      f.y += f.v;
      f.x += Math.sin(f.d) * 0.4;
      if (f.y > snowCanvas.height + 5) { f.y = -5; f.x = Math.random() * snowCanvas.width; }
      sctx.beginPath();
      sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      sctx.fill();
    }
    requestAnimationFrame(drawSnow);
  }
  if (!REDUCED) {
    sizeSnow();
    addEventListener("resize", sizeSnow);
    drawSnow();
  }

  /* ================= confetti ================= */
  const cCanvas = $("confetti");
  const cctx = cCanvas.getContext("2d");
  const COLORS = ["#c8102e", "#f4c542", "#0f5b3a", "#ffffff", "#ff6b81", "#5ad1a0"];
  const EMOJI = ["🎄", "⭐", "🎁", "🔔", "❄️", "🍪", "🦌"];
  const MAX_BITS = 350;
  let bits = [];
  let confettiRunning = false;
  let lastT = 0;

  // Size the canvas only when the window changes, never per frame.
  function sizeConfetti() { cCanvas.width = innerWidth; cCanvas.height = innerHeight; }
  sizeConfetti();
  addEventListener("resize", sizeConfetti);

  // Render each emoji once to a small bitmap, then just stamp it with drawImage.
  const sprites = EMOJI.map((ch) => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const x = c.getContext("2d");
    x.font = "24px serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(ch, 16, 18);
    return c;
  });

  function burst(x, y, n) {
    n = Math.min(n, MAX_BITS - bits.length);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * 11 + 4;
      bits.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 6,
        w: Math.random() * 9 + 5,
        h: Math.random() * 6 + 3,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.4,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        sprite: Math.random() < 0.15 ? sprites[(Math.random() * sprites.length) | 0] : null,
      });
    }
    if (!confettiRunning) {
      confettiRunning = true;
      lastT = performance.now();
      requestAnimationFrame(tickConfetti);
    }
  }
  function tickConfetti(now) {
    // dt = 1 at 60fps; physics scale with real time so a slow frame doesn't mean slow motion.
    const dt = Math.min((now - lastT) / 16.67, 3);
    lastT = now;
    const H = cCanvas.height;
    cctx.setTransform(1, 0, 0, 1, 0, 0);
    cctx.clearRect(0, 0, cCanvas.width, H);

    let alive = 0;
    for (const b of bits) {
      b.vy += 0.35 * dt;
      b.vx *= Math.pow(0.99, dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
      if (b.y > H + 40) continue;
      bits[alive++] = b;
      const cos = Math.cos(b.rot), sin = Math.sin(b.rot);
      cctx.setTransform(cos, sin, -sin, cos, b.x, b.y);
      if (b.sprite) {
        cctx.drawImage(b.sprite, -16, -16);
      } else {
        cctx.fillStyle = b.color;
        cctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      }
    }
    bits.length = alive;
    cctx.setTransform(1, 0, 0, 1, 0, 0);

    if (alive) requestAnimationFrame(tickConfetti);
    else { confettiRunning = false; cctx.clearRect(0, 0, cCanvas.width, H); }
  }
  function celebrate() {
    if (REDUCED) return;
    const w = innerWidth, h = innerHeight;
    burst(w / 2, h / 2, 120);
    setTimeout(() => burst(w * 0.2, h * 0.6, 70), 200);
    setTimeout(() => burst(w * 0.8, h * 0.6, 70), 350);
    setTimeout(() => burst(w / 2, h * 0.3, 90), 700);
  }

  /* ================= selecting a tree ================= */
  form.addEventListener("change", (e) => {
    if (e.target.name !== "tree") return;
    const rect = e.target.closest(".card").getBoundingClientRect();
    if (!REDUCED) burst(rect.left + rect.width / 2, rect.top + rect.height / 3, 40);
    if (ballot.hidden) {
      ballot.hidden = false;
      setTimeout(() => ballot.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" }), 150);
    }
  });

  /* ================= full-screen viewer ================= */
  const viewer = $("viewer");
  const stage = $("v-stage");
  const vImg = $("v-img");
  let current = "A";

  function showTree(t) {
    current = t;
    const card = $("card-" + t);
    const img = card.querySelector(".frame img");
    setZoom(false);
    vImg.style.opacity = 0;
    vImg.onload = () => { vImg.style.opacity = 1; };
    vImg.src = img.src;
    vImg.alt = img.alt;
    if (vImg.complete) vImg.style.opacity = 1;
    $("v-badge").textContent = t;
    $("v-title").textContent = card.querySelector("h2").textContent;
    $("v-tag").textContent = card.querySelector(".tag").textContent;
    $("v-desc").textContent = card.querySelector(".desc").textContent;
    $("v-vote").textContent = `🗳️ Vote for Tree ${t}`;
  }
  const other = () => (current === "A" ? "B" : "A");

  function openViewer(t) {
    showTree(t);
    if (!viewer.open) viewer.showModal();
  }

  // Clicking a photo (or its "closer look" button) opens the viewer instead of picking the tree.
  form.querySelectorAll(".frame").forEach((frame) => {
    frame.addEventListener("click", (e) => {
      e.preventDefault();
      openViewer(frame.closest(".card").id.slice(-1));
    });
  });

  $("v-close").addEventListener("click", () => viewer.close());
  $("v-back").addEventListener("click", () => viewer.close());
  $("v-prev").addEventListener("click", () => showTree(other()));
  $("v-next").addEventListener("click", () => showTree(other()));
  viewer.addEventListener("click", (e) => {
    if (e.target !== viewer) return; // click on the dimmed backdrop closes
    const r = viewer.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) viewer.close();
  });
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); showTree(other()); }
  });

  $("v-vote").addEventListener("click", () => {
    const radio = form.querySelector(`input[name="tree"][value="${current}"]`);
    viewer.close();
    radio.checked = true;
    radio.dispatchEvent(new Event("change", { bubbles: true })); // same confetti + ballot as picking a card
  });

  // Zoom: tap/click toggles; when zoomed, drag (mouse) or scroll/swipe (touch) to look around.
  function setZoom(on, fx = 0.5, fy = 0.5) {
    stage.classList.toggle("zoomed", on);
    if (on) requestAnimationFrame(() => {
      stage.scrollLeft = fx * vImg.offsetWidth - stage.clientWidth / 2;
      stage.scrollTop = fy * vImg.offsetHeight - stage.clientHeight / 2;
    });
  }

  let drag = null; // { x, y, sl, st, moved, touch }
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".v-nav")) return;
    drag = { x: e.clientX, y: e.clientY, sl: stage.scrollLeft, st: stage.scrollTop, moved: false, touch: e.pointerType !== "mouse" };
    if (!drag.touch && stage.classList.contains("zoomed")) { stage.classList.add("dragging"); stage.setPointerCapture(e.pointerId); }
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) drag.moved = true;
    if (!drag.touch && stage.classList.contains("zoomed")) {
      stage.scrollLeft = drag.sl - dx;
      stage.scrollTop = drag.st - dy;
    }
  });
  stage.addEventListener("pointerup", (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    stage.classList.remove("dragging");
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    // swipe left/right (when not zoomed) flips to the other tree
    if (d.touch && !stage.classList.contains("zoomed") && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      showTree(other());
      d.moved = true;
    }
    stage.dataset.moved = d.moved ? "1" : "";
  });
  stage.addEventListener("pointercancel", () => { drag = null; stage.classList.remove("dragging"); });
  // Listen on the stage, not the image: while dragging, pointer capture retargets the click to the stage.
  stage.addEventListener("click", (e) => {
    if (e.target.closest(".v-nav")) return;
    if (stage.dataset.moved) { stage.dataset.moved = ""; return; } // that was a drag/swipe, not a tap
    if (stage.classList.contains("zoomed")) return setZoom(false);
    if (e.target !== vImg) return; // clicks on the dark area around the photo do nothing
    const r = vImg.getBoundingClientRect();
    setZoom(true, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });

  /* ================= submitting ================= */
  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
  }

  async function sendVote(vote) {
    if (DEMO) {
      console.info("[demo mode] vote not saved, would have sent:", vote);
      await new Promise((r) => setTimeout(r, 600));
      return;
    }
    const key = cfg.SUPABASE_ANON_KEY;
    const headers = {
      apikey: key,
      "Content-Type": "application/json",
      Prefer: "return=minimal", // we are not allowed to read rows back
    };
    // Legacy anon keys are JWTs and also go in Authorization; new sb_publishable_ keys don't.
    if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
    const res = await fetch(`${cfg.SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/votes`, {
      method: "POST",
      headers,
      body: JSON.stringify(vote),
    });
    if (!res.ok) throw new Error(`Save failed (${res.status})`);
  }

  function showThanks(tree) {
    form.hidden = true;
    document.querySelector(".hero").hidden = true;
    $("chosen").textContent = `You backed Tree ${tree}. Bold. Brave. Festive.`;
    thanks.hidden = false;
    window.scrollTo({ top: 0, behavior: "auto" });
    celebrate();
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorBox.hidden = true;

    const data = new FormData(form);
    if (data.get("website")) return; // honeypot tripped: silently ignore bots

    const tree = data.get("tree");
    const name = (data.get("name") || "").trim();
    const email = (data.get("email") || "").trim().toLowerCase();
    const comment = (data.get("comment") || "").trim();

    if (tree !== "A" && tree !== "B") return showError("Pick a tree first!");
    if (!name) return showError("Please tell us your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError("Please enter a valid email address.");
    if (!comment) return showError("Add a quick comment on why you chose it.");

    submitBtn.disabled = true;
    submitBtn.textContent = "Sealing your ballot…";
    try {
      await sendVote({ tree, name, email, comment });
      localStorage.setItem(VOTED_KEY, tree);
      showThanks(tree);
    } catch (err) {
      console.error(err);
      showError("The elves dropped your ballot. Please try again in a moment.");
      submitBtn.disabled = false;
      submitBtn.textContent = "Cast my vote!";
    }
  });

  $("again").addEventListener("click", celebrate);

  /* ================= already voted on this browser? ================= */
  const previous = localStorage.getItem(VOTED_KEY);
  if (previous) showThanks(previous);
})();
