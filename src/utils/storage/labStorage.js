const STORAGE_KEY = 'mol_progress_v1';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : {};
    // dữ liệu hỏng/bị sửa tay (null, mảng, chuỗi…) -> bỏ qua thay vì làm sập trang
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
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
