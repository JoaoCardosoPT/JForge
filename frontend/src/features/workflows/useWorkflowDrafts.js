import { useEffect, useState } from 'react';

const prefix = 'jforge.workflow.';

function parseDraft(key, value) {
  try {
    const draft = JSON.parse(value);
    if (draft && key === prefix + draft.id && typeof draft.name === 'string' && Array.isArray(draft.nodes)) {
      return draft;
    }
  } catch {
  }
  return null;
}

function readDrafts() {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix))
      .map((key) => parseDraft(key, localStorage.getItem(key)))
      .filter(Boolean);
  } catch {
    return [];
  }
}

function replaceDraft(drafts, id, draft) {
  const others = drafts.filter((item) => item.id !== id);
  return draft ? [...others, draft] : others;
}

export default function useWorkflowDrafts() {
  const [drafts, setDrafts] = useState(readDrafts);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    function onStorage(event) {
      if (event.storageArea !== localStorage) return;
      if (event.key === null) {
        setDrafts([]);
      } else if (event.key.startsWith(prefix)) {
        const id = event.key.slice(prefix.length);
        const draft = parseDraft(event.key, event.newValue);
        setDrafts((current) => replaceDraft(current, id, draft));
      }
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  function saveDraft(draft) {
    try {
      localStorage.setItem(prefix + draft.id, JSON.stringify(draft));
    } catch {
      setStorageError(true);
    }
    setDrafts((current) => replaceDraft(current, draft.id, draft));
  }

  function deleteDraft(id) {
    try {
      localStorage.removeItem(prefix + id);
    } catch {
      return false;
    }
    setDrafts((current) => replaceDraft(current, id, null));
    return true;
  }

  return { drafts, saveDraft, deleteDraft, storageError };
}
