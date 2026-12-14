import { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { CI4_FILES } from '../data/ci4Codebase';

interface CodebaseViewProps {
  onDownloadZip: () => void;
}

export function CodebaseView({ onDownloadZip }: CodebaseViewProps) {
  const [selectedPath, setSelectedPath] = useState(CI4_FILES[0].path);
  const [copied, setCopied] = useState(false);

  const activeFile = CI4_FILES.find((f) => f.path === selectedPath) ?? CI4_FILES[0];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Kode Sumber Lengkap CodeIgniter 4 + MySQL
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Berisi {CI4_FILES.length} file siap produksi: Migration MySQL, Seeder Argon2id,
            AuthFilter, RoleFilter, ApiAuthFilter JWT, CSRF, Dompdf, PhpSpreadsheet, dan Views
            Tailwind.
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Download Seluruh Proyek (.zip)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* File Tree */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-3 max-h-[640px] overflow-y-auto">
          <div className="px-2 py-1.5 text-xs font-semibold text-slate-500">
            Struktur File Proyek CI4
          </div>
          <div className="mt-1 space-y-1">
            {CI4_FILES.map((file) => {
              const active = file.path === activeFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left flex items-start gap-2.5 rounded-lg px-3 py-2 text-xs transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-800 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <FileCode2
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      active ? 'text-blue-700' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="font-mono break-words min-w-0">{file.path}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Code Viewer */}
        <section className="lg:col-span-8 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200">
            <div className="min-w-0">
              <div className="font-mono text-xs font-semibold text-slate-900 truncate">
                {activeFile.path}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">{activeFile.summary}</div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin Kode</span>
                </>
              )}
            </button>
          </div>

          <pre
            className={`p-5 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-auto max-h-[580px] ${
              activeFile.language === 'markdown' ? 'whitespace-pre-wrap break-words' : ''
            }`}
          >
            <code>{activeFile.content}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
