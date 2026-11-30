/**
 * Klien Suwayomi (Tachidesk) — host lokal untuk extension manga/novel
 * Tachiyomi. Semua request diarahkan ke 127.0.0.1 sehingga tidak menyentuh
 * server eksternal selain API sumber milik extension itu sendiri.
 */

export const DEFAULT_SUWAYOMI_URL = 'http://127.0.0.1:4567';

export interface SuwayomiSource {
  id: string;
  name: string;
  lang: string;
  supportsLatest?: boolean;
  isNsfw?: boolean;
  displayName?: string;
}

export interface SuwayomiManga {
  id: number;
  title: string;
  thumbnailUrl?: string | null;
  author?: string | null;
  artist?: string | null;
  description?: string | null;
  status?: string;
  genre?: string[] | string;
  sourceId?: string;
  url?: string;
  initialized?: boolean;
}

export interface SuwayomiChapter {
  id: number;
  name: string;
  chapterNumber: number;
  scanlator?: string | null;
  uploadDate?: number;
  pageCount?: number;
  read?: boolean;
  index: number;
}

interface MangaListResponse {
  mangaList?: SuwayomiManga[];
  hasNextPage?: boolean;
}

function normalizeBase(baseUrl: string): string {
  return (baseUrl || DEFAULT_SUWAYOMI_URL).trim().replace(/\/+$/, '');
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Suwayomi HTTP ${res.status}`);
  return (await res.json()) as T;
}

export async function checkSuwayomi(
  baseUrl: string
): Promise<{ ok: boolean; version?: string; error?: string }> {
  try {
    const base = normalizeBase(baseUrl);
    const about = await getJson<{ version?: string }>(
      `${base}/api/v1/settings/about`
    );
    return { ok: true, version: about?.version };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal terhubung',
    };
  }
}

export async function listSources(baseUrl: string): Promise<SuwayomiSource[]> {
  const base = normalizeBase(baseUrl);
  const list = await getJson<SuwayomiSource[]>(`${base}/api/v1/source/list`);
  return (Array.isArray(list) ? list : []).filter(
    (s) => s.name !== 'Local source'
  );
}

async function mangaList(url: string): Promise<SuwayomiManga[]> {
  const data = await getJson<MangaListResponse | SuwayomiManga[]>(url);
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.mangaList) ? data.mangaList : [];
}

export async function searchSource(
  baseUrl: string,
  sourceId: string,
  query: string,
  page = 1
): Promise<SuwayomiManga[]> {
  const base = normalizeBase(baseUrl);
  const params = new URLSearchParams({ searchTerm: query, page: String(page) });
  return mangaList(
    `${base}/api/v1/source/${encodeURIComponent(sourceId)}/search?${params.toString()}`
  );
}

export async function fetchPopular(
  baseUrl: string,
  sourceId: string,
  page = 1
): Promise<SuwayomiManga[]> {
  const base = normalizeBase(baseUrl);
  return mangaList(
    `${base}/api/v1/source/${encodeURIComponent(sourceId)}/popular/${page}`
  );
}

export async function fetchLatest(
  baseUrl: string,
  sourceId: string,
  page = 1
): Promise<SuwayomiManga[]> {
  const base = normalizeBase(baseUrl);
  return mangaList(
    `${base}/api/v1/source/${encodeURIComponent(sourceId)}/latest/${page}`
  );
}

export async function fetchChapters(
  baseUrl: string,
  mangaId: number
): Promise<SuwayomiChapter[]> {
  const base = normalizeBase(baseUrl);
  const list = await getJson<SuwayomiChapter[]>(
    `${base}/api/v1/manga/${mangaId}/chapters`
  );
  return Array.isArray(list)
    ? [...list].sort((a, b) => a.index - b.index)
    : [];
}

export async function fetchChapterPageCount(
  baseUrl: string,
  mangaId: number,
  chapterIndex: number
): Promise<number> {
  const base = normalizeBase(baseUrl);
  const chapter = await getJson<{ pageCount?: number }>(
    `${base}/api/v1/manga/${mangaId}/chapter/${chapterIndex}`
  );
  const count = Number(chapter?.pageCount);
  return Number.isFinite(count) && count > 0 ? count : 0;
}

/** Suwayomi memakai indeks halaman 1..pageCount. */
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
  if (!manga.thumbnailUrl) return null;
  if (/^https?:\/\//i.test(manga.thumbnailUrl)) return manga.thumbnailUrl;
  return `${normalizeBase(baseUrl)}${manga.thumbnailUrl}`;
}
