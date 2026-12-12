export const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';

export const EASE_IN_EXPO = 'cubic-bezier(0.7, 0, 0.84, 0)';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const SLIDE_DISTANCE = '48px';

export const SLIDE_OUT_MS = 260;

export const SLIDE_IN_MS = 700;

function canAnimate(node: HTMLElement): boolean {
  const reducesMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia(REDUCED_MOTION_QUERY).matches;
  return typeof node.animate === 'function' && !reducesMotion;
}

export async function slideOut(node: HTMLElement): Promise<void> {
  if (!canAnimate(node)) return;
  await node
    .animate(
      [
        { transform: 'translateX(0)', opacity: 1 },
        { transform: `translateX(-${SLIDE_DISTANCE})`, opacity: 0 },
      ],
      { duration: SLIDE_OUT_MS, easing: EASE_IN_EXPO, fill: 'forwards' },
    )
    .finished.catch(() => undefined);
}

export function slideIn(node: HTMLElement, fromHeight: number): void {
  if (typeof node.getAnimations === 'function') {
    for (const animation of node.getAnimations()) animation.cancel();
  }
  if (!canAnimate(node)) return;
  node.style.overflow = 'hidden';
  const animation = node.animate(
    [
      {
        height: `${fromHeight}px`,
        transform: `translateX(${SLIDE_DISTANCE})`,
        opacity: 0,
      },
      {
        height: `${node.offsetHeight}px`,
        transform: 'translateX(0)',
        opacity: 1,
      },
    ],
    { duration: SLIDE_IN_MS, easing: EASE_OUT_EXPO },
  );
  animation.finished
    .catch(() => undefined)
    .finally(() => {
      node.style.overflow = '';
    });
}
