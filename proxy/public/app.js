// Gecko Lens landing page: install links, the example verdict switcher, and the motion layer (Motion, motion.dev).
(() => {
  const STORE = "solanadappstore://details?id=app.geckolens";
  const isAndroid = /Android/i.test(navigator.userAgent);
  const M = window.Motion;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const narrow = matchMedia("(max-width: 980px)").matches;
  const EASE = [0.23, 1, 0.32, 1];
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  window.__glReady = true;
  if (!M) document.documentElement.classList.add("no-motion");

  // Install buttons: on Android open the dApp Store; if nothing takes over the screen, offer the APK.
  // Elsewhere the custom scheme does nothing, so the buttons scroll to the QR code instead (their href).
  const toast = $("#toast");
  if (isAndroid) {
    for (const a of $$("[data-install]")) {
      a.href = STORE;
      a.addEventListener("click", () => {
        const t = setTimeout(() => {
          if (document.visibilityState === "visible") toast.hidden = false;
        }, 1600);
        document.addEventListener("visibilitychange", () => clearTimeout(t), {
          once: true,
        });
      });
    }
  }

  // How it works: the section is pinned and its scroll position picks the step.
  // Plain class toggles + CSS transitions, so a fast scroll retargets instead of queueing.
  const story = $(".story");
  if (story) {
    document.documentElement.classList.add("story-on");
    const beats = $$(".beat", story);
    const screens = $$(".scr", story);
    const dots = $$(".story-dots li", story);
    const checks = $$(".checks li", story);
    const TONE = ["bad", "bad", "ok", "bad", "warn"];
    checks.forEach((c, i) => (c.dataset.tone = TONE[i]));
    let current = -1;
    let ticking = false;
    const update = () => {
      ticking = false;
      const r = story.getBoundingClientRect();
      const span = r.height - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / span));
      const idx = Math.min(beats.length - 1, Math.floor(p * beats.length));
      const local = p * beats.length - idx;
      if (idx !== current) {
        current = idx;
        beats.forEach((b, i) => {
          b.classList.toggle("is-on", i === idx);
          b.classList.toggle("is-past", i < idx);
        });
        dots.forEach((d, i) => d.classList.toggle("is-on", i === idx));
        // The chat stays under the share sheet.
        screens.forEach((s, i) => s.classList.toggle("is-on", i === idx || (i === 0 && idx === 1)));
      }
      // Each check finishes as you scroll through step 3; all done once past it.
      const done = idx > 2 ? checks.length : idx === 2 ? Math.floor(local * (checks.length + 1)) : 0;
      checks.forEach((c, i) => c.classList.toggle("done", i < done));
    };
    addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    addEventListener("resize", update);
    update();
  }

  // Header border once the page scrolls.
  const nav = $(".nav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Count a number up, formatting each frame.
  const count = (el, to, fmt, from = 0, duration = 1.1) => {
    if (!M || reduce) {
      el.textContent = fmt(to);
      return null;
    }
    return M.animate(from, to, {
      duration,
      ease: EASE,
      onUpdate: (v) => (el.textContent = fmt(v)),
    });
  };

  // ── Example verdicts (fictional token) ─────────────────────────────
  const V = {
    avoid: {
      word: "Avoid",
      score: 12,
      line: "Serious red flags. Most people should stay away.",
      items: [
        ["bad", "Liquidity is only $1.1k and can be pulled"],
        ["bad", "Top 10 wallets hold 91% of supply"],
        ["bad", "Developer sold 80% of their tokens"],
        ["warn", "Pool opened 40 minutes ago"],
      ],
    },
    caution: {
      word: "Caution",
      score: 40,
      line: "Some warning signs. Only risk what you can lose.",
      items: [
        ["bad", "Top 10 wallets hold 64% of supply"],
        ["warn", "Sellers outweigh buyers 2.3×"],
        ["good", "Supply is fixed, no one can mint more"],
        ["good", "Tokens can’t be frozen"],
      ],
    },
    ok: {
      word: "Looks OK",
      score: 82,
      line: "Nothing alarming in the on-chain data right now.",
      items: [
        ["good", "$1.3M liquidity, locked"],
        ["good", "Trading for 226 days"],
        ["good", "Supply is fixed, no one can mint more"],
        ["warn", "Largest wallet holds 11%"],
      ],
    },
  };
  const ICON = { bad: "✕", warn: "!", good: "✓" };
  const card = $(".vcard");
  const arc = $("#d-arc");
  const list = $("#d-list");
  const scoreEl = $("#d-score");
  const wordEl = $("#d-word");
  const CIRC = 314.16;
  let ringShown = false;
  let score = 0;
  let scoreAnim = null;

  // Ring and number move together; a new verdict mid-animation retargets from where they are.
  function setRing(to) {
    const offset = CIRC * (1 - to / 100);
    if (M && !reduce)
      M.animate(
        arc,
        { strokeDashoffset: offset },
        { type: "spring", duration: 0.9, bounce: 0.15 },
      );
    else arc.style.strokeDashoffset = String(offset);
    scoreAnim?.stop();
    const from = Number(scoreEl.textContent) || 0;
    scoreAnim = count(
      scoreEl,
      to,
      (v) => String(Math.round(v)),
      ringShown && score ? from : 0,
      0.8,
    );
    score = to;
  }

  function show(key, first) {
    const v = V[key];
    card.dataset.tone = key;
    wordEl.textContent = v.word;
    $("#d-line").textContent = v.line;
    if (ringShown) setRing(v.score);
    list.replaceChildren(
      ...v.items.map(([tone, text]) => {
        const li = document.createElement("li");
        li.innerHTML = `<span class="ic ${tone}">${ICON[tone]}</span>`;
        li.append(text);
        return li;
      }),
    );
    for (const b of $$(".seg button"))
      b.setAttribute("aria-selected", String(b.dataset.v === key));
    if (first || !M || reduce) return;
    // The new verdict word settles in, then the reasons follow it down.
    M.animate(
      wordEl,
      { opacity: [0, 1], y: [10, 0], filter: ["blur(6px)", "blur(0px)"] },
      { duration: 0.45, ease: EASE },
    );
    M.animate(
      [...list.children],
      { opacity: [0, 1], y: [8, 0], filter: ["blur(4px)", "blur(0px)"] },
      {
        duration: 0.4,
        ease: EASE,
        delay: M.stagger(0.05, { startDelay: 0.06 }),
      },
    );
  }
  for (const b of $$(".seg button"))
    b.addEventListener("click", () => show(b.dataset.v));
  show("caution", true);

  const fillRing = () => {
    if (ringShown) return;
    ringShown = true;
    setRing(V[card.dataset.tone].score);
  };

  // Without Motion the CSS fallback shows everything; still fill the ring once the card is visible.
  if (!M) {
    new IntersectionObserver(
      (e, o) => {
        if (!e[0].isIntersecting) return;
        fillRing();
        o.disconnect();
      },
      { threshold: 0.4 },
    ).observe(card);
    return;
  }

  const { animate, inView, scroll, stagger } = M;
  if (!reduce) document.documentElement.classList.add("m");
  inView(card, fillRing, { amount: 0.4 });

  // ── Reduced motion: fade things in place; no movement, no parallax ──
  if (reduce) {
    for (const el of $$(".reveal"))
      inView(
        el,
        () => void animate(el, { opacity: [0, 1] }, { duration: 0.4 }),
        { amount: 0.1 },
      );
    $(".phone-back").style.opacity = ".75";
    return;
  }

  // ── Hero entrance: one wave, headline first ────────────────────────
  // Lead: the two headline lines. Support: lede, buttons, assurances. Then the phones arrive and the flags pop on.
  const hero = $(".hero");
  const H = (s) => $(s, hero);
  animate(
    $$("h1 .line", hero),
    { opacity: [0, 1], y: [34, 0], filter: ["blur(10px)", "blur(0px)"] },
    { duration: 0.8, ease: EASE, delay: stagger(0.11, { startDelay: 0.08 }) },
  );
  animate(
    H(".lede"),
    { opacity: [0, 1], y: [16, 0] },
    { duration: 0.7, ease: EASE, delay: 0.3 },
  );
  animate(
    H(".cta-row"),
    { opacity: [0, 1], y: [14, 0] },
    { duration: 0.7, ease: EASE, delay: 0.4 },
  );
  animate(H(".assure"), { opacity: [0, 1] }, { duration: 0.6, delay: 0.52 });
  animate(
    H(".phone-front"),
    { opacity: [0, 1], y: [90, 0], rotate: [5, 0], scale: [0.94, 1] },
    { type: "spring", duration: 1.1, bounce: 0.18, delay: 0.25 },
  );
  animate(
    H(".phone-back"),
    {
      opacity: [0, 0.75],
      x: [70, 0],
      y: [40, 0],
      rotate: [0, -7],
      scale: [0.86, 0.9],
    },
    { type: "spring", duration: 1.2, bounce: 0.12, delay: 0.42 },
  );
  animate(
    $$(".float-wrap", hero),
    { opacity: [0, 1], scale: [0.82, 1], y: [12, 0] },
    {
      type: "spring",
      duration: 0.7,
      bounce: 0.35,
      delay: stagger(0.14, { startDelay: 0.8 }),
    },
  );

  // Depth parallax: as the hero scrolls away, far layers lag behind and near ones (the flags) rush ahead.
  // Uses the separate `translate` property so it stacks on the entrance's transform.
  const depthEls = $$("[data-depth]", hero);
  const k = narrow ? 0.5 : 1;
  scroll(
    (p) => {
      for (const el of depthEls)
        el.style.translate = `0 ${(p * Number(el.dataset.depth) * k).toFixed(1)}px`;
    },
    { target: hero, offset: ["start start", "end start"] },
  );

  // Pointer tilt on the phones (desktop only; decorative, so it follows the cursor through a spring).
  const art = H(".hero-art");
  if (finePointer && !narrow) {
    const spring = { type: "spring", stiffness: 140, damping: 22 };
    hero.addEventListener("pointermove", (e) => {
      const r = art.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / r.width;
      const y = (e.clientY - (r.top + r.height / 2)) / r.height;
      animate(
        art,
        { rotateY: x * 10, rotateX: -y * 8, transformPerspective: 1400 },
        spring,
      );
    });
    hero.addEventListener("pointerleave", () =>
      animate(art, { rotateY: 0, rotateX: 0 }, spring),
    );
  }

  // Pause the floating flags while the hero is off screen.
  inView(hero, () => {
    hero.classList.remove("idle");
    return () => hero.classList.add("idle");
  });

  // Scroll progress bar under the header.
  scroll(animate($(".progress"), { scaleX: [0, 1] }, { ease: "linear" }));

  // ── Statement: each word lights up as the line scrolls through the screen ──
  const scrub = $(".scrub");
  const words = [];
  const split = (node) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType !== 3) {
        split(n);
        continue;
      }
      const frag = document.createDocumentFragment();
      for (const part of n.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          frag.append(part);
          continue;
        }
        const w = document.createElement("span");
        w.className = "w";
        w.textContent = part;
        words.push(w);
        frag.append(w);
      }
      n.replaceWith(frag);
    }
  };
  split(scrub);
  scroll(
    (p) => {
      const lit = p * (words.length + 2);
      words.forEach(
        (w, i) =>
          (w.style.opacity = String(Math.min(1, Math.max(0.14, lit - i)))),
      );
    },
    { target: scrub, offset: ["start 0.85", "end 0.45"] },
  );

  // ── Section reveals: rise into place, siblings in a wave with shrinking gaps ──
  const GAPS = [0, 0.09, 0.16, 0.22, 0.27, 0.31];
  for (const el of $$(".reveal")) {
    if (hero.contains(el)) continue;
    const sibs = [...el.parentElement.children].filter((c) =>
      c.classList.contains("reveal"),
    );
    const delay = GAPS[Math.min(sibs.indexOf(el), GAPS.length - 1)];
    inView(
      el,
      () =>
        void animate(
          el,
          { opacity: [0, 1], y: [28, 0] },
          { duration: 0.8, ease: EASE, delay },
        ),
      { amount: 0.15, margin: "0px 0px -6% 0px" },
    );
  }

  // ── Small stories inside the feature cards, played once they're on screen ──
  const once = (sel, fn, amount = 0.45) => {
    const el = $(sel);
    if (el) inView(el, () => void fn(el), { amount });
  };
  once(".c-radar", (c) =>
    animate(
      $$(".radar li", c),
      { opacity: [0, 1], x: [-18, 0] },
      { duration: 0.55, ease: EASE, delay: stagger(0.1, { startDelay: 0.3 }) },
    ),
  );
  once(".c-alert", (c) =>
    animate(
      $(".notif", c),
      { opacity: [0, 1], y: [-22, 0], scale: [0.95, 1] },
      { type: "spring", duration: 0.8, bounce: 0.3, delay: 0.35 },
    ),
  );
  once(".c-health", (c) => {
    count($(".bad-t", c), 212.4, (v) => `$${v.toFixed(2)}`);
    animate(
      $$(".bar span", c),
      { scaleX: [0, 1] },
      { duration: 0.7, ease: EASE, delay: stagger(0.12, { startDelay: 0.25 }) },
    );
  });
  once(".c-clean", (c) =>
    count($(".reclaim span", c), 0.124, (v) => `+${v.toFixed(3)}`, 0, 1.4),
  );
  once(".c-buy", (c) => {
    const [from, arrow, to] = $(".buyrow", c).children;
    animate(
      from,
      { opacity: [0, 1], x: [-10, 0] },
      { duration: 0.5, ease: EASE, delay: 0.3 },
    );
    animate(
      arrow,
      { opacity: [0, 1], x: [-14, 0] },
      { duration: 0.5, ease: EASE, delay: 0.45 },
    );
    animate(
      to,
      { opacity: [0, 1], scale: [0.85, 1] },
      { type: "spring", duration: 0.6, bounce: 0.4, delay: 0.6 },
    );
  });
  once(
    ".c-seeker",
    (c) =>
      animate(
        $$(".perks li", c),
        { opacity: [0, 1], y: [10, 0] },
        {
          duration: 0.5,
          ease: EASE,
          delay: stagger(0.07, { startDelay: 0.25 }),
        },
      ),
    0.3,
  );

  // ── Gallery: the three phones drift at different speeds as it passes ──
  if (!narrow) {
    const gallery = $(".gallery");
    const shots = $$(".phone", gallery);
    const base = [0, -24, 0];
    const drift = [70, -60, 120];
    scroll(
      (p) => {
        const t = p - 0.5;
        shots.forEach(
          (s, i) =>
            (s.style.translate = `0 ${(base[i] + t * drift[i]).toFixed(1)}px`),
        );
      },
      { target: gallery, offset: ["start end", "end start"] },
    );
  }

  // ── Closing card grows into place as it reaches the middle of the screen ──
  const get = $(".get");
  scroll((p) => (get.style.scale = String(0.9 + 0.1 * p)), {
    target: get,
    offset: ["start end", "center 0.6"],
  });
})();
