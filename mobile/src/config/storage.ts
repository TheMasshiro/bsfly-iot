export const STORAGE_KEYS = {
  DEVICE_ID: "current_device_id",
  TERMS: "bsfly-terms",
} as const;

export const CACHE_STALENESS_MS = 1000 * 60 * 60;

export const CACHE_VALIDITY = {
  CALIBRATION: 1000 * 60 * 60 * 24,
} as const;