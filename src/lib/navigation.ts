import type { NavigateFunction } from 'react-router-dom';

/**
 * Checks whether the current session has an in-app history entry to go back to.
 * In BrowserRouter, `history.state.idx > 0` ensures `navigate(-1)` stays inside
 * the app even when the browser tab already has prior external history.
 */
export function hasInAppHistory(): boolean {
  const state = window.history.state as { idx?: unknown } | null;
  if (state && typeof state.idx === 'number') {
    return state.idx > 0;
  }
  return window.history.length > 1;
}

/**
 * Navigates back within the app when in-app history exists, otherwise navigates
 * to `fallbackPath`.
 */
export function navigateBackOrFallback(
  navigate: NavigateFunction,
  fallbackPath: string,
): void {
  if (hasInAppHistory()) {
    navigate(-1);
    return;
  }
  navigate(fallbackPath);
}
