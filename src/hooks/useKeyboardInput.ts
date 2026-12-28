import { useEffect } from 'react';
import { keyboardRuntime, resolveKeyIndexFromCode } from '../runtime/keyboardRuntime';

const PREVENT_DEFAULT_CODES = new Set([
  'Space',
  'Backspace',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'End',
  'Tab',
]);

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

/**
 * Connects physical keyboard keydown/keyup events directly to the zero-allocation
 * 60fps keyboardRuntime without causing React component re-renders.
 */
export function useKeyboardInput(): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;

      const index = resolveKeyIndexFromCode(event.code);
      if (index === -1) return;

      if (PREVENT_DEFAULT_CODES.has(event.code)) {
        event.preventDefault();
      }

      if (event.repeat) return;
      keyboardRuntime.pressKey(index);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const index = resolveKeyIndexFromCode(event.code);
      if (index === -1) return;
      keyboardRuntime.releaseKey(index);
    };

    const handleBlur = () => {
      keyboardRuntime.releaseAll();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      keyboardRuntime.releaseAll();
    };
  }, []);
}
