import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  ImageOff,
  Loader2,
  RefreshCw,
  Search,
  Server,
  Settings2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { SuwayomiGuide } from './SuwayomiGuide';
import {
  DEFAULT_SUWAYOMI_URL,
  checkSuwayomi,
  fetchChapterPageCount,
  fetchChapters,
  fetchPopular,
  listSources,
  pageImageUrl,
  searchSource,
  thumbnailUrl,
  type SuwayomiChapter,
  type SuwayomiManga,
  type SuwayomiSource,
} from '../lib/suwayomiClient';

const URL_KEY = 'immersiontrack_suwayomi_url_v1';
const SOURCE_KEY = 'immersiontrack_suwayomi_source_v1';

export const SuwayomiBrowser: React.FC = () => {
  const [baseUrl, setBaseUrl] = useState(
    () => localStorage.getItem(URL_KEY) || DEFAULT_SUWAYOMI_URL
  );
  const [connected, setConnected] = useState<boolean | null>(null);
  const [version, setVersion] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [sources, setSources] = useState<SuwayomiSource[]>([]);
  const [sourceId, setSourceId] = useState(
    () => localStorage.getItem(SOURCE_KEY) || ''
  );
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<SuwayomiManga[]>([]);
  const [selected, setSelected] = useState<SuwayomiManga | null>(null);
  const [chapters, setChapters] = useState<SuwayomiChapter[]>([]);
  const [chaptersLoading, setChaptersLoading] = useState(false);
  const [reader, setReader] = useState<{
    title: string;
    pages: string[];
  } | null>(null);
  const [readerLoading, setReaderLoading] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const connect = useCallback(async (url: string) => {
    setConnecting(true);
    setError('');
    try {
      const status = await checkSuwayomi(url);
      if (!status.ok) {
        setConnected(false);
        setError(
          'Suwayomi belum jalan di alamat itu. Jalankan server lalu coba lagi.'
        );
        return;
      }
      setConnected(true);
      setVersion(status.version || '');
      localStorage.setItem(URL_KEY, url.replace(/\/+$/, ''));
      const list = await listSources(url);
      setSources(list);
      const saved = localStorage.getItem(SOURCE_KEY) || '';
      const nextId =
        list.find((s) => s.id === saved)?.id || list[0]?.id || '';
      setSourceId(nextId);
      if (nextId) localStorage.setItem(SOURCE_KEY, nextId);
      if (list.length === 0) {
        setError(
          'Terhubung, tapi belum ada extension terpasang. Buka Suwayomi → Settings → Extensions untuk memasang sumber.'
        );
      }
    } catch (err) {
      setConnected(false);
      setError(err instanceof Error ? err.message : 'Gagal terhubung.');
    } finally {
      setConnecting(false);
    }
  }, []);

  useEffect(() => {
    void connect(baseUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runSearch = async (mode: 'search' | 'popular') => {
    if (!sourceId) {
      toast.error('Pilih sumber dulu.');
      return;
    }
    setLoading(true);
    setError('');
    setSelected(null);
    try {
      const list =
        mode === 'search'
          ? await searchSource(baseUrl, sourceId, query, 1)
          : await fetchPopular(baseUrl, sourceId, 1);
      setResults(list);
      if (list.length === 0) {
        setError('Tidak ada hasil dari sumber ini.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat sumber.');
    } finally {
      setLoading(false);
    }
  };

  const openManga = async (manga: SuwayomiManga) => {
    setSelected(manga);
    setChapters([]);
    setChaptersLoading(true);
    try {
      setChapters(await fetchChapters(baseUrl, manga.id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat chapter.');
    } finally {
      setChaptersLoading(false);
    }
  };

  const openChapter = async (chapter: SuwayomiChapter) => {
    if (!selected) return;
    setReaderLoading(true);
    try {
      const pageCount = await fetchChapterPageCount(
        baseUrl,
        selected.id,
        chapter.index
      );
      if (pageCount <= 0) {
        toast.error('Chapter ini tidak punya halaman.');
        return;
      }
      const pages = Array.from({ length: pageCount }, (_, i) =>
        pageImageUrl(baseUrl, selected.id, chapter.index, i + 1)
      );
      setReader({ title: `${selected.title} — ${chapter.name}`, pages });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat halaman.');
    } finally {
      setReaderLoading(false);
    }
  };

  const activeSource = useMemo(
    () => sources.find((s) => s.id === sourceId) ?? null,
    [sources, sourceId]
  );

  if (reader) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/95 overflow-y-auto">
        <div className="sticky top-0 z-10 bg-slate-950/90 backdrop-blur border-b border-white/10 px-4 py-3 flex items-center justify-between gap-3">
          <div className="text-white font-bold text-sm truncate">
            {reader.title}
          </div>
          <button
            type="button"
            onClick={() => setReader(null)}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <X className="w-4 h-4" />
            Tutup
          </button>
        </div>
        <div className="max-w-3xl mx-auto p-3 space-y-2">
          {reader.pages.map((src, idx) => (
            <img
              key={src}
              src={src}
              alt={`Halaman ${idx + 1}`}
              loading="lazy"
              className="w-full rounded-lg bg-white"
              referrerPolicy="no-referrer"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="card-pro p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                Suwayomi (extension host)
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold uppercase ${
                    connected
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border border-slate-200'
                  }`}
                >
                  {connecting
                    ? 'menghubungkan…'
                    : connected
                      ? `tersambung ${version}`
                      : 'offline'}
                </span>
              </div>
              <div className="text-[10px] text-slate-500">
                {activeSource
                  ? `Sumber aktif: ${activeSource.displayName || activeSource.name}`
                  : 'Pilih sumber dari extension yang terpasang.'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              className="w-44 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-800 focus:outline-none focus:border-rose-500"
              aria-label="Alamat Suwayomi"
            />
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-rose-300 text-[11px] font-bold text-slate-700 hover:text-rose-700 cursor-pointer"
            >
              Panduan
            </button>
            <button
              type="button"
              onClick={() => void connect(baseUrl)}
              disabled={connecting}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-600 hover:text-white border border-slate-200 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`w-3 h-3 ${connecting ? 'animate-spin' : ''}`}
              />
              Cek
            </button>
            <a
              href={`${baseUrl.replace(/\/+$/, '')}/settings/extensions`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:text-rose-600 inline-flex items-center gap-1"
              title="Kelola extension di Suwayomi"
            >
              <Settings2 className="w-3 h-3" />
              Extension
            </a>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={sourceId}
            onChange={(e) => {
              setSourceId(e.target.value);
              localStorage.setItem(SOURCE_KEY, e.target.value);
              setResults([]);
              setSelected(null);
            }}
            className="sm:w-64 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-rose-500"
            aria-label="Pilih sumber extension"
          >
            {sources.length === 0 && <option value="">Belum ada sumber</option>}
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.displayName || s.name} — {s.lang}
              </option>
            ))}
          </select>

          <form
            className="flex flex-1 gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              void runSearch('search');
            }}
          >
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari manga / novel di sumber ini"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !connected}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-rose-600 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
            >
              Cari
            </button>
            <button
              type="button"
              disabled={loading || !connected}
              onClick={() => void runSearch('popular')}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 border border-slate-200 text-xs font-bold text-slate-700 disabled:opacity-60 cursor-pointer"
            >
              Populer
            </button>
          </form>
        </div>

        {connected === false && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] text-rose-900 font-medium">
              Belum tersambung ke Suwayomi. Pasang host-nya dulu (gratis) supaya
              manga/novel dari extension bisa diputar.
            </div>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
            >
              Buka panduan instal
            </button>
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
            {error}
          </div>
        )}
      </div>

      {selected ? (
        <div className="card-pro p-4 space-y-3">
          <div className="flex items-start gap-2">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 truncate">
                {selected.title}
              </h3>
              <div className="text-[10px] font-mono text-slate-500">
                {selected.status || 'UNKNOWN'} • {chapters.length} chapter
              </div>
            </div>
          </div>

          {chaptersLoading ? (
            <div className="p-6 text-center">
              <Loader2 className="w-5 h-5 mx-auto animate-spin text-rose-600" />
            </div>
          ) : chapters.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
              Tidak ada chapter.
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
              {chapters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => void openChapter(ch)}
                  className="w-full px-3 py-2.5 flex items-center justify-between gap-2 hover:bg-rose-50/70 text-left cursor-pointer"
                >
                  <span className="text-xs font-semibold text-slate-800 truncate">
                    {ch.name}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                    {ch.scanlator || '—'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {results.map((item) => {
            const thumb = thumbnailUrl(baseUrl, item);
            return (
              <button
                key={`${item.sourceId}-${item.id}`}
                type="button"
                onClick={() => void openManga(item)}
                className="card-pro p-3 flex gap-3 text-left hover:border-rose-300 transition cursor-pointer"
              >
                <div className="w-16 h-24 rounded-lg overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <ImageOff className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-bold text-slate-900 line-clamp-2">
                    {item.title}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {item.author || '—'}
                  </div>
                </div>
              </button>
            );
          })}
          {!loading && results.length === 0 && connected && (
            <div className="sm:col-span-2 xl:col-span-3 p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200/70">
              Cari atau klik <strong>Populer</strong> untuk mulai.
            </div>
          )}
        </div>
      )}

      {readerLoading && (
        <div className="fixed bottom-4 right-4 z-40 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Memuat halaman...
        </div>
      )}

      <SuwayomiGuide
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onUseHost={(url) => {
          setBaseUrl(url);
          setGuideOpen(false);
          void connect(url);
        }}
      />

      {connected && (
        <div className="flex justify-end">
          <a
            href={`${baseUrl.replace(/\/+$/, '')}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-bold text-slate-500 hover:text-rose-600 inline-flex items-center gap-1"
          >
            Buka UI Suwayomi <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}
    </div>
  );
};
