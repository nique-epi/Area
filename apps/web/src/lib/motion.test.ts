import { afterEach, describe, expect, test } from 'vitest';
import {
  EASE_IN_EXPO,
  EASE_OUT_EXPO,
  SLIDE_IN_MS,
  SLIDE_OUT_MS,
  slideIn,
  slideOut,
} from '@/lib/motion';

class ControlledAnimation {
  readonly finished: Promise<void>;
  isCancelled = false;
  finish = () => {};
  cancel = () => {};

  constructor(
    readonly keyframes: unknown,
    readonly timing: unknown,
  ) {
    this.finished = new Promise((resolve, reject) => {
      this.finish = resolve;
      this.cancel = () => {
        this.isCancelled = true;
        reject(new DOMException('The animation was cancelled', 'AbortError'));
      };
    });
  }
}

function animatedNode(height = 200) {
  const node = document.createElement('div');
  const played: ControlledAnimation[] = [];
  Object.defineProperty(node, 'offsetHeight', { value: height });
  Object.assign(node, {
    animate: (keyframes: unknown, timing: unknown) => {
      const animation = new ControlledAnimation(keyframes, timing);
      played.push(animation);
      return animation;
    },
    getAnimations: () => played.filter((animation) => !animation.isCancelled),
  });
  return { node, played };
}

function settle() {
  return new Promise((resolve) => setTimeout(resolve));
}

function askForReducedMotion() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
    }),
  });
}

afterEach(() => {
  Reflect.deleteProperty(window, 'matchMedia');
});

describe('slideOut', () => {
  test('slides the node out to the left on an exponential ease-in', () => {
    const { node, played } = animatedNode();

    slideOut(node);

    expect(played).toHaveLength(1);
    expect(played[0].keyframes).toEqual([
      { transform: 'translateX(0)', opacity: 1 },
      { transform: 'translateX(-48px)', opacity: 0 },
    ]);
    expect(played[0].timing).toEqual({
      duration: SLIDE_OUT_MS,
      easing: EASE_IN_EXPO,
      fill: 'forwards',
    });
  });

  test.each([
    ['completes', 'finish'],
    ['is cancelled', 'cancel'],
  ] as const)('holds the caller until the exit %s', async (_case, end) => {
    const { node, played } = animatedNode();
    let isDone = false;

    const exit = slideOut(node).then(() => {
      isDone = true;
    });
    await settle();
    expect(isDone).toBe(false);

    played[0][end]();
    await exit;
    expect(isDone).toBe(true);
  });

  test('does not move anything when the system asks for reduced motion', async () => {
    askForReducedMotion();
    const { node, played } = animatedNode();

    await slideOut(node);

    expect(played).toEqual([]);
  });
});

describe('slideIn', () => {
  test('replaces the exit, grows from the old height and slides in from the right on an exponential ease-out', () => {
    const { node, played } = animatedNode(140);
    slideOut(node);

    slideIn(node, 320);

    expect(played).toHaveLength(2);
    expect(played[0].isCancelled).toBe(true);
    expect(played[1].keyframes).toEqual([
      { height: '320px', transform: 'translateX(48px)', opacity: 0 },
      { height: '140px', transform: 'translateX(0)', opacity: 1 },
    ]);
    expect(played[1].timing).toEqual({
      duration: SLIDE_IN_MS,
      easing: EASE_OUT_EXPO,
    });
  });

  test.each([
    ['completes', 'finish'],
    ['is cancelled', 'cancel'],
  ] as const)(
    'clips the content only until the entrance %s',
    async (_case, end) => {
      const { node, played } = animatedNode();

      slideIn(node, 320);
      await settle();
      expect(node.style.overflow).toBe('hidden');

      played[0][end]();
      await settle();
      expect(node.style.overflow).toBe('');
    },
  );

  test('still clears the exit under reduced motion, so the new content shows', () => {
    const { node, played } = animatedNode();
    slideOut(node);
    askForReducedMotion();

    slideIn(node, 320);

    expect(played).toHaveLength(1);
    expect(played[0].isCancelled).toBe(true);
  });
});
