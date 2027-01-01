import { useEffect } from 'react';

const FOCUSABLE = 'button, a[href], input, [role="button"], [tabindex="0"]';

/** Give the most useful control on a screen this id, and the first arrow press lands on it. */
export const FIRST_FOCUS_ID = 'first-focus';

type Direction = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Index of the closest box in that direction, or -1. Boxes in line with the current one win. */
export function nearestInDirection(from: Box, boxes: readonly Box[], direction: Direction): number {
  const vertical = direction === 'ArrowUp' || direction === 'ArrowDown';
  let best = -1;
  let bestScore = Infinity;

  boxes.forEach((box, index) => {
    const gap = {
      ArrowUp: from.top - box.bottom,
      ArrowDown: box.top - from.bottom,
      ArrowLeft: from.left - box.right,
      ArrowRight: box.left - from.right,
    }[direction];
    if (gap < -2) return;

    const offset = vertical
      ? Math.max(0, box.left - from.right, from.left - box.right)
      : Math.max(0, box.top - from.bottom, from.top - box.bottom);
    const centre = vertical
      ? Math.abs((box.left + box.right - from.left - from.right) / 2)
      : Math.abs((box.top + box.bottom - from.top - from.bottom) / 2);
    const score = gap + offset * 2 + centre * 0.1;
    if (score < bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}

function isVisible(element: HTMLElement): boolean {
  const { width, height } = element.getBoundingClientRect();
  return (
    width > 0 &&
    height > 0 &&
    !element.matches(':disabled, [aria-disabled="true"]') &&
    !element.closest('[aria-hidden="true"], [inert]') &&
    getComputedStyle(element).visibility !== 'hidden'
  );
}

/** Lets a TV remote's D-pad, or a keyboard's arrow keys, move between controls. */
export function useArrowKeyNavigation(): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    function onKeyDown(event: KeyboardEvent) {
      if (!event.key.startsWith('Arrow') || event.ctrlKey || event.altKey || event.metaKey) return;
      const direction = event.key as Direction;
      const current = document.activeElement;
      // Sliders and text boxes need left and right for themselves.
      const sideways = direction === 'ArrowLeft' || direction === 'ArrowRight';
      if (sideways && current instanceof HTMLInputElement) return;

      const elements = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(isVisible);
      let target: HTMLElement | undefined;
      if (current instanceof HTMLElement && elements.includes(current)) {
        const others = elements.filter((element) => element !== current);
        const boxes = others.map((element) => element.getBoundingClientRect());
        target = others[nearestInDirection(current.getBoundingClientRect(), boxes, direction)];
      } else {
        target = document.getElementById(FIRST_FOCUS_ID) ?? elements[0];
      }
      if (!target) return;
      event.preventDefault();
      target.focus();
      target.scrollIntoView({ block: 'nearest' });
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
}
