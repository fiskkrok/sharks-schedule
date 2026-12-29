// localStorage throws in private windows on some browsers.
const PREFIX = 'liljegren:';

export function readStore(key) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key));
  } catch {
    return null;
  }
}

export function writeStore(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Nothing depends on it being saved.
  }
}
