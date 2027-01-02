import { useRef } from 'react';

// Leave composition text and selection entirely under the keyboard's control.
export function useSubmitOnEnter() {
  const composing = useRef(false);
  return {
    onCompositionStart() { composing.current = true; },
    onCompositionEnd() { composing.current = false; },
    onBlur() { composing.current = false; },
    onKeyDown(event) {
      if (event.key !== 'Enter' || event.shiftKey) return;
      // WebKit can end composition before dispatching the confirming keydown.
      if (composing.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      event.preventDefault();
      event.currentTarget.form.requestSubmit();
    },
  };
}
