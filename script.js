(() => {
  'use strict';
  const root = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const snowCanvas = document.getElementById('snow');
  const ctx = snowCanvas.getContext('2d', { alpha: true });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: -1000, y: -1000, active: false, px: -1000, py: -1000 };
  let width = 0, height = 0, flakes = [], raf = 0, snowEnabled = true, toastTimer;

  // Theme is remembered locally; day/night are separate art directions, not just color swaps.
  const savedTheme = localStorage.getItem('evergreen-theme');
  if (savedTheme === 'day' || savedTheme === 'night') root.dataset.theme = savedTheme;
  const updateThemeControl = () => {
    const day = root.dataset.theme === 'day';
    themeToggle.setAttribute('aria-label', day ? 'Switch to night mode' : 'Switch to day mode');
    document.querySelector('meta[name="theme-color"]').content = day ? '#fff8f2' : '#07162b';
    document.getElementById('seasonLabel').textContent = day ? 'A BRIGHT LITTLE WINTER CELEBRATION' : 'THE MOST WONDERFUL TIME OF THE YEAR';
    document.getElementById('sceneNote').textContent = day ? 'A SUNLIT CHRISTMAS MORNING' : 'MIDNIGHT IN THE NORTH';
    document.getElementById('heroCopy').textContent = day
      ? 'A bright winter morning, a little festive sparkle, and all the warmth of Christmas waiting just around the corner.'
      : 'Somewhere between the falling snow and the glow of a thousand lights, wonder finds its way home.';
  };
  updateThemeControl();
  themeToggle.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'night' ? 'day' : 'night';
    localStorage.setItem('evergreen-theme', root.dataset.theme);
    updateThemeControl();
    burst(width * .5, height * .35, 22);
  });

  // Lightweight interactive snowfall: batched canvas paths, capped DPR and particle count.
  const rand = (min, max) => Math.random() * (max - min) + min;
  let lastFrame = 0;
  let pointerIdleTimer = 0;
  let dpr = 1;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    snowCanvas.width = Math.round(width * dpr);
    snowCanvas.height = Math.round(height * dpr);
    snowCanvas.style.width = width + 'px';
    snowCanvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const area = width * height;
    const count = Math.min(92, Math.max(34, Math.round(area / 18500)));
    flakes = Array.from({ length: count }, () => makeFlake(true));
  }

  function makeFlake(initial = false) {
    const depth = rand(.45, 1.15);
    return {
      x: rand(0, width), y: initial ? rand(0, height) : rand(-28, -6),
      r: rand(.65, 1.9) * depth, vy: rand(.55, 1.35) * depth,
      vx: rand(-.22, .22), phase: rand(0, Math.PI * 2), depth,
      alpha: rand(.34, .82)
    };
  }

  function burst(x, y, amount = 12) {
    for (let i = 0; i < amount; i++) {
      const f = makeFlake(true);
      f.x = x; f.y = y; f.vx = rand(-2.1, 2.1); f.vy = rand(-2.8, .5);
      f.r = rand(.9, 2.1); f.alpha = .9; f.burst = true;
      flakes.push(f);
    }
    if (flakes.length > 125) flakes.splice(0, flakes.length - 125);
  }

  function draw(timestamp = 0) {
    if (!snowEnabled || reduceMotion || document.hidden) return;
    if (timestamp - lastFrame < 25) {
      raf = requestAnimationFrame(draw);
      return;
    }
    const dt = Math.min((timestamp - (lastFrame || timestamp)) / 16.67 || 1, 1.8);
    lastFrame = timestamp;
    ctx.clearRect(0, 0, width, height);

    const t = timestamp * .00035;
    const paths = [new Path2D(), new Path2D(), new Path2D()];
    const alphaSums = [0, 0, 0];
    const counts = [0, 0, 0];

    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.phase += .009 * f.depth * dt;
      f.x += (f.vx + Math.sin(f.phase + t) * .22 * f.depth) * dt;
      f.y += f.vy * dt;
      if (f.burst) { f.vy += .045 * dt; f.alpha *= .985; }

      if (pointer.active) {
        const dx = f.x - pointer.x, dy = f.y - pointer.y;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < 8100 && dist2 > 1) {
          const dist = Math.sqrt(dist2), force = (1 - dist / 90) * .72 * dt;
          f.x += dx / dist * force * 2.2;
          f.y += dy / dist * force * 1.4;
        }
      }

      if (f.y > height + 12 || f.x < -20 || f.x > width + 20 || f.alpha < .08) {
        flakes[i] = makeFlake(false);
        continue;
      }

      const bucket = Math.min(2, Math.max(0, Math.floor(f.alpha * 3)));
      paths[bucket].moveTo(f.x + f.r, f.y);
      paths[bucket].arc(f.x, f.y, f.r, 0, Math.PI * 2);
      alphaSums[bucket] += f.alpha;
      counts[bucket]++;
    }

    for (let bucket = 0; bucket < 3; bucket++) {
      if (!counts[bucket]) continue;
      ctx.globalAlpha = alphaSums[bucket] / counts[bucket];
      ctx.fillStyle = "#fff";
      ctx.fill(paths[bucket]);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(draw);
  }

  function startSnow() {
    cancelAnimationFrame(raf);
    lastFrame = 0;
    if (snowEnabled && !reduceMotion && !document.hidden) {
      raf = requestAnimationFrame(draw);
    } else {
      ctx.clearRect(0, 0, width, height);
    }
  }

  window.addEventListener("resize", resize, { passive: true });
  resize();
  startSnow();

  const setPointer = (x, y) => {
    pointer.x = x; pointer.y = y; pointer.active = true;
    clearTimeout(pointerIdleTimer);
    pointerIdleTimer = setTimeout(() => { pointer.active = false; }, 1100);
  };
  window.addEventListener("pointermove", e => setPointer(e.clientX, e.clientY), { passive: true });
  window.addEventListener("pointerdown", e => {
    setPointer(e.clientX, e.clientY);
    burst(e.clientX, e.clientY, 9);
  }, { passive: true });
  window.addEventListener("pointerleave", () => { pointer.active = false; }, { passive: true });
  window.addEventListener("blur", () => { pointer.active = false; });
  document.addEventListener("visibilitychange", startSnow);

  const snowToggle = document.getElementById('snowToggle');
  snowToggle.addEventListener('click', () => {
    snowEnabled = !snowEnabled;
    snowToggle.querySelector('span:last-child').textContent = snowEnabled ? 'Make it snow' : 'Snow paused';
    snowToggle.querySelector('.snowflake-icon').textContent = snowEnabled ? '❄' : '✧';
    snowCanvas.style.opacity = snowEnabled ? '1' : '0';
    if (snowEnabled) { burst(width * .5, height * .3, 45); startSnow(); } else startSnow();
    showToast(snowEnabled ? '❄ A little snow magic!' : 'Snowfall taking a tiny break.');
  });

  // Countdown always targets the next local Christmas morning.
  const pad = n => String(n).padStart(2, '0');
  const countdownWishWrap = document.getElementById('countdownWishWrap');
  function updateCountdown() {
    const now = new Date();
    const christmasThisYear = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
    const christmasHasArrived = now >= christmasThisYear;

    // Reveal the extra wish button after Christmas arrives. Keep it visible
    // for the rest of the calendar year, then naturally reset for next season.
    countdownWishWrap.hidden = !christmasHasArrived;

    let target = christmasHasArrived
      ? new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0)
      : christmasThisYear;

    const diff = Math.max(0, target - now);
    const days = Math.floor(diff / 86400000), hours = Math.floor(diff % 86400000 / 3600000), minutes = Math.floor(diff % 3600000 / 60000), seconds = Math.floor(diff % 60000 / 1000);
    document.getElementById('days').textContent = String(days).padStart(3, '0');
    document.getElementById('hours').textContent = pad(hours);
    document.getElementById('minutes').textContent = pad(minutes);
    document.getElementById('seconds').textContent = pad(seconds);
    document.getElementById('countdownMessage').textContent = christmasHasArrived
      ? 'Christmas is here. Let the wonder begin.'
      : days === 0
        ? 'Christmas is almost here. Let the wonder begin.'
        : `${days} days until the most wonderful morning.`;
  }
  updateCountdown(); setInterval(updateCountdown, 1000);

  const modal = document.getElementById('wishModal');
  let lastWishTrigger = document.getElementById('wishButton');
  const openModal = event => {
    if (event && event.currentTarget) lastWishTrigger = event.currentTarget;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.getElementById('closeWish').focus();
    burst(width / 2, height / 2, 30);
  };
  const closeModal = () => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (lastWishTrigger) lastWishTrigger.focus();
  };
  document.getElementById('wishButton').addEventListener('click', openModal);
  document.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeModal));
  document.getElementById('closeWish').addEventListener('click', closeModal);
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });
  function showToast(message) { const toast = document.getElementById('toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2300); }

  // Gentle reveal for the lower section; no dependency or layout-jank library.
  if ('IntersectionObserver' in window && !reduceMotion) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('revealed'); observer.unobserve(entry.target); } }), { threshold: .14 });
    document.querySelectorAll('.section-heading,.magic-image,.magic-copy').forEach(el => { el.classList.add('reveal'); observer.observe(el); });
  }
})();
