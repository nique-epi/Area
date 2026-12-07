const PLAYING = 'is-playing';
const PLAY_MILLISECONDS = 4500;

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add(PLAYING);
        setTimeout(
          () => entry.target.classList.remove(PLAYING),
          PLAY_MILLISECONDS,
        );
        observer.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.4 },
);

for (const diagram of document.querySelectorAll('.mermaid')) {
  observer.observe(diagram);
}
