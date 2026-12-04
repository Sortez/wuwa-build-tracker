import { useSyncExternalStore } from 'react';

/**
 * Whether the resonator list beside the stage is collapsed to a portrait rail.
 * Shared by the Resonators and Character Index tabs and remembered per device;
 * a UI convenience, so it lives outside the app state and backups.
 */
const KEY = 'wuwa-build-tracker:sidebar-collapsed';

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

let collapsed = read();
const listeners = new Set<() => void>();

export function setSidebarCollapsed(next: boolean): void {
  collapsed = next;
  try {
    localStorage.setItem(KEY, next ? '1' : '0');
  } catch {
    // Storage blocked: the choice just won't survive a restart.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export function useSidebarCollapsed(): boolean {
  return useSyncExternalStore(subscribe, () => collapsed);
}
