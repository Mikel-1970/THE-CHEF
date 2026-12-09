import type { NavigateFunction } from 'react-router-dom';

export const NAVIGATION_STACK_KEY = 'chef:navigation-stack:v1';

function readStack(): string[] {
  try {
    const raw = sessionStorage.getItem(NAVIGATION_STACK_KEY);
    const value = raw ? JSON.parse(raw) : [];
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function writeNavigationStack(stack: string[]) {
  try {
    sessionStorage.setItem(NAVIGATION_STACK_KEY, JSON.stringify(stack.slice(-60)));
  } catch { /* sin persistencia */ }
}

export function navigateBackOrHome(navigate: NavigateFunction) {
  // HashRouter keeps the application route after '#', not in pathname.
  const hashRoute = window.location.hash.slice(1);
  const current = hashRoute.startsWith('/') ? hashRoute : `${window.location.pathname}${window.location.search}`;
  const stack = readStack();
  while (stack.length && stack[stack.length - 1] === current) stack.pop();
  // Techniques and tips are tabs in the same section. Historical entries
  // between the tabs must not send the back button to the sibling tab.
  if (current === '/tecnicas' || current === '/consejos') {
    while (stack.at(-1) === '/tecnicas' || stack.at(-1) === '/consejos') stack.pop();
  }
  // Keep the destination: NavigationTracker's REPLACE updates the last entry.
  const target = stack[stack.length - 1] || '/';
  writeNavigationStack(stack);
  navigate(target === current ? '/' : target, { replace: true });
}
