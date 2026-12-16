/**
 * Local storage persistence and Firestore timestamp normalization helpers
 * used across Transport Dz store modules.
 */
import { Timestamp } from 'firebase/firestore';

export type ToastTone = 'success' | 'info' | 'warning';
export type ShowToastFn = (text: string, tone?: ToastTone) => void;

export const STORAGE_KEYS = {
  PROFILE: 'tronspot_dz_demo_profile_v1',
  CONTACT: 'tronspot_dz_demo_contact_v1',
  LISTINGS: 'tronspot_dz_demo_listings_v1',
  CONVERSATIONS: 'tronspot_dz_demo_conversations_v1',
  RATINGS: 'tronspot_dz_demo_ratings_v1',
  REPORTS: 'tronspot_dz_demo_reports_v2',
  TEAM: 'tronspot_dz_admin_team_v1',
  MANAGED_USERS: 'tronspot_dz_admin_users_v1',
  SETTINGS: 'tronspot_dz_admin_settings_v1',
  AUDIT_LOGS: 'tronspot_dz_admin_audit_v1',
} as const;

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in restricted browsers
  }
}

export function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}
