/* ==========================================================================
   JZWXZ Blog · Minimal Client Interactions
   - Theme and dark backdrop persistence
   - Mobile sidebar drawer and PJAX navigation
   - Castle Town and Sunrise canvas animation (Dark Mode)
   ========================================================================== */

(function () {
  const STORAGE_THEME = 'jzwxz_theme';
  const STORAGE_LIGHT_SCENE = 'jzwxz_light_scene';
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const themeLabel = document.getElementById('theme-label');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function getTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function getLightScene() {
    return root.getAttribute('data-light-scene') === 'sunrise' ? 'sunrise' : 'paper';
  }

  function hasScenicBackdrop() {
    return getTheme() === 'dark' || getLightScene() === 'sunrise';
  }

  /* ------------------------------------------------------------------------
     Canonical Deltarune Dark Fountain + Starlight Canvas (Dark Mode only)
     Reference: spr_castle_fountain (jet-black core + rising arched waves),
     spr_fountainedge (scalloped white/iridescent rims), bg_fountain1 (cycling hue)
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById('castle-fx-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let rafId = 0;
  let cw = 0;
  let ch = 0;

  // Deterministic pixel stars strictly in the open upper night sky above the house roofs
  const stars = Array.from({ length: 42 }, (_, i) => {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233 + 1.7) * 43758.5453;
    const s3 = Math.sin(i * 45.164 + 3.1) * 43758.5453;
    // Keep within x in [0.16, 0.84], avoiding the high foreground roofs & central beam
    let x = 0.16 + (s1 - Math.floor(s1)) * 0.68;
    if (x > 0.43 && x < 0.57) {
      x = x < 0.5 ? x - 0.14 : x + 0.14;
    }
    const maxSkyY = x < 0.28 || x > 0.72 ? 0.18 : 0.28;
    const y = 0.02 + (s2 - Math.floor(s2)) * maxSkyY;
    const speed = 1.0 + (s3 - Math.floor(s3)) * 2.2;
    const phase = (i * 1.37) % (Math.PI * 2);
    const size = i % 5 === 0 ? 3 : 2;
    const palette = ['#f0f7ff', '#a5f3fc', '#ddd6fe', '#c7d2fe'];
    return { x, y, speed, phase, size, color: palette[i % palette.length] };
  });

  // Rising glowing orbs / edge wisps flanking the Dark Fountain
  const orbs = Array.from({ length: 24 }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const r1 = Math.abs((Math.sin(i * 23.17) * 43758.5453) % 1);
    const r2 = Math.abs((Math.sin(i * 41.89 + 1.2) * 43758.5453) % 1);
    return {
      side,
      spread: 0.72 + r1 * 0.65,
      progress: r2,
      speed: 0.14 + (i % 6) * 0.03,
      size: i % 4 === 0 ? 4 : 2,
      phase: (i * 1.1) % (Math.PI * 2),
    };
  });

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = Math.max(1, Math.floor(rect.width));
    ch = Math.max(1, Math.floor(rect.height));
    canvas.width = Math.floor(cw * dpr);
    canvas.height = Math.floor(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let lastTs = 0;

  // Pixel-quantized scalloped edge function matching spr_fountainedge
  function fountainHalfWidth(y, baseH, maxHalfW, t) {
    const norm = Math.max(0, Math.min(1, 1 - y / baseH)); // 0 at castle base, 1 at top
    const scrollY = y + t * 88;
    // Scalloped rhythmic wave (like spr_fountainedge)
    const scallop = Math.sin(scrollY * 0.055) * 7.5 + Math.sin(scrollY * 0.11 - 0.8) * 2.5;
    const baseExpand = Math.pow(1 - norm, 2.2) * 14;
    return Math.max(16, Math.round((maxHalfW + baseExpand + scallop) / 2) * 2);
  }

  function drawFrame(ts) {
    if (!ctx || getTheme() !== 'dark' || document.hidden) {
      rafId = 0;
      return;
    }

    const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0.016;
    lastTs = ts;
    const t = ts / 1000;

    ctx.clearRect(0, 0, cw, ch);

    const cx = Math.round(cw * 0.5);
    // Rises from behind the lit castle spires (occluded cleanly by pixel-aligned castle-spires.webp!)
    const baseY = Math.round(ch * 0.54);
    const maxHalfW = Math.min(cw * 0.052, 50);

    // Canonical Deltarune slowly cycling iridescent Dark Fountain hue (cyan -> indigo -> violet -> magenta)
    const hue = 195 + Math.sin(t * 0.35) * 65 + 35; // cycles smoothly ~165..295
    const hue2 = hue + 32;

    // 1. Soft cycling atmospheric aura & castle backlighting strictly behind spires & houses
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const auraW = maxHalfW * 3.0;
    const auraGrad = ctx.createLinearGradient(cx - auraW, 0, cx + auraW, 0);
    auraGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    auraGrad.addColorStop(0.24, `hsla(${hue2}, 82%, 56%, 0.16)`);
    auraGrad.addColorStop(0.5, `hsla(${hue}, 92%, 68%, 0.38)`);
    auraGrad.addColorStop(0.76, `hsla(${hue2}, 82%, 56%, 0.16)`);
    auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = auraGrad;
    ctx.fillRect(cx - auraW, 0, auraW * 2, baseY + 10);

    const castleHalo = ctx.createRadialGradient(cx, ch * 0.42, maxHalfW * 0.35, cx, ch * 0.42, maxHalfW * 3.6);
    castleHalo.addColorStop(0, `hsla(${hue}, 90%, 72%, 0.44)`);
    castleHalo.addColorStop(0.48, `hsla(${hue2}, 82%, 56%, 0.2)`);
    castleHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = castleHalo;
    ctx.fillRect(cx - maxHalfW * 4, 0, maxHalfW * 8, baseY + 20);
    ctx.restore();

    // 2. Build the canonical scalloped Dark Fountain pillar path (pixel-stepped)
    const stepY = 4;
    const leftPts = [];
    const rightPts = [];
    for (let y = baseY; y >= -4; y -= stepY) {
      const hw = fountainHalfWidth(y, baseY, maxHalfW, t);
      leftPts.push([cx - hw, y]);
      rightPts.push([cx + hw, y]);
    }

    function tracePillarPath() {
      ctx.beginPath();
      ctx.moveTo(leftPts[0][0], leftPts[0][1]);
      for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i][0], leftPts[i][1]);
      for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i][0], rightPts[i][1]);
      ctx.closePath();
    }

    // 3. Fill PITCH-BLACK void core + clip internal surging arched waves (spr_castle_fountain style!)
    ctx.save();
    tracePillarPath();
    // Fade the very bottom cleanly behind the castle spire silhouette
    const coreGrad = ctx.createLinearGradient(0, baseY, 0, baseY - 46);
    coreGrad.addColorStop(0, 'rgba(4, 5, 12, 0.35)');
    coreGrad.addColorStop(1, 'rgba(3, 4, 10, 0.96)');
    ctx.fillStyle = coreGrad;
    ctx.fill();
    ctx.clip();

    // Internal rising liquid-light arched crests (direct homage to spr_castle_fountain 6 frames!)
    const crestSpacing = 74;
    const scrollOffset = (t * 82) % crestSpacing;
    for (let k = -1; k < Math.ceil(baseY / crestSpacing) + 2; k++) {
      const cy = baseY - (k * crestSpacing + scrollOffset);
      if (cy > baseY + 24 || cy < -60) continue;

      const archW = maxHalfW * 0.88;
      const archH = 26;

      // Upper luminous indigo-violet liquid dome crest
      ctx.fillStyle = `hsla(${hue2}, 72%, 58%, 0.62)`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, archW, archH, 0, Math.PI, 0);
      ctx.lineTo(cx + archW, cy + 14);
      ctx.ellipse(cx, cy + 14, archW * 0.92, archH * 0.72, 0, 0, Math.PI, true);
      ctx.closePath();
      ctx.fill();

      // Subtle vertical drip/comb lines trailing above each crest (just like spr_castle_fountain)
      ctx.fillStyle = `hsla(${hue}, 85%, 72%, 0.35)`;
      for (let s = -3; s <= 3; s++) {
        const sx = Math.round(cx + s * (archW * 0.24));
        const streakH = 10 + Math.abs((s * 7 + k * 5) % 14);
        ctx.fillRect(sx - 1, Math.round(cy - archH - streakH + 6), 2, streakH);
      }

      // Inner crisp dark void bubble carving underneath the crest
      ctx.fillStyle = 'rgba(3, 4, 10, 0.92)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 16, archW * 0.86, archH * 0.66, 0, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();

    // 4. Canonical glowing iridescent + crisp white scalloped rims along left & right edges
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const drawSideRim = (pts) => {
      // Wide outer cycling neon halo
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.strokeStyle = `hsla(${hue}, 92%, 64%, 0.52)`;
      ctx.lineWidth = 10;
      ctx.stroke();

      // Mid saturated cobalt/violet rim
      ctx.strokeStyle = `hsla(${hue2}, 86%, 68%, 0.86)`;
      ctx.lineWidth = 4.5;
      ctx.stroke();

      // Crisp inner pixel-bright white edge (signature spr_fountainedge highlight!)
      ctx.strokeStyle = 'rgba(242, 249, 255, 0.95)';
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    drawSideRim(leftPts);
    drawSideRim(rightPts);
    ctx.restore();

    // 5. Rising luminous orbs flanking the Dark Fountain edges
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const o of orbs) {
      o.progress += o.speed * dt;
      if (o.progress > 1) o.progress -= 1;

      const y = baseY * (1 - o.progress);
      const hw = fountainHalfWidth(y, baseY, maxHalfW, t);
      const x = cx + o.side * (hw * o.spread + Math.sin(t * 2.4 + o.phase) * 6);
      const alpha = Math.sin(o.progress * Math.PI) * 0.82;

      ctx.fillStyle = `hsla(${hue}, 95%, 82%, ${alpha.toFixed(3)})`;
      ctx.fillRect(Math.round(x), Math.round(y), o.size, o.size);
    }
    ctx.restore();

    // 6. Twinkling pixel starlight across the midnight sky
    for (const s of stars) {
      const pulse = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
      const alpha = 0.16 + Math.pow(pulse, 2.2) * 0.84;
      const sx = Math.round(s.x * cw);
      const sy = Math.round(s.y * ch);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.fillRect(sx, sy, s.size, s.size);

      if (pulse > 0.72) {
        const arm = s.size === 3 ? 3 : 2;
        ctx.globalAlpha = (pulse - 0.72) * 2.4;
        ctx.fillRect(sx - arm, sy + Math.floor(s.size / 2), s.size + arm * 2, 1);
        ctx.fillRect(sx + Math.floor(s.size / 2), sy - arm, 1, s.size + arm * 2);
      }
    }
    ctx.globalAlpha = 1;

    rafId = window.requestAnimationFrame(drawFrame);
  }

  /* ------------------------------------------------------------------------
     Sunrise Flowery Chase Canvas (Light Mode · 日出花海)
     - 5-layer seamless horizontal parallax scrolling (sky, cliffs, Mode-7 flower sea, fast grass/cliff)
     - Dynamic bobbing pixel-art sun + volumetric god rays + sun-synchronized saturation & golden-hour/twilight lighting
     - Kris 6-frame sprint + Omega Flowery 3-frame hover, both with zero-jitter historical-trajectory 7-color trails
     ------------------------------------------------------------------------ */
  const kris = { file: 'kris-plat-run.png', width: 41, height: 34, frames: 6, fps: 12 };
  const susie = { file: 'susie-plat-run.png', width: 38, height: 43, frames: 6, fps: 11.5 };
  const ralsei = { file: 'ralsei-plat-run.png', width: 31, height: 47, frames: 4, fps: 9.5 };
  const flowery = { file: 'omegaflowery-pose.png', width: 31, height: 63, frames: 3, fps: 7.5 };
  const skyStrip = { file: 'sunrise-sky.webp', image: null };
  const cliffsStrip = { file: 'sunrise-cliffs.webp', image: null };
  const fieldStrip = { file: 'sunrise-field.webp', image: null };
  const groundStrip = { file: 'sunrise-ground.webp', image: null };
  const soulColors = ['#77ff77', '#77ffff', '#ffff77', '#7777ff', '#ff77ff', '#ff7777'];
  const bondColors = ['#38bdf8', '#e879f9', '#34d399', '#67e8f9', '#f0abfc', '#6ee7b7'];
  // Per-frame boot baseline, measured from the top of each sprite cell.
  const krisBootY = [33, 34, 34, 33, 34, 34];
  const trailHues = [0, 42, 85, 145, 195, 245, 295];
  const wind = Array.from({ length: 56 }, (_, i) => ({
    phase: ((i * 47 + 13) % 101) / 101,
    depth: ((i * 31 + 7) % 97) / 97,
    speed: 0.24 + (i % 9) * 0.06,
    size: 1 + i % 4,
    kind: i % 3,
  }));
  const grassGlints = Array.from({ length: 18 }, (_, i) => ({
    phase: ((i * 59 + 17) % 97) / 97,
    jitterY: ((i * 19) % 7) - 3,
    twinkle: i * 1.4,
    width: 1 + (i % 3),
  }));
  let sunriseLayout;
  let tintCtx;

  function preloadSunriseSprites() {
    if (kris.image) return;

    const tintCanvas = document.createElement('canvas');
    tintCanvas.width = kris.width + 2;
    tintCanvas.height = flowery.height + 2;
    tintCtx = tintCanvas.getContext('2d');
    tintCtx.imageSmoothingEnabled = false;

    for (const asset of [kris, susie, ralsei, flowery, skyStrip, cliffsStrip, fieldStrip, groundStrip]) {
      asset.image = new Image();
      asset.image.addEventListener('load', () => {
        if (motionQuery.matches && isSunriseVisible()) paintSunrise(0);
      }, { once: true });
      asset.image.src = '/assets/deltarune/' + asset.file;
    }
  }

  function resizeSunriseCanvas() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // Match CSS cover, center 65%, then the 1.01 transform about the box center.
    const cover = Math.max(width / 1024, height / 576);
    const imageWidth = 1024 * cover;
    const imageHeight = 576 * cover;
    const imageTop = (height - imageHeight) * 0.65;
    const projectX = (x) => ((x - 0.5) * imageWidth * 1.01 + width / 2) * canvas.width / width;
    const projectY = (y) => ((imageTop + y * imageHeight - height / 2) * 1.01 + height / 2)
      * canvas.height / height;
    const imgX = projectX(0);
    const imgY = projectY(0);
    const imgW = projectX(1) - imgX;
    const imgH = projectY(1) - imgY;

    // Snap source pixels to whole backing pixels, including at fractional DPR.
    const pixel = Math.min(Math.max(2, Math.round(cover * 1.01 * 2.55 * dpr)),
      Math.max(1, Math.floor(canvas.width / 92)));

    // On portrait crops, keep the actors in frame and leave room for the trails.
    const spriteX = (anchor, sprite) => {
      const halfWidth = sprite.width * pixel / 2;
      const inset = Math.min(canvas.width * 0.16, trailHues.length * 8 * pixel);
      return Math.round(Math.max(halfWidth + inset,
        Math.min(projectX(anchor), canvas.width - halfWidth - 2 * pixel)) - halfWidth);
    };
    const krisX = spriteX(0.41, kris);
    const susieX = Math.round(Math.max(36 * pixel, krisX - 44 * pixel));
    const ralseiX = Math.round(Math.max(6 * pixel, susieX - 33 * pixel));
    sunriseLayout = {
      pixel,
      imgX,
      imgY,
      imgW,
      imgH,
      skyTopY: projectY(0),
      skyH: projectY(261 / 576) - projectY(0),
      cliffTopY: projectY(120 / 576),
      cliffH: projectY(261 / 576) - projectY(120 / 576),
      horizonY: projectY(261 / 576),
      fieldH: projectY(454 / 576) - projectY(261 / 576),
      groundTopY: projectY(424 / 576),
      groundH: projectY(1) - projectY(424 / 576),
      sunCx: projectX(704 / 1024),
      sunR: (134 / 1024) * imgW,
      grassY: Math.round(projectY(0.774)),
      krisX,
      susieX,
      ralseiX,
      floweryX: spriteX(0.73, flowery),
      floweryY: projectY(0.31),
    };
  }

  function drawTiledStrip(img, scrollPx, topY, tileW, drawH, sy = 0, sh = 0) {
    if (!img || !img.naturalWidth || tileW <= 0) return;
    const srcH = sh || img.naturalHeight;
    const shift = ((scrollPx % tileW) + tileW) % tileW;
    let x = -shift;
    while (x < canvas.width + 2) {
      ctx.drawImage(
        img,
        0, sy, img.naturalWidth, srcH,
        Math.floor(x), Math.floor(topY), Math.ceil(tileW) + 1, Math.ceil(drawH) + 1
      );
      x += tileW;
    }
  }

  function paintParallaxBackdropAndSun(t) {
    const {
      imgW, imgH, skyTopY, skyH, cliffTopY, cliffH,
      horizonY, fieldH, groundTopY, groundH, sunCx, sunR, grassY, pixel,
    } = sunriseLayout;

    // Gentle dreamy sun cycle: sunLift = 0 (low dramatic twilight) -> 1 (radiant golden sunrise peak)
    const bobPhase = Math.sin(t * 0.92);
    const sunLift = (1 - bobPhase) * 0.5;
    const sunBob = bobPhase * sunR * 0.22;
    const sunCy = horizonY - sunR * 0.02 + sunBob;

    // GPU-composited dynamic saturation & warm exposure breathing in sync with sun elevation
    const sat = 1.04 + sunLift * 0.22;
    const bri = 0.93 + sunLift * 0.13;
    canvas.style.filter = `saturate(${sat.toFixed(3)}) brightness(${bri.toFixed(3)})`;

    // Layer 1: Slowly drifting sunset sky & crimson clouds
    if (skyStrip.image && skyStrip.image.naturalWidth) {
      drawTiledStrip(skyStrip.image, t * imgW * 0.018, skyTopY, imgW, skyH);
    }

    // Layer 2: Bobbing pixel-stepped sun + radiant corona + volumetric god rays (clipped above horizon)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, canvas.width, Math.ceil(horizonY));
    ctx.clip();

    // Volumetric golden sunbeams fanning from behind the scrolling cliffs (stronger when sun rises!)
    const rayIntensity = 0.06 + sunLift * 0.14;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let r = 0; r < 5; r++) {
      const baseAngle = -Math.PI * 0.88 + r * 0.36 + Math.sin(t * 0.45 + r * 1.3) * 0.04;
      const spread = 0.08 + (r % 2) * 0.035;
      const len = sunR * (4.2 + sunLift * 1.4);
      const rayGrad = ctx.createRadialGradient(sunCx, sunCy, sunR * 0.4, sunCx, sunCy, len);
      rayGrad.addColorStop(0, `rgba(255, 232, 132, ${(rayIntensity * 1.25).toFixed(3)})`);
      rayGrad.addColorStop(0.5, `rgba(255, 184, 78, ${(rayIntensity * 0.55).toFixed(3)})`);
      rayGrad.addColorStop(1, 'rgba(255, 150, 50, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(sunCx, sunCy);
      ctx.arc(sunCx, sunCy, len, baseAngle - spread, baseAngle + spread);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Breathing solar corona
    const glowR = sunR * (1.55 + sunLift * 0.38);
    const corona = ctx.createRadialGradient(sunCx, sunCy, sunR * 0.42, sunCx, sunCy, glowR);
    corona.addColorStop(0, `rgba(255, 250, 168, ${(0.44 + sunLift * 0.24).toFixed(3)})`);
    corona.addColorStop(0.52, `rgba(255, 198, 76, ${(0.18 + sunLift * 0.16).toFixed(3)})`);
    corona.addColorStop(1, 'rgba(255, 160, 48, 0)');
    ctx.fillStyle = corona;
    ctx.fillRect(sunCx - glowR, sunCy - glowR, glowR * 2, glowR * 2);

    // Pixel-quantized scanline sun disc (shifts smoothly from warm amber-gold when low to bright lemon-gold at peak)
    const step = Math.max(2, Math.round(pixel * 1.1));
    const topY = Math.floor((sunCy - sunR) / step) * step;
    const botY = Math.ceil(Math.min(horizonY, sunCy + sunR));
    const sunG = Math.round(234 + sunLift * 21);
    const sunB = Math.round(86 + sunLift * 52);
    ctx.fillStyle = `rgb(255, ${sunG}, ${sunB})`;
    for (let y = topY; y < botY; y += step) {
      const dy = (y + step * 0.5) - sunCy;
      if (Math.abs(dy) >= sunR) continue;
      const halfW = Math.round(Math.sqrt(sunR * sunR - dy * dy) / step) * step;
      if (halfW > 0) {
        const barH = Math.min(step, Math.ceil(horizonY) - y);
        ctx.fillRect(Math.round(sunCx - halfW), y, halfW * 2, barH);
      }
    }
    ctx.restore();

    // Layer 3: Mid-distance jagged canyon spires gliding smoothly across the bobbing sun
    if (cliffsStrip.image && cliffsStrip.image.naturalWidth) {
      drawTiledStrip(cliffsStrip.image, t * imgW * 0.055, cliffTopY, imgW, cliffH);
    }

    // Layer 4: Mode-7 perspective flower-sea plain (7 horizontal depth bands accelerating toward viewer!)
    if (fieldStrip.image && fieldStrip.image.naturalWidth) {
      const bands = 7;
      const srcH = fieldStrip.image.naturalHeight;
      for (let b = 0; b < bands; b++) {
        const frac0 = b / bands;
        const frac1 = (b + 1) / bands;
        const sy = Math.floor(frac0 * srcH);
        const sh = Math.max(1, Math.ceil(frac1 * srcH) - sy);
        const dy = horizonY + frac0 * fieldH;
        const dh = (frac1 - frac0) * fieldH + 1;
        // Speed ramps quadratically from distant horizon (0.08) to foreground approach (0.31)
        const depthT = (b + 0.5) / bands;
        const bandSpeed = imgW * (0.08 + depthT * depthT * 0.24);
        drawTiledStrip(fieldStrip.image, t * bandSpeed, dy, imgW, dh, sy, sh);
      }
    }

    // Sun-synchronized golden reflection sheen shimmering across the flower sea below the horizon
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, Math.floor(horizonY), canvas.width, Math.ceil(fieldH));
    ctx.clip();
    const sheenAlpha = 0.14 + sunLift * 0.20;
    const sheenRx = sunR * (1.35 + sunLift * 0.45);
    const sheenRy = imgH * (0.085 + sunLift * 0.055);
    ctx.translate(sunCx, horizonY);
    ctx.scale(sheenRx, sheenRy);
    const sheen = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1);
    sheen.addColorStop(0, `rgba(255, 238, 152, ${sheenAlpha.toFixed(3)})`);
    sheen.addColorStop(0.55, `rgba(255, 198, 128, ${(sheenAlpha * 0.45).toFixed(3)})`);
    sheen.addColorStop(1, 'rgba(255, 180, 110, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();

    // Layer 5: High-speed foreground golden tallgrass & cliff rock racing beneath Kris's boots!
    const groundScroll = t * imgW * 0.42;
    if (groundStrip.image && groundStrip.image.naturalWidth) {
      drawTiledStrip(groundStrip.image, groundScroll, groundTopY, imgW, groundH);
    }

    // Sparkling sunlit rim glints streaking across the rushing tallgrass tips as sun rises
    if (sunLift > 0.15) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const unit = Math.max(1, Math.floor(pixel * 0.55));
      for (const g of grassGlints) {
        const travel = g.phase - t * 0.42;
        const gx = Math.round(((travel % 1) + 1) % 1 * canvas.width);
        const gy = Math.round(grassY - pixel * 3 + g.jitterY * unit);
        const sparkle = 0.45 + 0.55 * Math.sin(t * 7.5 + g.twinkle);
        ctx.fillStyle = `rgba(255, 238, 150, ${(sunLift * sparkle * 0.55).toFixed(3)})`;
        ctx.fillRect(gx, gy, g.width * unit * 2, unit);
      }
      ctx.restore();
    }

    // Layer 6: Sun-synchronized atmospheric color grade (radiant golden-hour bloom <-> deep twilight contrast)
    // Applied BEFORE characters so Kris, Flowery & their 7-color trails pop vividly in twilight dips!
    ctx.save();
    if (sunLift >= 0.5) {
      const goldenAmt = (sunLift - 0.5) * 2; // 0..1
      ctx.globalCompositeOperation = 'screen';
      const bloomGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bloomGrad.addColorStop(0, `rgba(255, 192, 92, ${(goldenAmt * 0.15).toFixed(3)})`);
      bloomGrad.addColorStop(0.5, `rgba(255, 162, 112, ${(goldenAmt * 0.10).toFixed(3)})`);
      bloomGrad.addColorStop(1, `rgba(255, 140, 88, ${(goldenAmt * 0.04).toFixed(3)})`);
      ctx.fillStyle = bloomGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      const duskAmt = (0.5 - sunLift) * 2; // 0..1
      const duskGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      duskGrad.addColorStop(0, `rgba(62, 14, 78, ${(duskAmt * 0.22).toFixed(3)})`);
      duskGrad.addColorStop(0.55, `rgba(54, 12, 72, ${(duskAmt * 0.16).toFixed(3)})`);
      duskGrad.addColorStop(1, `rgba(32, 10, 48, ${(duskAmt * 0.18).toFixed(3)})`);
      ctx.fillStyle = duskGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.restore();

    return sunLift;
  }

  function paintWind(t, floweryY, grassY, pixel, sunLift) {
    const colors = [
      `rgba(255, 226, 134, ${(0.38 + sunLift * 0.24).toFixed(3)})`,
      'rgba(255, 146, 174, 0.56)',
      `rgba(255, 238, 206, ${(0.18 + sunLift * 0.12).toFixed(3)})`,
    ];
    const unit = Math.max(1, Math.floor(pixel / 2));
    const span = canvas.width + 64 * unit;
    // Span from open sunset sky above Flowery down to the golden grass rim skimming Kris's sprint
    const top = Math.max(0, floweryY - 30 * pixel);
    const bottom = Math.min(canvas.height, grassY + 6 * pixel);
    const range = Math.max(1, bottom - top);
    for (const w of wind) {
      const travel = w.phase - t * w.speed;
      const x = Math.round((travel - Math.floor(travel)) * span - 32 * unit);
      const y = Math.round(top + w.depth * range + Math.sin(t * 3.6 + w.phase * 18) * 4.5 * unit);
      ctx.fillStyle = colors[w.kind];
      if (w.kind === 0) {
        ctx.fillRect(x, y, (w.size + 2) * unit, unit);
        ctx.fillRect(x + 3 * unit, y - unit, (w.size + 1) * unit, unit);
      } else if (w.kind === 1) {
        ctx.fillRect(x, y, 2 * unit, unit);
        ctx.fillRect(x + unit, y - unit, unit, 3 * unit);
      } else {
        ctx.fillRect(x, y, (w.size * 5 + 10) * unit, 1);
      }
    }
  }

  function spriteFrame(sprite, t) {
    return Math.floor(t * sprite.fps) % sprite.frames;
  }

  function paintTintedSprite(sprite, frame, hue, x, y, pixel, outline = false) {
    const { width, height, image } = sprite;
    const sourceX = width * frame;
    const { canvas: buffer } = tintCtx;
    tintCtx.clearRect(0, 0, buffer.width, buffer.height);
    if (outline) {
      for (let dy = 0; dy < 3; dy++) {
        for (let dx = 0; dx < 3; dx++) {
          if (dx !== 1 || dy !== 1) {
            tintCtx.drawImage(image, sourceX, 0, width, height, dx, dy, width, height);
          }
        }
      }
    } else {
      tintCtx.drawImage(image, sourceX, 0, width, height, 1, 1, width, height);
    }
    tintCtx.globalCompositeOperation = 'source-in';
    tintCtx.fillStyle = outline ? `hsl(${hue}, 100%, 62%)` : `hsl(${hue}, 96%, 54%)`;
    tintCtx.fillRect(0, 0, width + 2, height + 2);
    tintCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(buffer, 0, 0, width + 2, height + 2,
      x - pixel, y - pixel, (width + 2) * pixel, (height + 2) * pixel);
  }

  // Zero-jitter trajectory-locked trail: every ghost sits at the actor's EXACT past y(t - i*stepDt) & frame!
  function paintTrail(sprite, x, getYAt, pixel, t, hue, stepDt, maxAlpha = 0.68, spacingMul = 8) {
    const spacing = Math.min(spacingMul * pixel, x / trailHues.length);
    for (let i = trailHues.length; i >= 1; i--) {
      const ghostT = Math.max(0, t - i * stepDt);
      const ghostFrame = spriteFrame(sprite, ghostT);
      const ghostY = Math.round(getYAt(ghostT, ghostFrame));
      const decay = Math.pow((trailHues.length + 1 - i) / (trailHues.length + 1), 1.15);
      ctx.globalAlpha = maxAlpha * decay;
      paintTintedSprite(sprite, ghostFrame, (hue + trailHues[i - 1]) % 360,
        Math.round(x - i * spacing), ghostY, pixel);
    }
    ctx.globalAlpha = 1;
  }

  function paintSprite(sprite, frame, x, y, pixel) {
    const { width, height, image } = sprite;
    ctx.drawImage(image, frame * width, 0, width, height, x, y, width * pixel, height * pixel);
  }

  // Style-A spectral companion: translucent original sprite + theme soul-color neon outline + short ribbon trail
  function paintCompanionPhantom(sprite, x, getYAt, hue, pixel, t, stepDt, phantomAlpha) {
    if (!sprite.image || !sprite.image.naturalWidth) return;
    const frame = spriteFrame(sprite, t);
    const y = Math.round(getYAt(t, frame));
    const cx = x + (sprite.width * pixel) / 2;
    const cy = y + (sprite.height * pixel) / 2;

    // Gentle themed soul resonance aura behind companion
    const auraR = Math.max(sprite.width, sprite.height) * pixel * 0.72;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const aura = ctx.createRadialGradient(cx, cy, pixel * 2, cx, cy, auraR);
    aura.addColorStop(0, `hsla(${hue}, 92%, 68%, ${(phantomAlpha * 0.42).toFixed(3)})`);
    aura.addColorStop(0.55, `hsla(${hue}, 88%, 58%, ${(phantomAlpha * 0.16).toFixed(3)})`);
    aura.addColorStop(1, `hsla(${hue}, 88%, 58%, 0)`);
    ctx.fillStyle = aura;
    ctx.fillRect(cx - auraR, cy - auraR, auraR * 2, auraR * 2);
    ctx.restore();

    // 3 short historical-trajectory single-hue afterimages
    const spacing = Math.min(6 * pixel, x / 4);
    for (let i = 3; i >= 1; i--) {
      const ghostT = Math.max(0, t - i * stepDt);
      const ghostFrame = spriteFrame(sprite, ghostT);
      const ghostY = Math.round(getYAt(ghostT, ghostFrame));
      ctx.globalAlpha = phantomAlpha * (0.40 * ((4 - i) / 4));
      paintTintedSprite(sprite, ghostFrame, hue, Math.round(x - i * spacing), ghostY, pixel);
    }

    // Crisp luminous pixel outline + ethereal translucent original sprite body
    ctx.globalAlpha = Math.min(0.62, phantomAlpha * 1.12);
    paintTintedSprite(sprite, frame, hue, x, y, pixel, true);
    ctx.globalAlpha = phantomAlpha;
    paintSprite(sprite, frame, x, y, pixel);
    ctx.globalAlpha = 1;
  }

  function paintSunrise(t) {
    if (!sunriseLayout) return;
    const { pixel, grassY, krisX, susieX, ralseiX, floweryX, floweryY } = sunriseLayout;
    const hue = (t * 210) % 360;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const sunLift = paintParallaxBackdropAndSun(t);
    paintWind(t, floweryY, grassY, pixel, sunLift);

    // Rainbow trails & Fun Gang bond phantoms subtly brighten during deeper twilight dips!
    const trailBoost = 1 + (1 - sunLift) * 0.14;
    const phantomAlpha = 0.32 + (1 - sunLift) * 0.11 + Math.sin(t * 2.2) * 0.03;

    // 1. Ralsei (hatless Ch5 dash) spectral bond phantom gliding smoothly right behind Susie (emerald hue 156)
    const ralseiYAt = (tau) => {
      const lift = (1 - Math.cos(tau * 3.8 * Math.PI + 2.1)) * pixel * 0.65;
      return grassY - 51 * pixel - lift;
    };
    paintCompanionPhantom(ralsei, ralseiX, ralseiYAt, 156, pixel, t, 0.050, phantomAlpha);

    // 2. Susie spectral bond phantom sprinting along the golden grass behind Kris (magenta hue 298)
    const susieYAt = (tau) => {
      const lift = (1 - Math.cos(tau * 3.8 * Math.PI + 1.1)) * pixel * 0.45;
      return grassY - 43 * pixel - lift;
    };
    paintCompanionPhantom(susie, susieX, susieYAt, 298, pixel, t, 0.048, phantomAlpha);

    // 3. Fun Gang trio bond motes (cyan / magenta / emerald) echoing Flowery's 6 soul motes across the sky
    const trioCx = susieX + 18 * pixel;
    const trioCy = grassY - 22 * pixel;
    for (const [i, color] of bondColors.entries()) {
      const angle = -t * 1.45 + i * (Math.PI / 3);
      const mx = trioCx + Math.cos(angle) * (44 + 5 * Math.sin(t * 2.1 + i)) * pixel;
      const my = trioCy + Math.sin(angle) * (16 + 3 * Math.cos(t * 2.3 + i)) * pixel;
      ctx.globalAlpha = 0.48 + 0.34 * Math.sin(t * 2.4 + i);
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(mx), Math.round(my), pixel, pixel);
    }
    ctx.globalAlpha = 1;

    // 4. Solid Kris leading the charge with sleek compact 7-color rainbow trail
    if (kris.image && kris.image.naturalWidth) {
      const krisYAt = (tau, frame) => {
        const lift = (1 - Math.cos(tau * 4 * Math.PI)) * pixel * 0.42;
        return grassY - krisBootY[frame] * pixel - lift;
      };
      const frame = spriteFrame(kris, t);
      const y = Math.round(krisYAt(t, frame));
      paintTrail(kris, krisX, krisYAt, pixel, t, hue, 0.036, Math.min(0.82, 0.68 * trailBoost), 4.8);
      paintSprite(kris, frame, krisX, y, pixel);
    }

    if (flowery.image && flowery.image.naturalWidth) {
      // Single clean smooth bob trajectory shared identically by Flowery AND its historical afterimages
      const floweryCyAt = (tau) => floweryY + Math.sin(tau * 2.5) * pixel * 3.6;
      const floweryYAt = (tau) => floweryCyAt(tau) - flowery.height * pixel / 2;

      const frame = spriteFrame(flowery, t);
      const cy = floweryCyAt(t);
      const cx = floweryX + flowery.width * pixel / 2;
      const y = Math.round(floweryYAt(t));

      // Subtle twilight contrast halo behind Flowery so white body stays razor-sharp over the bright sun
      const haloX = cx - 4 * pixel;
      const halo = ctx.createRadialGradient(haloX, cy, 4 * pixel, haloX, cy, 34 * pixel);
      halo.addColorStop(0, `rgba(47, 16, 47, ${(0.22 + sunLift * 0.08).toFixed(3)})`);
      halo.addColorStop(0.55, 'rgba(47, 16, 47, 0.09)');
      halo.addColorStop(1, 'rgba(47, 16, 47, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(haloX - 34 * pixel, cy - 34 * pixel, 68 * pixel, 68 * pixel);

      paintTrail(flowery, floweryX, floweryYAt, pixel, t, hue + 36, 0.072, Math.min(0.86, 0.72 * trailBoost));

      for (const [i, color] of soulColors.entries()) {
        const angle = t * 1.35 + i * Math.PI / 3;
        const x = cx + Math.cos(angle) * (25 + 3 * Math.sin(t * 2 + i)) * pixel;
        const moteY = cy + Math.sin(angle) * (32 + 3 * Math.cos(t * 2 + i)) * pixel;
        ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 2 + i);
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(moteY), pixel, pixel);
      }
      ctx.globalAlpha = 1;

      paintTintedSprite(flowery, frame, (hue + 105) % 360, floweryX, y, pixel, true);
      paintSprite(flowery, frame, floweryX, y, pixel);
    }
  }

  function isSunriseVisible() {
    return getTheme() === 'light' && getLightScene() === 'sunrise' && !document.hidden;
  }

  function drawSunriseFrame(ts) {
    if (!isSunriseVisible()) {
      rafId = 0;
      return;
    }
    paintSunrise(ts / 1000);
    rafId = window.requestAnimationFrame(drawSunriseFrame);
  }

  function redrawSunrise() {
    resizeSunriseCanvas();
    paintSunrise(motionQuery.matches ? 0 : performance.now() / 1000);
  }

  function syncBackdropFX() {
    if (!ctx) return;
    window.cancelAnimationFrame(rafId);
    rafId = 0;
    if (isSunriseVisible()) {
      preloadSunriseSprites();
      redrawSunrise();
      if (!motionQuery.matches) rafId = window.requestAnimationFrame(drawSunriseFrame);
    } else if (getTheme() === 'dark' && !document.hidden && !motionQuery.matches) {
      canvas.style.filter = '';
      resizeCanvas();
      lastTs = 0;
      drawFrame(performance.now());
    } else {
      canvas.style.filter = '';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  window.addEventListener('resize', () => {
    if (!ctx) return;
    if (isSunriseVisible()) redrawSunrise();
    else if (getTheme() === 'dark') resizeCanvas();
  });

  // A scrollbar can change the cover box without dispatching a window resize.
  if (canvas && ctx) {
    new ResizeObserver(() => {
      if (isSunriseVisible()) redrawSunrise();
    }).observe(canvas);
  }

  document.addEventListener('visibilitychange', syncBackdropFX);
  motionQuery.addEventListener('change', syncBackdropFX);

  /* ------------------------------------------------------------------------
     Theme Toggle, Light Scene Switcher & Scenic View Mode
     ------------------------------------------------------------------------ */
  const scenicBtn = document.getElementById('scenic-toggle');
  const scenicExitBtn = document.getElementById('scenic-exit-btn');
  const lightSceneButtons = document.querySelectorAll('[data-light-scene-btn]');
  const mainWrap = document.querySelector('.main-wrap');

  function setScenic(active) {
    const enabled = Boolean(active) && hasScenicBackdrop();
    if (enabled) {
      root.setAttribute('data-scenic', 'true');
    } else {
      root.removeAttribute('data-scenic');
    }
    scenicBtn?.setAttribute('aria-pressed', String(enabled));
    if (scenicExitBtn) {
      scenicExitBtn.hidden = !enabled;
    }
  }

  function syncBackdropControls() {
    const lightScene = getLightScene();
    const dark = getTheme() === 'dark';
    const lightLabel = lightScene === 'sunrise' ? '浅色 · 日出' : '浅色纸墨';
    const activeBackdropName = dark ? '城堡镇夜色' : '日出花海';
    const scenicLabel = '纯景模式：隐去正文欣赏' + activeBackdropName;
    if (themeLabel) themeLabel.textContent = dark ? lightLabel : '城堡镇夜色';
    themeBtn?.setAttribute('aria-pressed', String(dark));
    scenicBtn?.setAttribute('title', scenicLabel);
    scenicBtn?.setAttribute('aria-label', scenicLabel);
    for (const button of lightSceneButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.lightSceneBtn === lightScene));
    }
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_THEME, theme);
    } catch {}
    if (!hasScenicBackdrop()) setScenic(false);
    syncBackdropControls();
    syncBackdropFX();
  }

  syncBackdropControls();
  syncBackdropFX();

  for (const button of lightSceneButtons) {
    button.addEventListener('click', () => {
      const scene = button.dataset.lightSceneBtn;
      if (getTheme() !== 'light' || scene === getLightScene()) return;
      root.setAttribute('data-light-scene', scene);
      try {
        localStorage.setItem(STORAGE_LIGHT_SCENE, scene);
      } catch {}
      if (!hasScenicBackdrop()) setScenic(false);
      syncBackdropControls();
      syncBackdropFX();
    });
  }

  themeBtn?.addEventListener('click', () => {
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
  });

  scenicBtn?.addEventListener('click', () => {
    const isCurrentlyScenic = root.getAttribute('data-scenic') === 'true';
    setScenic(!isCurrentlyScenic);
    if (!isCurrentlyScenic) {
      setDrawer(false, false);
    }
  });

  scenicExitBtn?.addEventListener('click', () => setScenic(false));

  mainWrap?.addEventListener('click', () => {
    if (root.getAttribute('data-scenic') === 'true') {
      setScenic(false);
    }
  });

  /* ------------------------------------------------------------------------
     PDF / Hextra-Style Collapsible 2-Level Sidebar Tree
     Click any level-1 folder row to expand its pure-text items; click again to collapse.
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.nav-group[data-nav-group]').forEach((group) => {
    const folderBtn = group.querySelector('.nav-folder');
    if (!folderBtn) return;

    folderBtn.addEventListener('click', () => {
      const open = group.classList.toggle('is-open');
      folderBtn.setAttribute('aria-expanded', String(open));
    });
  });

  /* ------------------------------------------------------------------------
     Mobile Sidebar Drawer (with inert focus isolation when closed on narrow screens)
     ------------------------------------------------------------------------ */
  const sidebar = document.getElementById('site-sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMedia = window.matchMedia('(max-width: 860px)');

  function syncSidebarInert() {
    if (!sidebar) return;
    if (mobileMedia.matches) {
      sidebar.inert = !sidebar.classList.contains('is-open');
    } else {
      sidebar.classList.remove('is-open');
      backdrop?.classList.remove('is-open');
      menuBtn?.setAttribute('aria-expanded', 'false');
      sidebar.inert = false;
    }
  }

  function setDrawer(open, restoreFocus = false) {
    sidebar?.classList.toggle('is-open', open);
    backdrop?.classList.toggle('is-open', open);
    menuBtn?.setAttribute('aria-expanded', String(open));
    syncSidebarInert();
    if (!open && restoreFocus) {
      menuBtn?.focus();
    }
  }

  syncSidebarInert();
  if (typeof mobileMedia.addEventListener === 'function') {
    mobileMedia.addEventListener('change', syncSidebarInert);
  }

  menuBtn?.addEventListener('click', () => {
    setDrawer(!sidebar?.classList.contains('is-open'));
  });

  backdrop?.addEventListener('click', () => setDrawer(false, true));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (root.getAttribute('data-scenic') === 'true') {
        setScenic(false);
        return;
      }
      if (sidebar?.classList.contains('is-open')) {
        setDrawer(false, true);
      }
    }
  });

  /* ------------------------------------------------------------------------
     Lightweight PJAX Soft Navigation
     Swaps only <main class="main-content"> so .castle-backdrop, Dark Fountain
     Canvas, twinkling stars, and Ralsei's fluttering scarf stay 100% continuous!
     ------------------------------------------------------------------------ */
  const mainEl = document.querySelector('main.main-content');
  let activeFetchController = null;

  function updateSidebarActiveState(activeNav, activeSlug) {
    // Direct links (00 首页, 01 简介)
    document.querySelectorAll('.sidebar-nav .nav-item[data-nav-id]').forEach((link) => {
      const match = link.getAttribute('data-nav-id') === activeNav;
      link.classList.toggle('is-active', match);
      if (match) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    // Collapsible folder groups (02 随笔, 03 笔记, 04 项目)
    document.querySelectorAll('.nav-group[data-nav-group]').forEach((group) => {
      const groupId = group.getAttribute('data-nav-group');
      const folderBtn = group.querySelector('.nav-folder');
      const isMatch = groupId === activeNav;

      folderBtn?.classList.toggle('is-parent-active', isMatch);
      if (isMatch && !group.classList.contains('is-open')) {
        group.classList.add('is-open');
        folderBtn?.setAttribute('aria-expanded', 'true');
      }

      group.querySelectorAll('.nav-subitem').forEach((sub) => {
        const subSlug = sub.getAttribute('data-nav-slug') || '';
        const isSubMatch = isMatch && Boolean(activeSlug) && subSlug === activeSlug;
        sub.classList.toggle('is-active', isSubMatch);
        if (isSubMatch) sub.setAttribute('aria-current', 'page');
        else sub.removeAttribute('aria-current');
      });
    });
  }

  async function softNavigate(targetUrl, pushState = true) {
    if (!mainEl) {
      window.location.href = targetUrl.href;
      return;
    }

    if (activeFetchController) {
      activeFetchController.abort();
    }
    activeFetchController = new AbortController();

    try {
      const resp = await fetch(targetUrl.href, {
        signal: activeFetchController.signal,
        headers: { 'X-Requested-With': 'pjax' },
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('text/html')) {
        window.location.href = targetUrl.href;
        return;
      }

      const html = await resp.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nextMain = doc.querySelector('main.main-content');
      if (!nextMain) {
        window.location.href = targetUrl.href;
        return;
      }

      mainEl.innerHTML = nextMain.innerHTML;
      const nextNav = nextMain.getAttribute('data-active-nav') || '';
      const nextSlug = nextMain.getAttribute('data-active-slug') || '';
      mainEl.setAttribute('data-active-nav', nextNav);
      mainEl.setAttribute('data-active-slug', nextSlug);

      if (doc.title) document.title = doc.title;
      if (pushState) {
        window.history.pushState({ pjax: true }, '', targetUrl.href);
      }

      updateSidebarActiveState(nextNav, nextSlug);
      setScenic(false);
      setDrawer(false, false);

      // Gentle entrance transition without touching the Castle Town backdrop
      mainEl.classList.remove('is-entering');
      void mainEl.offsetWidth;
      mainEl.classList.add('is-entering');

      if (targetUrl.hash) {
        const anchorTarget = document.getElementById(decodeURIComponent(targetUrl.hash.slice(1)));
        if (anchorTarget) {
          anchorTarget.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      window.location.href = targetUrl.href;
    }
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link) return;
    if (link.hasAttribute('download') || link.getAttribute('target') === '_blank') return;

    const rawHref = link.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
      return;
    }

    let url;
    try {
      url = new URL(link.href, window.location.href);
    } catch {
      return;
    }

    if (url.origin !== window.location.origin) return;
    if (url.pathname.toLowerCase().endsWith('.pdf')) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) {
      if (url.hash) return; // Same-page anchor scroll
      event.preventDefault();
      setDrawer(false, false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    event.preventDefault();
    softNavigate(url, true);
  });

  window.addEventListener('popstate', () => {
    softNavigate(new URL(window.location.href), false);
  });
})();
