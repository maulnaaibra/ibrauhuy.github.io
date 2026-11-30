import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Laptop, Smartphone, X } from 'lucide-react';

interface SuwayomiGuideProps {
  open: boolean;
  onClose: () => void;
  onUseHost: (url: string) => void;
}

const WIN_SCRIPT = `$d = "$env:USERPROFILE\\suwayomi"
New-Item -ItemType Directory -Force $d | Out-Null
$asset = (Invoke-RestMethod "https://api.github.com/repos/Suwayomi/Suwayomi-Server/releases/latest").assets |
  Where-Object { $_.name -like "*.jar" } | Select-Object -First 1
Invoke-WebRequest $asset.browser_download_url -OutFile "$d\\Suwayomi-Server.jar"
java -jar "$d\\Suwayomi-Server.jar"`;

const LINUX_SCRIPT = `mkdir -p ~/suwayomi && cd ~/suwayomi
curl -L -o Suwayomi-Server.jar \\
  "$(curl -s https://api.github.com/repos/Suwayomi/Suwayomi-Server/releases/latest \\
  | grep -o 'https://[^"]*\\.jar' | head -1)"
java -jar Suwayomi-Server.jar`;

const ANDROID_SCRIPT = `pkg update -y && pkg install openjdk-21 curl -y
mkdir -p ~/suwayomi && cd ~/suwayomi
curl -L -o Suwayomi-Server.jar \\
  "$(curl -s https://api.github.com/repos/Suwayomi/Suwayomi-Server/releases/latest \\
  | grep -o 'https://[^"]*\\.jar' | head -1)"
java -Xmx512M -jar Suwayomi-Server.jar`;

const Step: React.FC<{ n: number; title: string; children: React.ReactNode }> = ({
  n,
  title,
  children,
}) => (
  <div className="flex gap-3">
    <div className="w-6 h-6 rounded-full bg-rose-600 text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
      {n}
    </div>
    <div className="space-y-1.5 min-w-0 flex-1">
      <div className="text-xs font-bold text-slate-900">{title}</div>
      <div className="text-[11px] text-slate-600 leading-relaxed space-y-1.5">
        {children}
      </div>
    </div>
  </div>
);

const CopyBlock: React.FC<{ text: string; label?: string }> = ({
  text,
  label,
}) => {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
      {label && (
        <div className="px-3 pt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </div>
      )}
      <pre className="px-3 py-2 pr-10 text-[10.5px] leading-relaxed text-slate-100 overflow-x-auto font-mono whitespace-pre">
        {text}
      </pre>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          });
        }}
        className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
        aria-label="Salin perintah"
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};

export const SuwayomiGuide: React.FC<SuwayomiGuideProps> = ({
  open,
  onClose,
  onUseHost,
}) => {
  const [device, setDevice] = useState<'pc' | 'android'>('pc');
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto card-pro p-5 sm:p-6 space-y-4 animate-scale-in rounded-b-none sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Panduan pasang Suwayomi (host extension)
            </h3>
            <p className="text-[11px] text-slate-500">
              Extension Aniyomi/Tachiyomi tidak bisa jalan di browser. Suwayomi
              adalah program kecil yang menjalankannya di perangkatmu, lalu
              Philia Tracker menampilkan hasilnya.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setDevice('pc')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              device === 'pc'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-500'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" />
            PC / Laptop
          </button>
          <button
            type="button"
            onClick={() => setDevice('android')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              device === 'android'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-500'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            HP Android
          </button>
        </div>

        {device === 'pc' ? (
          <div className="space-y-4">
            <Step n={1} title="Pasang Java 21 (sekali saja)">
              <p>
                Windows: buka PowerShell lalu jalankan{' '}
                <code className="px-1 py-0.5 rounded bg-slate-100 font-mono text-[10px]">
                  winget install -e --id Microsoft.OpenJDK.21
                </code>
                . macOS/Linux: install OpenJDK 21 lewat package manager.
              </p>
            </Step>
            <Step n={2} title="Unduh & jalankan Suwayomi">
              {device === 'pc' && (
                <CopyBlock
                  label="Windows PowerShell"
                  text={WIN_SCRIPT}
                />
              )}
              <CopyBlock label="Linux / macOS" text={LINUX_SCRIPT} />
              <p className="text-slate-500">
                Server jalan di{' '}
                <code className="font-mono text-[10px]">http://127.0.0.1:4567</code>
                . Biarkan jendela terminal tetap terbuka.
              </p>
            </Step>
            <Step n={3} title="Pasang extension sumber">
              <p>
                Buka{' '}
                <a
                  href="http://127.0.0.1:4567/settings/extensions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-rose-600 hover:underline inline-flex items-center gap-1"
                >
                  http://127.0.0.1:4567/settings/extensions
                  <ExternalLink className="w-3 h-3" />
                </a>{' '}
                lalu tambah repo{' '}
                <code className="font-mono text-[10px] break-all">
                  https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.json
                </code>
                , klik <strong>Fetch</strong>, lalu install extension (mis.
                MangaDex).
              </p>
            </Step>
            <Step n={4} title="Hubungkan ke Philia Tracker">
              <p>
                Balik ke tab Extension, isi alamat host{' '}
                <code className="font-mono text-[10px]">http://127.0.0.1:4567</code>{' '}
                lalu klik <strong>Cek</strong>.
              </p>
              <button
                type="button"
                onClick={() => onUseHost('http://127.0.0.1:4567')}
                className="btn-crimson px-3 py-1.5 rounded-lg text-[11px] font-bold"
              >
                Pakai alamat ini
              </button>
            </Step>
          </div>
        ) : (
          <div className="space-y-4">
            <Step n={1} title="Install Termux">
              <p>
                Dari F-Droid / Play Store. Termux menjalankan Java di HP tanpa
                root.
              </p>
            </Step>
            <Step n={2} title="Jalankan Suwayomi di Termux">
              <CopyBlock text={ANDROID_SCRIPT} />
              <p className="text-slate-500">
                Biarkan Termux tetap terbuka. Buka{' '}
                <code className="font-mono text-[10px]">http://127.0.0.1:4567</code>{' '}
                di browser HP untuk memasang extension.
              </p>
            </Step>
            <Step n={3} title="Hubungkan">
              <button
                type="button"
                onClick={() => onUseHost('http://127.0.0.1:4567')}
                className="btn-crimson px-3 py-1.5 rounded-lg text-[11px] font-bold"
              >
                Pakai http://127.0.0.1:4567
              </button>
              <p className="text-slate-500">
                Kalau Suwayomi jalan di PC dan kamu buka tracker dari HP, isi
                alamat IP PC, contoh{' '}
                <code className="font-mono text-[10px]">http://192.168.1.10:4567</code>{' '}
                (Suwayomi harus di-bind ke 0.0.0.0 dan satu Wi-Fi).
              </p>
            </Step>
          </div>
        )}

        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] leading-relaxed text-amber-900 space-y-1">
          <p>
            <strong>Keamanan:</strong> hanya pasang repo/extension yang kamu
            percaya. Jangan buka port Suwayomi ke internet publik — cukup
            localhost atau Wi-Fi rumah.
          </p>
          <p>
            <strong>Catatan:</strong> fitur ini memang per-perangkat. Orang lain
            perlu memasang Suwayomi sendiri di perangkatnya untuk bisa memutar
            manga/novel dari extension.
          </p>
        </div>
      </div>
    </div>
  );
};
