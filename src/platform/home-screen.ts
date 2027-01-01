/**
 * True in an iPhone or iPad browser tab. Songs saved there don't carry over to the Home Screen
 * app, and Safari can clear them when the site isn't used for a while.
 */
export function shouldAddToHomeScreen(): boolean {
  if (typeof navigator === 'undefined') return false;
  const iPad = navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1;
  const iPhoneOrPad = iPad || /iPhone|iPad|iPod/.test(navigator.userAgent);
  return iPhoneOrPad && !matchMedia('(display-mode: standalone)').matches;
}
