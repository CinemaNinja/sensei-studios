/**
 * Reactive Glassen circular liquid-glass orb around the landing-page Cinema Samurai logo.
 * The circle is sized around the triangle's circumcircle so all three corners and
 * lettering sit inside the clear center of the lens. Hovering pulls the glass
 * magnetically toward the cursor; clicking and dragging lets you stretch and fling it.
 * Glassen 0.1.0 (MIT). See /assets/glassen/LICENSE.
 */

const LOGO_W = 916;
const LOGO_H = 800;
// Slightly below the geometric circumcenter (275.5) for optical balance inside the circle.
const TRI_CENTER_X = 458;
const TRI_CENTER_Y = 290;
const TRI_CIRCUMRADIUS = 504;

const PADDING = 0.08;
const GLASS_RADIUS_UV = 0.5 - PADDING; // 0.42 of slot size (84% diameter)
// Slot is 110.6% of the mark; this restores the logo to the size it had at 158%.
const LOGO_RADIUS_UV = 0.335 * (158 / 110.6);
const HOVER_ID = 9001;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function buildSourceCanvas(logo) {
  const size = 1024;
  const plate = document.createElement('canvas');
  plate.width = plate.height = size;
  const pen = plate.getContext('2d');
  pen.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;
  const glassR = size * GLASS_RADIUS_UV;

  // Soft borderless golden aura behind the triangle (fades to 0 well inside
  // the glass so stretching the orb leaves no static circular ghost ring behind).
  const glow = pen.createRadialGradient(cx, cy - glassR * 0.08, glassR * 0.08, cx, cy, glassR * 0.84);
  glow.addColorStop(0, 'rgba(255, 196, 98, 0.22)');
  glow.addColorStop(0.55, 'rgba(255, 148, 42, 0.09)');
  glow.addColorStop(1, 'rgba(255, 148, 42, 0)');
  pen.fillStyle = glow;
  pen.fillRect(0, 0, size, size);

  // Draw the Cinema Samurai triangle logo centered optically in the clear core
  const scale = (size * LOGO_RADIUS_UV) / TRI_CIRCUMRADIUS;
  const drawW = LOGO_W * scale;
  const drawH = LOGO_H * scale;
  const drawX = cx - TRI_CENTER_X * scale;
  const drawY = cy - TRI_CENTER_Y * scale;
  pen.drawImage(logo, drawX, drawY, drawW, drawH);

  return plate;
}

function preloaderActive() {
  const preloader = document.getElementById('preloader');
  return Boolean(
    preloader &&
    !preloader.hasAttribute('hidden') &&
    !preloader.classList.contains('fade-out')
  );
}

function attachHoverPull(slot) {
  // Allow synthetic hover pointer events without NotFoundError on setPointerCapture,
  // while keeping real pointer capture intact for click-and-drag.
  const nativeSet = slot.setPointerCapture?.bind(slot);
  const nativeRelease = slot.releasePointerCapture?.bind(slot);
  const nativeHas = slot.hasPointerCapture?.bind(slot);
  if (nativeSet) {
    slot.setPointerCapture = (id) => {
      try {
        nativeSet(id);
      } catch (_) {
        /* synthetic hover pull */
      }
    };
  }
  if (nativeRelease) {
    slot.releasePointerCapture = (id) => {
      try {
        if (!nativeHas || nativeHas(id)) nativeRelease(id);
      } catch (_) {
        /* already released */
      }
    };
  }

  let hoverActive = false;
  let userDragging = false;
  let cooldownUntil = 0;
  let anchorX = 0;
  let anchorY = 0;
  let targetDx = 0;
  let targetDy = 0;
  let curDx = 0;
  let curDy = 0;
  let rafId = 0;

  const send = (type, x, y, buttons) => {
    slot.dispatchEvent(new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: HOVER_ID,
      pointerType: 'mouse',
      isPrimary: true,
      button: 0,
      buttons,
      clientX: x,
      clientY: y,
    }));
  };

  const getGeometry = () => {
    const rect = slot.getBoundingClientRect();
    return {
      rect,
      size: rect.width,
      cx: rect.left + rect.width * 0.5,
      cy: rect.top + rect.height * 0.5,
    };
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const endHover = (elastic = true) => {
    if (!hoverActive) return;
    stopLoop();
    hoverActive = false;
    send(elastic ? 'pointerup' : 'pointercancel', anchorX + curDx, anchorY + curDy, 0);
    targetDx = 0;
    targetDy = 0;
    curDx = 0;
    curDy = 0;
  };

  const tick = () => {
    rafId = 0;
    if (!hoverActive || userDragging) return;
    curDx += (targetDx - curDx) * 0.2;
    curDy += (targetDy - curDy) * 0.2;
    send('pointermove', anchorX + curDx, anchorY + curDy, 1);
    if (Math.hypot(targetDx - curDx, targetDy - curDy) > 0.2) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const startHover = (cx, cy) => {
    anchorX = cx;
    anchorY = cy;
    curDx = 0;
    curDy = 0;
    targetDx = 0;
    targetDy = 0;
    send('pointerdown', anchorX, anchorY, 1);
    if (slot.classList.contains('dragging')) {
      hoverActive = true;
    }
  };

  const onWindowMove = (event) => {
    if (!event.isTrusted || event.pointerType === 'touch') return;
    if (userDragging || performance.now() < cooldownUntil || preloaderActive()) return;

    const { rect, size, cx, cy } = getGeometry();
    if (!size || rect.bottom < 0 || rect.top > window.innerHeight) {
      endHover(false);
      return;
    }

    const dist = Math.hypot(event.clientX - cx, event.clientY - cy);
    const engageRadius = size * 0.48;
    const releaseRadius = size * 0.62;

    if (!hoverActive) {
      if (event.buttons === 0 && dist <= engageRadius) {
        startHover(cx, cy);
      } else {
        return;
      }
    }

    if (!hoverActive) return;

    if (event.buttons !== 0 || dist > releaseRadius) {
      endHover(true);
      return;
    }

    const rx = event.clientX - anchorX;
    const ry = event.clientY - anchorY;
    const r = Math.hypot(rx, ry);
    const maxPull = size * 0.48;
    const pull = maxPull * Math.tanh((r * 0.85) / maxPull);
    targetDx = r > 0.001 ? (rx / r) * pull : 0;
    targetDy = r > 0.001 ? (ry / r) * pull : 0;
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  // Real click-and-drag takes over cleanly from passive hover pull.
  slot.addEventListener('pointerdown', (event) => {
    if (!event.isTrusted || event.button !== 0) return;
    if (hoverActive) endHover(false);
    userDragging = true;
    slot.classList.add('is-user-dragging');
  }, true);

  const onUserRelease = (event) => {
    if (!event.isTrusted || !userDragging) return;
    userDragging = false;
    slot.classList.remove('is-user-dragging');
    cooldownUntil = performance.now() + 900;
  };

  window.addEventListener('pointermove', onWindowMove, { passive: true });
  window.addEventListener('pointerup', onUserRelease, { passive: true });
  window.addEventListener('pointercancel', onUserRelease, { passive: true });
  window.addEventListener('scroll', () => endHover(false), { passive: true });
  window.addEventListener('blur', () => endHover(false));
  document.addEventListener('mouseleave', () => endHover(true));
}

export async function mountHeroLogoGlass() {
  const mark = document.querySelector('.hero-logo-mark');
  const slot = document.getElementById('hero-logo-glass');
  const canvas = slot?.querySelector('canvas');
  if (!mark || !slot || !canvas) return;
  if (reducedMotion()) return;

  const [logo, glassen] = await Promise.all([
    loadImage('/assets/cinema_samurai_logo.webp?v=4'),
    import('/assets/glassen/index.js'),
  ]);

  const { createGlass, createMaskShape, initGlass } = glassen;
  await initGlass(new URL('/assets/glassen/goo_core_bg.wasm', window.location.href));

  const shape = await createMaskShape({
    resolution: 512,
    draw(pen, size) {
      pen.fillStyle = '#ffffff';
      pen.beginPath();
      pen.arc(size * 0.5, size * 0.5, size * GLASS_RADIUS_UV, 0, Math.PI * 2);
      pen.fill();
    },
  });

  const plate = buildSourceCanvas(logo);
  const source = {
    sample() {
      return { image: plate, version: 1, sampling: 'linear' };
    },
  };

  await createGlass(canvas, {
    source,
    shape,
    appearance: 'dark',
    refraction: 175,
    dispersion: 7,
    highlights: 2.1,
    shadow: 0.85,
  });

  mark.classList.add('is-glass');
  attachHoverPull(slot);
}

mountHeroLogoGlass().catch((error) => {
  console.warn('Hero logo glass unavailable:', error);
});
