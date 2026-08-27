import React from 'react';
import { Database, FileCode, Layers, ShieldCheck, Download, Activity } from 'lucide-react';
import { BarterLogo } from './BarterLogo';

interface NavbarProps {
  activeTab: 'schema' | 'er' | 'sql' | 'python' | 'architecture' | 'sandbox';
  setActiveTab: (tab: 'schema' | 'er' | 'sql' | 'python' | 'architecture' | 'sandbox') => void;
  onDownloadSql: () => void;
  onDownloadPython: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onDownloadSql,
  onDownloadPython,
}) => {
  return (
    <header className="sticky top-0 z-50 bg-[#0F172A] border-b border-white/10 text-white shadow-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-3">
            <BarterLogo size={36} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black tracking-tight text-white font-sans">
                  BARTER <span className="text-[#F97316]">X</span>
                </span>
                <span className="text-orange-400 text-[10px] font-bold uppercase tracking-widest bg-orange-500/10 px-2 py-0.5 rounded border border-orange-500/20">
                  Database Hub
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Seamless Swapping • PostgreSQL 14+ Relational Core
              </p>
            </div>
          </div>

          {/* Center/Right Status Badges & User Meta */}
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Live Matching Engine Badge */}
            <div className="hidden md:flex items-center gap-2 bg-white/10 px-3.5 py-1.5 rounded-full border border-white/10 text-xs font-medium text-slate-200">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
              </span>
              <span>Live Matching Engine</span>
            </div>

            {/* Fast Download Triggers */}
            <div className="flex items-center gap-2">
              <button
                id="btn-download-sql"
                onClick={onDownloadSql}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/20 hover:text-white border border-white/10 transition"
                title="Download SCHEMA.sql"
              >
                <Download className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline">SCHEMA.sql</span>
                <span className="sm:hidden">SQL</span>
              </button>
              <button
                id="btn-download-python"
                onClick={onDownloadPython}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/20 hover:text-white border border-white/10 transition"
                title="Download database_setup.py"
              >
                <Download className="h-3.5 w-3.5 text-cyan-400" />
                <span className="hidden sm:inline">database_setup.py</span>
                <span className="sm:hidden">Py</span>
              </button>
            </div>

            {/* User Profile Badge */}
            <div className="flex items-center gap-3 border-l border-white/15 pl-4 sm:pl-6">
              <div className="text-right hidden sm:block">
                <p className="text-[10px] font-bold leading-none text-emerald-400 tracking-wider">GOLD TIER</p>
                <p className="text-xs font-bold text-slate-200 mt-0.5">Alex Rivera</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-slate-800 border-2 border-emerald-500 flex items-center justify-center text-xs font-bold text-emerald-400 shadow-sm">
                AR
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1.5 overflow-x-auto border-t border-white/10 py-2.5 no-scrollbar">
          <button
            id="tab-schema-inspector"
            onClick={() => setActiveTab('schema')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'schema'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Table Schema (7 Tables)</span>
          </button>
          <button
            id="tab-er-diagram"
            onClick={() => setActiveTab('er')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'er'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            <span>Relational ER Diagram</span>
          </button>
          <button
            id="tab-sql-code"
            onClick={() => setActiveTab('sql')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'sql'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <FileCode className="h-3.5 w-3.5" />
            <span>SCHEMA.sql (PostgreSQL)</span>
          </button>
          <button
            id="tab-python-code"
            onClick={() => setActiveTab('python')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'python'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <FileCode className="h-3.5 w-3.5" />
            <span>database_setup.py (FastAPI)</span>
          </button>
          <button
            id="tab-architecture"
            onClick={() => setActiveTab('architecture')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'architecture'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Scale & Index Architecture</span>
          </button>
          <button
            id="tab-sandbox"
            onClick={() => setActiveTab('sandbox')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'sandbox'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Multi-Way Loop Sandbox</span>
          </button>
        </div>
      </div>
    </header>
  );
};
