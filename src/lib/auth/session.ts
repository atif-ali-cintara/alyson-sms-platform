export interface PlatformUser {
  id: string;
  email: string;
  name: string;
}

const STORAGE_KEY = "alyson-platform-session";

export function getSession(): PlatformUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PlatformUser) : null;
  } catch {
    return null;
  }
}

export function setSession(user: PlatformUser) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

export function signIn(email: string, password: string): PlatformUser {
  const normalized = email.trim().toLowerCase();
  if (!normalized || password.length < 6) {
    throw new Error("Enter a valid email and password (6+ characters).");
  }
  const user: PlatformUser = {
    id: `usr_${normalized.replace(/[^a-z0-9]/g, "_")}`,
    email: normalized,
    name: normalized.split("@")[0] ?? "User",
  };
  setSession(user);
  return user;
}

export function signUp(email: string, password: string, name: string): PlatformUser {
  const normalized = email.trim().toLowerCase();
  if (!normalized || password.length < 6) {
    throw new Error("Enter a valid email and password (6+ characters).");
  }
  if (!name.trim()) throw new Error("Name is required.");
  const user: PlatformUser = {
    id: `usr_${normalized.replace(/[^a-z0-9]/g, "_")}`,
    email: normalized,
    name: name.trim(),
  };
  setSession(user);
  return user;
}
