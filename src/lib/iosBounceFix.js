// Utility to prevent rubber-band bounce and unwanted shifts on iOS PWA Standalone mode
export function setupIOSBouncePrevention() {
  if (typeof window === 'undefined') return;

  let startY = 0;
  let startX = 0;

  // Find scrollable parent element
  const getScrollableParent = (el) => {
    let current = el;
    while (current && current !== document.body && current !== document.documentElement) {
      const style = window.getComputedStyle(current);
      const overflowY = style.overflowY;
      const isScrollable = 
        (overflowY === 'auto' || overflowY === 'scroll') && 
        current.scrollHeight > current.clientHeight;
      if (isScrollable) return current;
      current = current.parentElement;
    }
    return null;
  };

  const onTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    startY = e.touches[0].clientY;
    startX = e.touches[0].clientX;

    const scrollable = getScrollableParent(e.target);
    if (scrollable) {
      // 1-pixel technique: ensures scrollTop is never strictly 0 or strictly at maximum
      // when drag starts, so WebKit never delegates overscroll to root window
      if (scrollable.scrollTop <= 0) {
        scrollable.scrollTop = 1;
      } else if (scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight) {
        scrollable.scrollTop = scrollable.scrollHeight - scrollable.clientHeight - 1;
      }
    }
  };

  const onTouchMove = (e) => {
    if (e.touches.length !== 1) return;
    const currentY = e.touches[0].clientY;
    const currentX = e.touches[0].clientX;
    const deltaY = currentY - startY;
    const deltaX = currentX - startX;

    const scrollable = getScrollableParent(e.target);

    // If target is NOT inside an element that actually has scrollable content:
    // Prevent default so iOS does NOT rubber-band the entire webview!
    if (!scrollable) {
      // Allow input/textarea cursor positioning and selection
      if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        if (e.cancelable) e.preventDefault();
      }
      return;
    }

    // Inside a scrollable element:
    // If movement is predominantly horizontal, block to prevent horizontal rubber-band shifting!
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      if (e.cancelable) e.preventDefault();
      return;
    }

    // Prevent vertical rubber-band at boundaries
    const isAtTop = scrollable.scrollTop <= 0;
    const isAtBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight;

    if ((isAtTop && deltaY > 0) || (isAtBottom && deltaY < 0)) {
      if (e.cancelable) e.preventDefault();
    }
  };

  document.addEventListener('touchstart', onTouchStart, { passive: true });
  document.addEventListener('touchmove', onTouchMove, { passive: false });
}
