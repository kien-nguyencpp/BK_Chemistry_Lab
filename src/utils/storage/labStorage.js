const STORAGE_KEY = 'hcmut_vcl_progress_v1';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveExperimentProgress(experimentId, data) {
  try {
    const current = loadProgress();
    const updated = {
      ...current,
      [experimentId]: {
        ...(current[experimentId] || {}),
        ...data,
        updatedAt: new Date().toISOString(),
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return {};
  }
}
