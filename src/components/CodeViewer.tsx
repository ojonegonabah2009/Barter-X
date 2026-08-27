import React, { useState } from 'react';
import { Copy, Check, Search, Download, FileCode, CheckCircle2 } from 'lucide-react';

interface CodeViewerProps {
  title: string;
  filename: string;
  language: 'sql' | 'python';
  code: string;
  onDownload: () => void;
}

export const CodeViewer: React.FC<CodeViewerProps> = ({
  title,
  filename,
  language,
  code,
  onDownload,
}) => {
  const [copied, setCopied] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lines = code.split('\n');
  const filteredLineIndices = searchTerm
    ? lines
        .map((line, idx) => (line.toLowerCase().includes(searchTerm.toLowerCase()) ? idx : -1))
        .filter((idx) => idx !== -1)
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-[#0F172A] text-emerald-400 rounded-xl border border-slate-800 shadow-xs">
            <FileCode className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-sm font-bold text-slate-900">{filename}</h2>
              <span className="rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600 uppercase">
                {language}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{title} • {lines.length} lines formatted</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:border-emerald-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 w-full sm:w-44 bg-slate-50/50"
            />
          </div>

          <button
            id={`btn-copy-${language}`}
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition shadow-xs cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-300" />
                <span>Copy Code</span>
              </>
            )}
          </button>

          <button
            id={`btn-download-${language}`}
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 transition shadow-xs cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download</span>
          </button>
        </div>
      </div>

      {searchTerm && (
        <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 px-3.5 py-2 rounded-xl flex items-center justify-between">
          <span>Found <strong>{filteredLineIndices.length}</strong> matching lines for &quot;{searchTerm}&quot;.</span>
          <button onClick={() => setSearchTerm('')} className="text-[11px] font-bold text-amber-700 underline hover:text-amber-900">Clear</button>
        </div>
      )}

      {/* Code Editor Frame */}
      <div className="rounded-xl border border-slate-800 bg-[#0F172A] font-mono text-xs shadow-md overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#1E293B] px-4 py-2.5 text-slate-400">
          <div className="flex items-center space-x-2">
            <div className="h-2.5 w-2.5 rounded-full bg-rose-500/80"></div>
            <div className="h-2.5 w-2.5 rounded-full bg-amber-500/80"></div>
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-500/80"></div>
            <span className="ml-2 font-mono text-[11px] font-bold text-slate-300">{filename}</span>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold bg-white/5 border border-white/10 px-2 py-0.5 rounded">
            {language === 'sql' ? 'PostgreSQL Dialect' : 'Python 3.10+ / SQLAlchemy 2.0'}
          </span>
        </div>

        <div className="max-h-[640px] overflow-auto p-4 leading-relaxed text-slate-200 select-text">
          <pre className="grid grid-cols-1 font-mono text-[11px]">
            {lines.map((line, idx) => {
              const lineNum = idx + 1;
              const isMatch = searchTerm && line.toLowerCase().includes(searchTerm.toLowerCase());

              return (
                <div
                  key={idx}
                  className={`table-row ${isMatch ? 'bg-amber-500/25 text-amber-200 font-bold' : 'hover:bg-white/5'}`}
                >
                  <span className="table-cell select-none pr-4 text-right text-slate-600 text-[11px] w-12 font-mono">
                    {lineNum}
                  </span>
                  <span className="table-cell whitespace-pre-wrap break-all">
                    {line}
                  </span>
                </div>
              );
            })}
          </pre>
        </div>
      </div>
    </div>
  );
};
