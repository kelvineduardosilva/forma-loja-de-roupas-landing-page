import gsap from 'gsap';

const open = 'inset(0% 0% 0% 0%)';
const mobile = matchMedia('(max-width: 759px)');

function rise(timeline, targets, distance, at = 0, { opacity = .5, duration = .62, stagger = 0 } = {}) {
  if (!targets || targets.length === 0) return;
  timeline.fromTo(targets, { opacity, y: distance }, {
    opacity: 1, y: 0, duration, stagger, clearProps: 'opacity,transform',
  }, at);
}

function revealMask(timeline, target, mask, duration, at = 0) {
  timeline.fromTo(target, { clipPath: mask }, { clipPath: open, duration, clearProps: 'clipPath' }, at);
}

function heading(timeline, title, small) {
  const element = title.closest('.section-heading');
  const intro = element.querySelectorAll('.eyebrow');
  const details = element.querySelectorAll('p:not(.eyebrow), .text-link');
  rise(timeline, intro, small ? 5 : 9, 0, { opacity: .65, duration: .48 });
  rise(timeline, title, small ? 9 : 14, .05, { opacity: .62, duration: .72 });
  revealMask(timeline, title, 'inset(0% 0% 25% 0%)', .69, .05);
  rise(timeline, details, small ? 6 : 10, .18, { opacity: .64, stagger: .08 });
}

function category(timeline, card, small, index) {
  const mask = small ? 'inset(0% 0% 16% 0%)'
    : index % 2 ? 'inset(0% 0% 0% 22%)' : 'inset(0% 22% 0% 0%)';
  revealMask(timeline, card.querySelector('.category-media'), mask, small ? .65 : .84);
  rise(timeline, card.querySelector('.category-caption'), small ? 6 : 11, .13, { opacity: .6 });
}

function product(timeline, card, small) {
  rise(timeline, card.querySelector('.product-media'), small ? 9 : 19, 0, { duration: .68 });
  rise(timeline, card.querySelectorAll('.product-caption > *'), small ? 5 : 9, .11, { opacity: .65, stagger: .032 });
}

function collection(timeline, card, small, index) {
  const media = card.querySelector('a:first-child');
  const image = media.querySelector('img');
  const mask = small ? 'inset(0% 0% 24% 0%)'
    : index ? 'inset(0% 0% 0% 25%)' : 'inset(0% 25% 0% 0%)';
  revealMask(timeline, media, mask, .88);
  timeline.fromTo(image, { scale: small ? 1.025 : 1.05 }, { scale: 1, duration: .97, clearProps: 'transform' }, 0);
  rise(timeline, card.querySelectorAll('h2, p, .text-link'), small ? 6 : 12, .18, { opacity: .65, stagger: .061 });
}

function collectionRow(timeline, row, small) {
  rise(timeline, row, small ? 6 : 10, 0, { opacity: .65 });
  const icon = row.querySelector('svg');
  timeline.fromTo(icon, { opacity: .4 }, { opacity: 1, duration: .58, clearProps: 'opacity' }, .1);
}

function newsletter(timeline, element, small) {
  rise(timeline, element.querySelectorAll('h2, p'), small ? 8 : 12, 0, { opacity: .6, stagger: .09 });
}

function footerMap(timeline, frame) {
  revealMask(timeline, frame, 'inset(0% 0% 16% 0%)', .73);
}

function modest(timeline, element, small) {
  rise(timeline, element, small ? 7 : 12, 0, { opacity: .62 });
}

const recipes = [
  ['.categories-section .section-heading h2, .product-section .section-heading h2, .related .section-heading h2', heading],
  ['.category-card', category, .095],
  ['.product-card', product, .08],
  ['.collection-grid > article', collection, .135],
  ['.collection-links h2', modest],
  ['.newsletter .container > div', newsletter],
  ['.collection-links > div > a', collectionRow, .075],
  ['.benefits .container > div', modest, .062],
  ['.newsletter form', modest],
  ['.footer-brand, .footer-links > nav, .footer-bottom', modest, .07],
  ['.footer-map > :is(h2, p, .footer-whatsapp, .footer-map-link)', modest],
  ['.footer-map-frame', footerMap],
];

export function mountReveals(root) {
  const seen = new WeakSet();
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', context => {
    if (!('IntersectionObserver' in window)) return;
    const pending = new Map();
    const running = new Map();
    const play = context.add(null, (element, recipe, delay, index) => {
      const timeline = gsap.timeline({
        delay,
        defaults: { ease: 'power3.out' },
        onComplete: () => running.delete(element),
      });
      running.set(element, timeline);
      recipe(timeline, element, mobile.matches, index);
    });

    const observer = new IntersectionObserver(entries => {
      const visible = [];
      for (const { target, isIntersecting } of entries) {
        const config = pending.get(target);
        if (!config || !isIntersecting) continue;
        const { top, bottom, left } = target.getBoundingClientRect();
        observer.unobserve(target);
        pending.delete(target);
        seen.add(target);
        if (bottom > 0 && top < innerHeight && !target.matches(':focus-within')) {
          visible.push({ target, config, top, left });
        }
      }
      visible.sort((a, b) => a.top - b.top || a.left - b.left);
      let previous;
      let index = 0;
      for (const item of visible) {
        index = previous?.config === item.config && Math.abs(previous.top - item.top) < 10 ? index + 1 : 0;
        const [, recipe, stagger = 0] = item.config;
        play(item.target, recipe, Math.min(index, 3) * stagger * (mobile.matches ? .72 : 1), index);
        previous = item;
      }
    }, { threshold: .04 });

    for (const config of recipes) {
      for (const element of root.querySelectorAll(config[0])) {
        if (seen.has(element) || element.getBoundingClientRect().top < innerHeight - 42) continue;
        pending.set(element, config);
        observer.observe(element);
      }
    }
    const revealFocus = ({ target }) => {
      const containsFocus = element => (element.closest('.section-heading') ?? element).contains(target);
      for (const element of pending.keys()) {
        if (!containsFocus(element)) continue;
        observer.unobserve(element);
        pending.delete(element);
        seen.add(element);
      }
      for (const [element, timeline] of running) {
        if (containsFocus(element)) timeline.progress(1);
      }
    };
    root.addEventListener('focusin', revealFocus);
    return () => {
      observer.disconnect();
      root.removeEventListener('focusin', revealFocus);
    };
  });
  return () => media.revert();
}
