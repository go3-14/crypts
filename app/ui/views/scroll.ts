// Moves only the container's scrollTop so that the target is visible inside it.
// Scrolls only the container. Element-scrolling APIs are avoided because they can also move the whole page during playback.
export function keepInView(
  container: HTMLElement,
  target: HTMLElement,
  pad = 8,
): void {
  const frame = container.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  // Offset of the target inside the scrollable content, in the container's own coordinates.
  const top = box.top - frame.top - container.clientTop + container.scrollTop;
  const bottom = top + box.height;
  if (top < container.scrollTop) {
    container.scrollTop = Math.max(0, top - pad);
  } else if (bottom > container.scrollTop + container.clientHeight) {
    container.scrollTop = bottom - container.clientHeight + pad;
  }
}
