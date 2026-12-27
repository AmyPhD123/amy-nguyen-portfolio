/* ------------------------------------------------------------------
   Lightweight global motion controller
   Progressive enhancement only. Content is visible without JavaScript.
   No animation libraries. Native scrolling is preserved.
------------------------------------------------------------------ */

const html = document.documentElement;
const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktopQuery = window.matchMedia('(min-width: 1024px)');
const tabletQuery = window.matchMedia('(min-width: 768px)');

const SPECIAL = new Set([
  'hero-eyebrow',
  'page-eyebrow',
  'parallax',
  'timeline',
  'sticky-media',
  'chapter-indicator',
  'chapter-crossfade',
]);

let cleanups: Array<() => void> = [];
let initialized = false;

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function addListener(
  target: EventTarget,
  type: string,
  handler: EventListener,
  options?: AddEventListenerOptions,
): void {
  target.addEventListener(type, handler, options);
  cleanups.push(() => target.removeEventListener(type, handler, options));
}

function motionKey(el: HTMLElement): string {
  const type = el.dataset.motion ?? '';
  if (type && !SPECIAL.has(type) && type !== 'divider') return `m:${type}`;
  if (el.hasAttribute('data-motion-image')) return 'image';
  return '';
}

function staggerDelay(el: HTMLElement, step: number): number {
  const key = motionKey(el);
  const parent = el.parentElement;
  if (!key || !parent) return 0;
  const siblings = Array.from(parent.children).filter(
    (child) => child instanceof HTMLElement && motionKey(child) === key,
  );
  if (siblings.length < 2 || siblings.length > 24) return 0;
  const index = siblings.indexOf(el);
  return Math.min(index, 5) * step;
}

function init(): void {
  if (initialized) return;
  if (!('IntersectionObserver' in window)) return;

  initialized = true;
  html.classList.add('motion-ready');
  html.classList.remove('motion-reduced');

  const maxWidth = window.innerWidth;
  const staggerStep = maxWidth >= 1024 ? 70 : tabletQuery.matches ? 60 : 45;

  /* ---------------- Reveal observer (shared) ---------------- */
  const revealTargets: HTMLElement[] = [];
  document.querySelectorAll<HTMLElement>('[data-motion]').forEach((el) => {
    const type = el.dataset.motion ?? '';
    if (!SPECIAL.has(type)) revealTargets.push(el);
  });
  document.querySelectorAll<HTMLElement>('[data-motion-image]').forEach((el) => {
    revealTargets.push(el);
  });

  const delays = new Map<HTMLElement, number>();
  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        revealObserver.unobserve(el);
        const delay = delays.get(el) ?? 0;
        if (delay > 0) el.style.setProperty('--motion-delay', `${delay}ms`);
        el.dataset.motionState = 'revealed';
        delays.delete(el);
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
  );
  cleanups.push(() => revealObserver.disconnect());

  for (const el of revealTargets) {
    if (el.dataset.motionState === 'revealed') continue;
    delays.set(el, staggerDelay(el, staggerStep));
    el.dataset.motionState = 'pending';
    revealObserver.observe(el);
  }

  /* ---------------- MC-09 Reading progress (M2/M3 only) ---------------- */
  const tier = document.body.dataset.motionTier ?? 'm1';
  let progressFill: HTMLElement | null = null;
  if (tier === 'm2' || tier === 'm3') {
    const bar = document.createElement('div');
    bar.className = 'motion-progress';
    bar.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span');
    bar.appendChild(fill);
    document.body.appendChild(bar);
    progressFill = fill;
    cleanups.push(() => bar.remove());
  }

  /* ---------------- Element sets ---------------- */
  const timelineEls = Array.from(
    document.querySelectorAll<HTMLElement>('[data-motion="timeline"]'),
  );
  const parallaxEls = Array.from(
    document.querySelectorAll<HTMLElement>('[data-motion="parallax"]'),
  );
  const stickyEls = Array.from(
    document.querySelectorAll<HTMLElement>('[data-motion="sticky-media"]'),
  );
  const crossfadeEls = Array.from(
    document.querySelectorAll<HTMLElement>('[data-motion="chapter-crossfade"]'),
  );

  /* ---------------- MC-07 Conditional sticky media ---------------- */
  const updateSticky = (): void => {
    const allowed = desktopQuery.matches && window.innerHeight >= 620;
    for (const el of stickyEls) {
      const parent = el.parentElement;
      const fits =
        allowed && parent !== null && parent.offsetHeight > el.offsetHeight + 160;
      if (fits) el.setAttribute('data-sticky-active', '');
      else el.removeAttribute('data-sticky-active');
    }
  };

  /* ---------------- Scroll frame (rAF, passive) ---------------- */
  let rafId = 0;
  const tick = (): void => {
    rafId = 0;
    const vh = window.innerHeight;

    if (progressFill) {
      const maxScroll = document.documentElement.scrollHeight - vh;
      const ratio = maxScroll > 0 ? clamp(window.scrollY / maxScroll) : 0;
      progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    for (const el of timelineEls) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) continue;
      const progress = clamp((vh * 0.62 - rect.top) / Math.max(rect.height, 1));
      el.style.setProperty('--timeline-progress', progress.toFixed(3));
    }

    const desktop = desktopQuery.matches;
    for (const el of parallaxEls) {
      const img = el.querySelector<HTMLElement>('img');
      if (!img) continue;
      if (!desktop) {
        img.style.removeProperty('--parallax-y');
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > vh + 80) continue;
      const offset = (rect.top + rect.height / 2 - vh / 2) / vh;
      const y = Math.max(-10, Math.min(10, offset * -16));
      img.style.setProperty('--parallax-y', `${y.toFixed(2)}px`);
    }

    for (const el of crossfadeEls) {
      const items = Array.from(
        el.querySelectorAll<HTMLElement>('[data-crossfade-item]'),
      );
      if (items.length < 2) continue;
      if (!desktop) {
        el.removeAttribute('data-crossfade-active');
        continue;
      }
      const section = el.closest('section') ?? el;
      const rect = section.getBoundingClientRect();
      const progress = clamp((vh * 0.5 - rect.top) / Math.max(rect.height, 1));
      const index = Math.min(items.length - 1, Math.floor(progress * items.length));
      el.setAttribute('data-crossfade-active', '');
      items.forEach((item, i) => item.classList.toggle('is-active', i === index));
    }
  };

  const requestTick = (): void => {
    if (!rafId) rafId = requestAnimationFrame(tick);
  };
  cleanups.push(() => {
    if (rafId) cancelAnimationFrame(rafId);
  });

  /* ---------------- MC-08 Active chapter indicator ---------------- */
  const indicators = Array.from(
    document.querySelectorAll<HTMLElement>('[data-motion="chapter-indicator"]'),
  );
  for (const nav of indicators) {
    const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));
    const pairs = links
      .map((link) => ({
        link,
        target: document.getElementById(link.hash.slice(1)),
      }))
      .filter((pair): pair is { link: HTMLAnchorElement; target: HTMLElement } =>
        pair.target !== null,
      );
    if (pairs.length === 0) continue;
    const chapterObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = (entry.target as HTMLElement).id;
          for (const { link, target } of pairs) {
            const active = target.id === id;
            link.classList.toggle('is-active', active);
            if (active) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
          }
        }
      },
      { rootMargin: '-40% 0px -55% 0px', threshold: 0 },
    );
    for (const { target } of pairs) chapterObserver.observe(target);
    cleanups.push(() => chapterObserver.disconnect());
  }

  /* ---------------- Listeners ---------------- */
  addListener(window, 'scroll', requestTick, { passive: true });
  addListener(window, 'resize', () => {
    updateSticky();
    requestTick();
  });
  addListener(desktopQuery, 'change', () => {
    updateSticky();
    requestTick();
  });

  updateSticky();
  tick();
}

function destroy(): void {
  for (const fn of cleanups) fn();
  cleanups = [];
  initialized = false;
  html.classList.remove('motion-ready');
}

function applyPreference(): void {
  if (reduceQuery.matches) {
    destroy();
    html.classList.add('motion-reduced');
    document.querySelectorAll<HTMLElement>('[data-motion-state]').forEach((el) => {
      el.dataset.motionState = 'revealed';
    });
  } else {
    html.classList.remove('motion-reduced');
    enable();
  }
}

/** Never leave content hidden if motion initialization fails. */
function enable(): void {
  try {
    init();
  } catch {
    destroy();
    document.querySelectorAll<HTMLElement>('[data-motion-state]').forEach((el) => {
      el.dataset.motionState = 'revealed';
    });
  }
}

applyPreference();
reduceQuery.addEventListener('change', applyPreference);
