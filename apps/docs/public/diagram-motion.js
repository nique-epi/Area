const PLAYING = 'is-playing';
const PLAY_MILLISECONDS = 4500;

const playOnView = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add(PLAYING);
        setTimeout(
          () => entry.target.classList.remove(PLAYING),
          PLAY_MILLISECONDS,
        );
        playOnView.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.4 },
);

for (const diagram of document.querySelectorAll('.mermaid')) {
  playOnView.observe(diagram);
}
