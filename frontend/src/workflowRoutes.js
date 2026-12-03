import { useSyncExternalStore } from 'react';

export const workflowMenuHref = '#/workflows';

export function workflowHref(id) {
  return `${workflowMenuHref}/${id}`;
}

function subscribe(listener) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

function currentWorkflowId() {
  return window.location.hash.match(/^#\/workflows\/([^/]+)$/)?.[1] ?? null;
}

export function useWorkflowId() {
  return useSyncExternalStore(subscribe, currentWorkflowId);
}
