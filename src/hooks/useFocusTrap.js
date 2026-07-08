import { useEffect } from 'react';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Keep keyboard focus inside a modal dialog while it is open,
 * close it on Escape, and restore focus to the previously focused
 * element when it unmounts.
 */
export default function useFocusTrap(ref, onEscape) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const previouslyFocused = document.activeElement;
    const firstFocusable = node.querySelector(FOCUSABLE_SELECTOR);
    (firstFocusable || node).focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onEscape?.();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = Array.from(node.querySelectorAll(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    node.addEventListener('keydown', handleKeyDown);
    return () => {
      node.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [ref, onEscape]);
}
