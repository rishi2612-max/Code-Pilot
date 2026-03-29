// Cache AI responses to avoid burning API calls on repeated questions
// Key format: codepilot_cache_{projectId}_{stepId}_{mode}_{messageHash}

const CACHE_PREFIX = "codepilot_cache_";
const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

interface CachedResponse {
  response: string;
  timestamp: number;
}

function hashMessage(message: string): string {
  // Simple hash for cache key - good enough for deduplication
  let hash = 0;
  const normalized = message.toLowerCase().trim();
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}

export function getCacheKey(
  projectId: string,
  stepId: string,
  mode: string,
  message: string
): string {
  return `${CACHE_PREFIX}${projectId}_${stepId}_${mode}_${hashMessage(message)}`;
}

export function getCachedResponse(
  projectId: string,
  stepId: string,
  mode: string,
  message: string
): string | null {
  if (typeof window === "undefined") return null;

  const key = getCacheKey(projectId, stepId, mode, message);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;

    const cached: CachedResponse = JSON.parse(raw);

    // Check if cache is still fresh
    if (Date.now() - cached.timestamp > CACHE_MAX_AGE_MS) {
      localStorage.removeItem(key);
      return null;
    }

    return cached.response;
  } catch {
    return null;
  }
}

export function setCachedResponse(
  projectId: string,
  stepId: string,
  mode: string,
  message: string,
  response: string
): void {
  if (typeof window === "undefined") return;

  const key = getCacheKey(projectId, stepId, mode, message);
  const cached: CachedResponse = {
    response,
    timestamp: Date.now(),
  };

  try {
    localStorage.setItem(key, JSON.stringify(cached));
  } catch {
    // localStorage might be full - clear old caches
    clearOldCache();
    try {
      localStorage.setItem(key, JSON.stringify(cached));
    } catch {
      // Still full, give up silently
    }
  }
}

function clearOldCache(): void {
  const keysToRemove: string[] = [];

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(CACHE_PREFIX)) {
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const cached: CachedResponse = JSON.parse(raw);
          if (Date.now() - cached.timestamp > CACHE_MAX_AGE_MS) {
            keysToRemove.push(key);
          }
        }
      } catch {
        keysToRemove.push(key);
      }
    }
  }

  keysToRemove.forEach((key) => localStorage.removeItem(key));
}

// ====== API KEY MANAGEMENT (BYOK) ======

const USER_API_KEY_KEY = "codepilot_user_api_key";

export function getUserApiKey(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(USER_API_KEY_KEY);
}

export function setUserApiKey(key: string): void {
  if (typeof window === "undefined") return;
  if (key.trim()) {
    localStorage.setItem(USER_API_KEY_KEY, key.trim());
  } else {
    localStorage.removeItem(USER_API_KEY_KEY);
  }
}

export function clearUserApiKey(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(USER_API_KEY_KEY);
}

// ====== RATE LIMIT TRACKING ======

const RATE_LIMIT_KEY = "codepilot_rate_limited";

export function markRateLimited(): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(
    RATE_LIMIT_KEY,
    JSON.stringify({ timestamp: Date.now() })
  );
}

export function isRateLimited(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    // Rate limit flag expires after 1 minute (fast recovery for RPM limits)
    if (Date.now() - data.timestamp > 60 * 1000) {
      localStorage.removeItem(RATE_LIMIT_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function clearRateLimit(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(RATE_LIMIT_KEY);
}
