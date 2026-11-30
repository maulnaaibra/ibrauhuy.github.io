/**
 * Klien Suwayomi (Tachidesk) — host lokal untuk extension manga/novel
 * Tachiyomi/Aniyomi. Semua request diarahkan ke 127.0.0.1 sehingga tidak
 * menyentuh server eksternal selain API sumber milik extension itu sendiri.
 */

export const DEFAULT_SUWAYOMI_URL = 'http://127.0.0.1:4567';

export interface SuwayomiSource {
  id: string;
  name: string;
  lang: string;
  supportsLatest?: boolean;
  isNsfw?: boolean;
}

export interface SuwayomiManga {
  id: number;
  title: string;
  thumbnailUrl?: string | null;
  author?: string | null;
  artist?: string | null;
  description?: string | null;
  status?: string;
  genre?: string | string[];
  sourceId?: string;
  url?: string;
  initialized?: boolean;
}

export interface SuwayomiChapter {
  id: number;
  name: string;
  chapterNumber: number;
  sourceOrder: number;
  uploadDate?: string;
  pageCount?: number;
  read?: boolean;
  scanned?: boolean;
}

function normalizeBase(baseUrl: string): string {
  return (baseUrl || DEFAULT_SUWAYOMI_URL).trim().replace(/\/+$/, '');
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Suwayomi HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function checkSuwayomi(
  baseUrl: string
): Promise<{ ok: boolean; version?: string; error?: string }> {
  try {
    const base = normalizeBase(baseUrl);
    const about = await getJson<{ version?: string; name?: string }>(
      `${base}/api/v1/settings/about`
    );
    return { ok: true, version: about?.version };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Gagal terhubung' };
  }
}

export async function listSources(baseUrl: string): Promise<SuwayomiSource[]> {
  const base = normalizeBase(baseUrl);
  const list = await getJson<SuwayomiSource[]>(`${base}/api/v1/source/list`);
  return Array.isArray(list) ? list : [];
}

export async function searchSource(
  baseUrl: string,
  sourceId: string,
  query: string
): Promise<SuwayomiManga[]> {
  const base = normalizeBase(baseUrl);
  const params = new URLSearchParams({ searchTerm: query });
  const list = await getJson<SuwayomiManga[]>(
    `${base}/api/v1/source/${encodeURIComponent(sourceId)}/search?${params.toString()}`
  );
  return Array.isArray(list) ? list : [];
}

export async function fetchPopular(
  baseUrl: string,
  sourceId: string
): Promise<SuwayomiManga[]> {
  const base = normalizeBase(baseUrl);
  const list = await getJson<SuwayomiManga[]>(
    `${base}/api/v1/source/${encodeURIComponent(sourceId)}/popular/1`
  );
  return Array.isArray(list) ? list : [];
}

export async function fetchLatest(
  baseUrl: string,
  sourceId: string
): Promise<SuwayomiManga[]> {
  const base = normalizeBase(baseUrl);
  const list = await getJson<SuwayomiManga[]>(
    `${base}/api/v1/source/${encodeURIComponent(sourceId)}/latest/1`
  );
  return Array.isArray(list) ? list : [];
}

export async function fetchChapters(
  baseUrl: string,
  mangaId: number
): Promise<SuwayomiChapter[]> {
  const base = normalizeBase(baseUrl);
  const list = await getJson<SuwayomiChapter[]>(
    `${base}/api/v1/manga/${mangaId}/chapters`
  );
  return Array.isArray(list) ? list.sort((a, b) => a.sourceOrder - b.sourceOrder) : [];
}

/** URL gambar halaman; dipakai langsung sebagai <img src>. */
export function pageImageUrl(
  baseUrl: string,
  mangaId: number,
  chapterIndex: number,
  pageIndex: number
): string {
  const base = normalizeBase(baseUrl);
  return `${base}/api/v1/manga/${mangaId}/chapter/${chapterIndex}/page/${pageIndex}`;
}

export function thumbnailUrl(
  baseUrl: string,
  manga: SuwayomiManga
): string | null {
  if (manga.thumbnailUrl) {
    if (/^https?:\/\//i.test(manga.thumbnailUrl)) return manga.thumbnailUrl;
    return `${normalizeBase(baseUrl)}${manga.thumbnailUrl}`;
  }
  return null;
}

export interface SuwayomiExtension {
  pkgName: string;
  name: string;
  versionName: string;
  lang: string;
  installed: boolean;
  hasUpdate?: boolean;
  isNsfw?: boolean;
}

export async function listExtensions(
  baseUrl: string
): Promise<SuwayomiExtension[]> {
  const base = normalizeBase(baseUrl);
  const list = await getJson<SuwayomiExtension[]>(
    `${base}/api/v1/extension/list`
  );
  return Array.isArray(list) ? list : [];
}

export async function installExtension(
  baseUrl: string,
  pkgName: string
): Promise<void> {
  const base = normalizeBase(baseUrl);
  const res = await fetch(`${base}/api/v1/extension/install`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pkgName }),
  });
  if (!res.ok) throw new Error(`Gagal install extension (HTTP ${res.status})`);
}

export async function fetchExtensionList(baseUrl: string): Promise<void> {
  const base = normalizeBase(baseUrl);
  const res = await fetch(`${base}/api/v1/extension/fetch`, { method: 'POST' });
  if (!res.ok) throw new Error(`Gagal fetch repo extension (HTTP ${res.status})`);
}
