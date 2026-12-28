const KEY_PREFIXES = [
  "sk-",
  "sk_live_",
  "sk_test_",
  "ghp_",
  "gho_",
  "ghu_",
  "ghs_",
  "ghr_",
  "github_pat_",
  "xoxb-",
  "xoxp-",
  "xoxa-",
  "akia",
  "asia",
  "aiza",
  "ya29.",
];

const ASSIGNED_SECRET =
  /\b(password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key)\b\s*[:=]\s*\S+/i;

const JWT = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

const PRIVATE_KEY = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;

export function looksLikeSecret(text: string): boolean {
  const value = text.trim();
  if (!value) {
    return false;
  }
  if (PRIVATE_KEY.test(value) || ASSIGNED_SECRET.test(value) || JWT.test(value)) {
    return true;
  }

  const compact = value.replace(/\s+/g, "");
  const lower = compact.toLowerCase();
  if (KEY_PREFIXES.some((prefix) => lower.startsWith(prefix)) && compact.length >= 16) {
    return true;
  }
  if (/^bearer[a-z0-9._\-+=\/]{16,}$/i.test(compact)) {
    return true;
  }
  if (value.includes(" ") || value.includes("\n") || compact.length < 32) {
    return false;
  }
  return isHighEntropyToken(compact);
}

function isHighEntropyToken(value: string): boolean {
  if (!/^[A-Za-z0-9+/=_\-.]+$/.test(value)) {
    return false;
  }
  const hasLower = /[a-z]/.test(value);
  const hasUpper = /[A-Z]/.test(value);
  const hasDigit = /\d/.test(value);
  const hasSymbol = /[+/=_\-.]/.test(value);
  const kinds = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;
  return kinds >= 3;
}
