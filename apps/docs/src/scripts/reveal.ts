const REVEALED = 'is-revealed';
const READY_ATTRIBUTE = 'data-reveal-ready';

const reveal = (figure: Element) => figure.classList.add(REVEALED);

const replay = (figure: Element) => {
  figure.classList.remove(REVEALED);
  requestAnimationFrame(() => requestAnimationFrame(() => reveal(figure)));
};

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        reveal(entry.target);
        observer.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.4 },
);

for (const figure of document.querySelectorAll('[data-reveal]')) {
  figure.setAttribute(READY_ATTRIBUTE, '');
  observer.observe(figure);
  figure
    .querySelector('[data-replay]')
    ?.addEventListener('click', () => replay(figure));
}
