export function mobileViewport() {
  return navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;
}

export function viewportSize() {
  const view = window.visualViewport;
  return {
    height: view?.height ?? window.innerHeight,
    width: view?.width ?? window.innerWidth,
    top: view?.offsetTop ?? 0,
    left: view?.offsetLeft ?? 0,
  };
}

// Safari can pan the visual viewport while Chrome resizes the layout viewport.
// Sample both position and size until the keyboard animation has stopped.
export function waitForKeyboard(resting, blurredAt, signal) {
  return new Promise(resolve => {
    let previous = viewportSize();
    let stableSince = performance.now();
    let frame;
    const deadline = setTimeout(finish, 2000);

    function finish() {
      cancelAnimationFrame(frame);
      clearTimeout(deadline);
      signal.removeEventListener('abort', finish);
      resolve();
    }

    function sample() {
      const now = performance.now();
      const view = viewportSize();
      if (Object.keys(view).some(key => Math.abs(view[key] - previous[key]) > .5)) {
        stableSince = now;
        previous = view;
      }

      // Discard the old height after rotation. Browser chrome may also change.
      const comparable = resting && Math.abs(resting.width - view.width) < 20;
      const recovered = !comparable || view.height >= resting.height - 64;
      const keyboardHeight = navigator.virtualKeyboard?.boundingRect?.height ?? 0;
      if (recovered && !keyboardHeight && now - stableSince >= 150 && now - blurredAt >= 400) {
        finish();
      } else {
        frame = requestAnimationFrame(sample);
      }
    }

    signal.addEventListener('abort', finish, { once: true });
    frame = requestAnimationFrame(sample);
  });
}
