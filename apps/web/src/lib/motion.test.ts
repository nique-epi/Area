import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  EASE_IN_EXPO,
  EASE_OUT_EXPO,
  SLIDE_IN_MS,
  SLIDE_OUT_MS,
  slideIn,
  slideOut,
} from '@/lib/motion';

function animatedNode(height = 200) {
  const finished = Promise.resolve();
  const cancel = vi.fn();
  const node = document.createElement('div');
  Object.defineProperty(node, 'offsetHeight', { value: height });
  const animate = vi.fn(() => ({ finished }));
  Object.assign(node, {
    animate,
    getAnimations: () => [{ cancel }],
  });
  return { node, animate, cancel };
}

function reduceMotion(reduce: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: reduce })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('slideOut', () => {
  test('slides the node out to the left on an exponential ease-in', async () => {
    reduceMotion(false);
    const { node, animate } = animatedNode();

    await slideOut(node);

    expect(animate).toHaveBeenCalledWith(
      [
        { transform: 'translateX(0)', opacity: 1 },
        { transform: 'translateX(-48px)', opacity: 0 },
      ],
      { duration: SLIDE_OUT_MS, easing: EASE_IN_EXPO, fill: 'forwards' },
    );
  });

  test('does not move anything when the system asks for reduced motion', async () => {
    reduceMotion(true);
    const { node, animate } = animatedNode();

    await slideOut(node);

    expect(animate).not.toHaveBeenCalled();
  });
});

describe('slideIn', () => {
  test('grows from the old height and slides in from the right on an exponential ease-out', () => {
    reduceMotion(false);
    const { node, animate, cancel } = animatedNode(140);

    slideIn(node, 320);

    expect(cancel).toHaveBeenCalled();
    expect(animate).toHaveBeenCalledWith(
      [
        { height: '320px', transform: 'translateX(48px)', opacity: 0 },
        { height: '140px', transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: SLIDE_IN_MS, easing: EASE_OUT_EXPO },
    );
  });

  test('still clears the slide-out under reduced motion, so the new content shows', () => {
    reduceMotion(true);
    const { node, animate, cancel } = animatedNode();

    slideIn(node, 320);

    expect(cancel).toHaveBeenCalled();
    expect(animate).not.toHaveBeenCalled();
  });
});
