// Older WebKit lacks overscroll-behavior. Cancel only vertical swipes that
// cannot be consumed by a scrollable ancestor. Leave editing and zoom native.
export function setupIOSBouncePrevention(root) {
  if (CSS.supports('overscroll-behavior', 'none') || !navigator.maxTouchPoints) return;

  let previous;
  function start(event) {
    previous = event.touches.length === 1 ? event.touches[0] : null;
  }
  function move(event) {
    const last = previous;
    start(event);
    if (!last || !previous || !event.cancelable) return;
    const dy = previous.clientY - last.clientY;
    if (Math.abs(dy) <= Math.abs(previous.clientX - last.clientX)) return;
    if (event.target.closest('input, textarea, [contenteditable=true]') || !window.getSelection()?.isCollapsed) return;

    for (let node = event.target; node && node !== root; node = node.parentElement) {
      const limit = node.scrollHeight - node.clientHeight;
      if (limit <= 0 || !/^(auto|scroll)$/.test(getComputedStyle(node).overflowY)) continue;
      if (dy > 0 ? node.scrollTop > 0 : node.scrollTop < limit - .5) return;
    }
    event.preventDefault();
  }
  root.addEventListener('touchstart', start, { passive: true });
  root.addEventListener('touchmove', move, { passive: false });
  return () => {
    root.removeEventListener('touchstart', start);
    root.removeEventListener('touchmove', move);
  };
}
