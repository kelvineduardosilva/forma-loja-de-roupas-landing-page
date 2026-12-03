import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { icon } from './ui.js';

gsap.registerPlugin(ScrollTrigger);
const openMask = 'inset(0% 0% 0% 0%)';
const curtainTop = 'inset(0% 0% 100% 0%)';
const curtainBottom = 'inset(100% 0% 0% 0%)';
const select = (root, selector) => [...root.querySelectorAll(selector)];

function hydrate(image) {
  if (!image.dataset.src) return;
  image.srcset = image.dataset.srcset;
  image.src = image.dataset.src;
  delete image.dataset.srcset;
  delete image.dataset.src;
}
function mountHero(root) {
  const media = gsap.matchMedia();
  const controls = select(root, '[data-campaign-select]');
  const pause = root.querySelector('[data-campaign-pause]');
  let active = 0;
  let userPaused = false;
  media.add({
    mobile: '(max-width: 759px)', desktop: '(min-width: 760px)',
    reduce: '(prefers-reduced-motion: reduce)',
  }, context => {
    const { mobile, reduce } = context.conditions;
    const panels = select(root, mobile ? '.hero-mobile .hero-panel' : '.hero-desktop .hero-panel');
    const grids = root.querySelector(mobile ? '.hero-mobile' : '.hero-desktop');
    const layers = [0, 1].map(i => panels.map(panel => panel.querySelector('[data-layer="' + i + '"]')));
    layers[active].forEach(hydrate);
    const text = select(root, 'h1 .mask-line > span');
    let visible = true;
    let disposed = false;
    let busy = false;
    let pending;
    let timer, loadTimer, drift, transition, intro;
    function show(index) {
      gsap.set(layers[index], { autoAlpha: 1, zIndex: 2, clipPath: openMask });
      gsap.set(layers[1 - index], { autoAlpha: 0, zIndex: 1 });
      layers.forEach((group, layer) => group.forEach(image => image.setAttribute('aria-hidden', String(layer !== index))));
      root.dataset.campaign = String(index);
      controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    }
    function updatePause() {
      pause.hidden = reduce;
      pause.innerHTML = icon(userPaused ? 'Play' : 'Pause');
      pause.setAttribute('aria-label', userPaused ? 'Retomar campanhas' : 'Pausar campanhas');
    }
    function sync() {
      clearTimeout(timer);
      const running = visible && !document.hidden && !userPaused && !reduce;
      drift?.paused(!running);
      if (!busy && running) timer = setTimeout(() => swap(1 - active), 7100);
    }
    function startDrift() {
      drift?.kill();
      const next = pending;
      pending = undefined;
      if (next != null && next !== active) { swap(next); return; }
      if (!reduce) {
        drift = gsap.to(layers[active], { scale: 1.036, yPercent: -0.45, duration: 10.5, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.15 });
      }
      sync();
    }
    async function swap(index, manual = false) {
      if (disposed) return;
      if (busy) {
        if (manual) pending = index;
        return;
      }
      if (index === active) return;
      busy = true;
      clearTimeout(timer);
      const incoming = layers[index];
      incoming.forEach(hydrate);
      const ready = await Promise.all(incoming.map(image => image.decode().then(() => true, () => false)));
      if (disposed) return;
      if (!ready.every(Boolean)) { busy = false; sync(); return; }
      if (reduce) { active = index; show(active); busy = false; return; }
      drift?.kill();
      gsap.set(incoming, { autoAlpha: 1, zIndex: 3, scale: 1.07, yPercent: 1.1 });
      transition = gsap.timeline({
        onComplete: () => {
          active = index;
          show(active);
          busy = false;
          startDrift();
        },
      });
      incoming.forEach((image, i) => {
        const delay = mobile || i === 1 ? 0 : i === 0 ? .13 : .23;
        transition.fromTo(image, { clipPath: mobile || i === 1 ? curtainTop : curtainBottom }, { clipPath: openMask, scale: 1, yPercent: 0, duration: .95, ease: 'power3.inOut' }, delay);
      });
      if (!mobile) transition.to(grids, { gridTemplateColumns: index ? '31fr 38fr 31fr' : '28fr 44fr 28fr', duration: .85, ease: 'power3.inOut' }, .16);
    }
    const selectCampaign = event => swap(Number(event.currentTarget.dataset.campaignSelect), true);
    const changePause = () => { userPaused = !userPaused; updatePause(); sync(); };
    controls.forEach(button => button.addEventListener('click', selectCampaign));
    pause.addEventListener('click', changePause);
    document.addEventListener('visibilitychange', sync);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: .12 });
    observer.observe(root);
    show(active);
    updatePause();
    if (!reduce) {
      busy = true;
      const others = select(root, '.hero-kicker, .hero-description, .hero-actions, .hero-controls');
      const shade = root.querySelector('.hero-shade');
      const panelMask = i => i === 1 ? curtainTop : curtainBottom;
      gsap.set(panels, { clipPath: panelMask });
      gsap.set(layers[active], { scale: 1.075, yPercent: 1.1 });
      gsap.set(text, { yPercent: 104 });
      gsap.set(others, { opacity: 0, y: 10 });
      gsap.set(shade, { opacity: 0 });
      if (!mobile) gsap.set(grids, { gridTemplateColumns: '33.25fr 33.5fr 33.25fr' });
      intro = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: () => { busy = false; startDrift(); } });
      panels.forEach((panel, i) => {
        intro.fromTo(panel, { clipPath: panelMask(i) }, { clipPath: openMask, duration: .9, immediateRender: false }, .08 + .15 * i);
        intro.to(layers[active][i], { scale: 1, yPercent: 0, duration: 1.13 }, .08 + .15 * i);
      });
      if (!mobile) intro.fromTo(grids, { gridTemplateColumns: '33.25fr 33.5fr 33.25fr' }, { gridTemplateColumns: '28fr 44fr 28fr', duration: .84, ease: 'power3.inOut' }, .68);
      intro.to(shade, { opacity: 1, duration: .55 }, .33)
        .to(text, { yPercent: 0, duration: .8, stagger: .12 }, .84)
        .to(others, { opacity: 1, y: 0, duration: .55, stagger: .12 }, 1.03);
      loadTimer = setTimeout(() => layers[1 - active].forEach(hydrate), 2200);
    }
    root.classList.remove('hero-preparing');
    return () => {
      disposed = true;
      observer.disconnect();
      clearTimeout(timer);
      clearTimeout(loadTimer);
      intro?.kill();
      drift?.kill();
      transition?.kill();
      gsap.set([...layers.flat(), grids], { clearProps: 'transform,visibility,opacity,zIndex,clipPath,gridTemplateColumns' });
      controls.forEach(button => button.removeEventListener('click', selectCampaign));
      pause.removeEventListener('click', changePause);
      document.removeEventListener('visibilitychange', sync);
    };
  }, root);
  return () => media.revert();
}

function mountEditorial(root) {
  const media = gsap.matchMedia();
  const stage = root.querySelector('.editorial-stage');
  const panorama = root.querySelector('.editorial-panorama');
  const panoramaImage = panorama.querySelector('img');
  const cards = select(root, '.editorial-card');
  const copies = select(root, '.editorial-card-copy');
  media.add({
    mobile: '(max-width: 759px)', desktop: '(min-width: 760px)',
    reduce: '(prefers-reduced-motion: reduce)',
  }, ({ conditions }) => {
    if (conditions.reduce) return;
    const mobile = conditions.mobile;
    root.classList.add('editorial-motion');
    const nav = document.querySelector('.nav-shell');
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        id: 'forma-editorial',
        trigger: root,
        pin: stage,
        start: () => 'top ' + nav.offsetHeight + 'px',
        end: () => '+=' + Math.round(window.innerHeight * (mobile ? 1.05 : 1.32)),
        scrub: mobile ? .24 : .38,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });
    const cardMask = i => mobile ? curtainBottom : i === 0 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)';
    const maskedText = select(panorama, '.mask-line > span');
    const caption = panorama.querySelector('p');
    gsap.set(cards, { clipPath: (_, i) => cardMask(i) });
    gsap.set(copies, { autoAlpha: 0, y: 18 });
    gsap.set(maskedText, { yPercent: 105 });
    gsap.set(caption, { autoAlpha: 0, y: 12 });
    const setLinks = () => copies.forEach((copy, i) => { copy.inert = timeline.time() < (mobile && i === 1 ? 2.65 : 2.25); });
    timeline.eventCallback('onUpdate', setLinks);
    setLinks();
    timeline.fromTo(panorama, { clipPath: mobile ? 'inset(5% 5% 5% 5%)' : 'inset(3% 7% 3% 7%)' }, { clipPath: openMask, duration: .95 }, 0)
      .fromTo(panoramaImage, { scale: 1.035, yPercent: -1 }, { scale: 1.105, yPercent: 0, duration: 1.17 }, 0)
      .to(maskedText, { yPercent: 0, duration: .65, stagger: .12 }, .25)
      .to(caption, { autoAlpha: 1, y: 0, duration: .5 }, .62)
      .to(panorama.querySelector('.editorial-copy'), { autoAlpha: 0, y: -16, duration: .32 }, 1.36)
      .fromTo(cards[0], { clipPath: cardMask(0) }, { clipPath: openMask, duration: .88 }, 1.52)
      .fromTo(cards[1], { clipPath: cardMask(1) }, { clipPath: openMask, duration: .88 }, mobile ? 1.91 : 1.61)
      .fromTo(select(root, '.editorial-card img'), { scale: 1.09 }, { scale: 1, duration: 1.05, stagger: mobile ? .33 : .1 }, 1.48)
      .to(copies[0], { autoAlpha: 1, y: 0, duration: .45 }, 2.19)
      .to(copies[1], { autoAlpha: 1, y: 0, duration: .45 }, mobile ? 2.65 : 2.27)
      .to({}, { duration: .55 });
    document.fonts?.ready.then(() => { if (root.isConnected && root.classList.contains('editorial-motion')) ScrollTrigger.refresh(); });
    return () => {
      root.classList.remove('editorial-motion');
      copies.forEach(copy => { copy.inert = false; });
    };
  }, root);
  return () => media.revert();
}
export function mountMotion(main) {
  const stopHero = mountHero(main.querySelector('.hero'));
  const stopEditorial = mountEditorial(main.querySelector('.editorial'));
  return () => { stopHero(); stopEditorial(); };
}

