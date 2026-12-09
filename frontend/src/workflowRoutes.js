import { useSyncExternalStore } from 'react';

export const workflowMenuHref = '#/workflows';
export const dashboardHref = '#/dashboard';

export function workflowHref(id) {
  return `${workflowMenuHref}/${id}`;
}

function subscribe(listener) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

function currentHash() {
  return window.location.hash;
}

export function useAppRoute() {
  const hash = useSyncExternalStore(subscribe, currentHash);
  return {
    isDashboard: hash === dashboardHref,
    workflowId: hash.match(/^#\/workflows\/([^/]+)$/)?.[1] ?? null,
  };
}
