import { useEffect } from 'react';

/** Space plays or pauses when no button has focus. N and P change song. */
export function usePlaybackShortcuts(controls: {
  toggle: () => void;
  next: () => void;
  previous: () => void;
}): void {
  const { toggle, next, previous } = controls;
  useEffect(() => {
    if (typeof document === 'undefined') return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
      const focused = document.activeElement;
      if (event.key === ' ' && (!focused || focused === document.body)) {
        event.preventDefault();
        toggle();
      } else if (event.key.toLowerCase() === 'n') next();
      else if (event.key.toLowerCase() === 'p') previous();
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [toggle, next, previous]);
}
