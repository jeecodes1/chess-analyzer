// localStorage: a small storage area inside your browser, kept between visits.
// We save your settings and finished analyses there, so re-opening the page
// (or re-running on the same games) is instant. Nothing leaves your computer.
export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or blocked: the app still works, it just won't remember.
  }
}
