// localStorage quota helper. Wraps writes so QuotaExceededError never crashes
// the app — callers get a boolean back and can show a toast.

export function safeLocalStorageSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    if (e instanceof DOMException && e.name === "QuotaExceededError") {
      return false;
    }
    return false;
  }
}

export function localStorageByteSize(): number {
  try {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) ?? "";
      total += (localStorage.getItem(key) ?? "").length * 2; // UTF-16
    }
    return total;
  } catch {
    return 0;
  }
}
