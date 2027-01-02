import { viewportSize } from './keyboardViewport';
import { setupIOSBouncePrevention } from './iosBounceFix';

// Keep the layout viewport (artwork) separate from Safari's pannable visual
// viewport (dialogs and the active editor). Never resize the page for pinch zoom.
export function installAppViewport() {
  const root = document.getElementById('root');
  const view = window.visualViewport;
  const dynamic = CSS.supports('height', '100dvh');
  const releaseBounceGuard = setupIOSBouncePrevention(root);
  let editor;
  let frame;
  let settle;

  function sync() {
    frame = null;
    if (document.hidden || (view && Math.abs(view.scale - 1) > .01)) return;
    const { height, width, top, left } = viewportSize();
    if (!height || !width) return;
    if (!dynamic) root.style.setProperty('--app-height', window.innerHeight + 'px');
    root.style.setProperty('--view-height', height + 'px');
    root.style.setProperty('--view-width', width + 'px');
    root.style.setProperty('--view-top', Math.max(0, top) + 'px');
    root.style.setProperty('--view-left', Math.max(0, left) + 'px');
    root.dataset.compact = String(height < 490);

    const input = document.activeElement;
    const field = input?.matches('textarea, input, [contenteditable=true]') ? input : null;
    const container = field?.closest('dialog, .steps-auth, .heartbeat-page, .steps-main');
    const next = container && container.tagName !== 'DIALOG' ? container : null;
    if (editor !== next) {
      editor?.removeAttribute('data-editing');
      editor = next;
      editor?.setAttribute('data-editing', '');
    }
    if (!editor) return;

    // Scroll only the inner page, leaving the document and textarea caret alone.
    const bounds = editor.getBoundingClientRect();
    const form = field.form?.getBoundingClientRect();
    const rect = form && form.height + 20 <= bounds.height ? form : field.getBoundingClientRect();
    if (rect.bottom > bounds.bottom - 10) editor.scrollTop += rect.bottom - bounds.bottom + 10;
    else if (rect.top < bounds.top + 10) editor.scrollTop += rect.top - bounds.top - 10;
  }

  function schedule() {
    if (frame == null) frame = requestAnimationFrame(sync);
  }
  function refresh() {
    schedule();
    // Safari may report the previous viewport during rotation, resume or blur.
    clearTimeout(settle);
    settle = setTimeout(schedule, 400);
  }

  const listeners = [
    [window, 'resize', refresh], [window, 'orientationchange', refresh],
    [window, 'pageshow', refresh], [document, 'visibilitychange', refresh],
    [document, 'focusin', refresh], [document, 'focusout', refresh],
    [view, 'resize', refresh], [view, 'scroll', schedule],
  ];
  sync();
  for (const [target, type, handler] of listeners) target?.addEventListener(type, handler);
  return () => {
    releaseBounceGuard?.();
    for (const [target, type, handler] of listeners) target?.removeEventListener(type, handler);
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    editor?.removeAttribute('data-editing');
  };
}
