export const reduceMotion = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const finePointer = (): boolean => matchMedia("(hover: hover) and (pointer: fine)").matches;

export function onReduceMotion(callback: () => void): void {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const change = (event: MediaQueryListEvent) => {
    if (!event.matches) return;
    media.removeEventListener("change", change);
    callback();
  };
  media.addEventListener("change", change);
}
