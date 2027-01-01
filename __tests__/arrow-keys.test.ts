import { nearestInDirection } from '@/platform/arrow-keys';
import type { Box } from '@/platform/arrow-keys';

const box = (left: number, top: number): Box => ({ left, top, right: left + 100, bottom: top + 50 });

describe('nearestInDirection', () => {
  const from = box(200, 200);
  const right = box(320, 200);
  const below = box(200, 300);
  const farBelowAside = box(600, 260);

  it('moves to the closest control in line', () => {
    const boxes = [farBelowAside, below, right];
    expect(nearestInDirection(from, boxes, 'ArrowDown')).toBe(1);
    expect(nearestInDirection(from, boxes, 'ArrowRight')).toBe(2);
  });

  it('stays put when nothing is in that direction', () => {
    expect(nearestInDirection(from, [right, below], 'ArrowUp')).toBe(-1);
  });
});
