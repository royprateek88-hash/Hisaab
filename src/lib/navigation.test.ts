import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasInAppHistory, navigateBackOrFallback } from './navigation';

describe('navigation back fallback', () => {
  const originalState = window.history.state;
  const originalLengthDescriptor = Object.getOwnPropertyDescriptor(window.history, 'length');

  afterEach(() => {
    window.history.replaceState(originalState, '');
    if (originalLengthDescriptor) {
      Object.defineProperty(window.history, 'length', originalLengthDescriptor);
    }
  });

  function setHistoryLength(length: number) {
    Object.defineProperty(window.history, 'length', {
      configurable: true,
      get: () => length,
    });
  }

  it('falls back when BrowserRouter idx is 0 even if browser tab history length > 1', () => {
    setHistoryLength(5);
    window.history.replaceState({ idx: 0 }, '');

    expect(hasInAppHistory()).toBe(false);

    const navigate = vi.fn();
    navigateBackOrFallback(navigate, '/more');
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/more');
  });

  it('goes back when BrowserRouter idx > 0', () => {
    setHistoryLength(5);
    window.history.replaceState({ idx: 2 }, '');

    expect(hasInAppHistory()).toBe(true);

    const navigate = vi.fn();
    navigateBackOrFallback(navigate, '/more');
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(-1);
  });

  it('falls back when history.state is null and history.length <= 1', () => {
    setHistoryLength(1);
    window.history.replaceState(null, '');

    expect(hasInAppHistory()).toBe(false);

    const navigate = vi.fn();
    navigateBackOrFallback(navigate, '/');
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('goes back when history.state is null and history.length > 1', () => {
    setHistoryLength(3);
    window.history.replaceState(null, '');

    expect(hasInAppHistory()).toBe(true);

    const navigate = vi.fn();
    navigateBackOrFallback(navigate, '/');
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(-1);
  });
});
