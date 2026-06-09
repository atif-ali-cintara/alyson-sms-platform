const STORAGE_KEY = "alyson_current_user_id";

export function getStoredUserId(): number {
  if (typeof window === "undefined") return 1;
  const raw = localStorage.getItem(STORAGE_KEY);
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? id : 1;
}

export function setStoredUserId(id: number) {
  localStorage.setItem(STORAGE_KEY, String(id));
}
