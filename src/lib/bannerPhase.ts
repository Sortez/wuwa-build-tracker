import { useSyncExternalStore } from 'react';
import { bannerPhase as bundledPhase, charactersById, weaponsById } from '../data';
import type { Banner, BannerPhase } from '../types';

/**
 * Banner data is fetched from the repo's `main` branch at startup, so a new
 * Convene phase only needs a commit + push, not a release. The bundled
 * `banners.json` is the fallback when offline or when the fetch fails.
 */
const REMOTE_URL =
  'https://raw.githubusercontent.com/Sortez/wuwa-build-tracker/main/src/data/banners.json';
const TIMEOUT_MS = 8000;

const isString = (v: unknown): v is string => typeof v === 'string';
const isDate = (v: unknown): v is string =>
  isString(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const stringArray = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter(isString) : [];

/**
 * Validates the remote JSON and drops ids this app version doesn't know, so an
 * older install never breaks on a banner for a character added later.
 */
function parsePhase(raw: unknown): BannerPhase | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!isString(r.version) || !isString(r.phase)) return null;
  if (!isDate(r.start) || !isDate(r.end) || !Array.isArray(r.banners)) return null;

  const banners: Banner[] = [];
  for (const item of r.banners) {
    if (!item || typeof item !== 'object') continue;
    const b = item as Record<string, unknown>;
    if (!isString(b.id) || !isString(b.name)) continue;
    const characterIds = stringArray(b.characterIds).filter((id) =>
      charactersById.has(id),
    );
    if (characterIds.length === 0) continue;
    banners.push({
      id: b.id,
      name: b.name,
      characterIds,
      weaponId:
        isString(b.weaponId) && weaponsById.has(b.weaponId) ? b.weaponId : undefined,
      isNew: b.isNew === true || undefined,
      end: isDate(b.end) ? b.end : undefined,
    });
  }
  if (banners.length === 0) return null;

  return {
    version: r.version,
    phase: r.phase,
    start: r.start,
    end: r.end,
    endTime: isString(r.endTime) ? r.endTime : '',
    fourStarCharacterIds: stringArray(r.fourStarCharacterIds).filter((id) =>
      charactersById.has(id),
    ),
    fourStarWeaponIds: stringArray(r.fourStarWeaponIds).filter((id) =>
      weaponsById.has(id),
    ),
    banners,
  };
}

let current: BannerPhase = bundledPhase;
const listeners = new Set<() => void>();

async function loadRemote(): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(REMOTE_URL, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return;
    const remote = parsePhase(await res.json());
    // Never step back to an older phase than the one this build shipped with.
    if (!remote || remote.start < bundledPhase.start) return;
    current = remote;
    listeners.forEach((notify) => notify());
  } catch {
    // Offline or blocked: keep the bundled phase.
  } finally {
    clearTimeout(timer);
  }
}

void loadRemote();

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

/** The current Convene phase: remote when available, bundled otherwise. */
export function useBannerPhase(): BannerPhase {
  return useSyncExternalStore(subscribe, () => current);
}
