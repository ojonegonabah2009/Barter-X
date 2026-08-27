/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BarterMarketplace } from './components/BarterMarketplace';
import { Navbar } from './components/Navbar';
import { SchemaInspector } from './components/SchemaInspector';
import { ERDiagram } from './components/ERDiagram';
import { CodeViewer } from './components/CodeViewer';
import { ScaleArchitecture } from './components/ScaleArchitecture';
import { QuerySandbox } from './components/QuerySandbox';
import { RAW_SQL_CODE, RAW_PYTHON_CODE } from './data/rawCode';
import { ShoppingBag, Database } from 'lucide-react';

export default function App() {
  const [mainView, setMainView] = useState<'marketplace' | 'architecture'>('marketplace');
  const [activeTab, setActiveTab] = useState<'schema' | 'er' | 'sql' | 'python' | 'architecture' | 'sandbox'>('schema');

  const downloadFile = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSql = () => {
    downloadFile('SCHEMA.sql', RAW_SQL_CODE, 'text/sql');
  };

  const handleDownloadPython = () => {
    downloadFile('database_setup.py', RAW_PYTHON_CODE, 'text/x-python');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F2C59] flex flex-col font-sans antialiased">
      {/* Top Global Mode Switcher Pill Bar */}
      <div className="bg-[#030712] text-white border-b border-white/10 px-4 py-2 text-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-extrabold text-[#F97316] tracking-wider uppercase text-[11px]">
            BARTERX PLATFORM
          </span>
          <span className="text-white/30 hidden sm:inline">|</span>
          <span className="text-slate-400 hidden sm:inline">
            Global Money-Free Exchange Matrix
          </span>
        </div>

        <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-xl border border-white/10">
          <button
            id="btn-mode-marketplace"
            onClick={() => setMainView('marketplace')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-xs transition cursor-pointer ${
              mainView === 'marketplace'
                ? 'bg-[#F97316] text-white shadow-xs'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Marketplace Feed</span>
          </button>

          <button
            id="btn-mode-architecture"
            onClick={() => setMainView('architecture')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-xs transition cursor-pointer ${
              mainView === 'architecture'
                ? 'bg-[#0F2C59] text-white border border-blue-400/40 shadow-xs'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Database className="h-3.5 w-3.5 text-blue-400" />
            <span>Database Hub</span>
          </button>
        </div>
      </div>

      {mainView === 'marketplace' ? (
        <BarterMarketplace />
      ) : (
        <div className="flex-1 flex flex-col">
          <Navbar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onDownloadSql={handleDownloadSql}
            onDownloadPython={handleDownloadPython}
          />

          <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-6">
            {activeTab === 'schema' && <SchemaInspector />}
            {activeTab === 'er' && <ERDiagram />}
            {activeTab === 'sql' && (
              <CodeViewer
                title="Complete Production PostgreSQL SQL Schema"
                filename="SCHEMA.sql"
                language="sql"
                code={RAW_SQL_CODE}
                onDownload={handleDownloadSql}
              />
            )}
            {activeTab === 'python' && (
              <CodeViewer
                title="Production FastAPI & SQLAlchemy Models Database Initialization Backend"
                filename="database_setup.py"
                language="python"
                code={RAW_PYTHON_CODE}
                onDownload={handleDownloadPython}
              />
            )}
            {activeTab === 'architecture' && <ScaleArchitecture />}
            {activeTab === 'sandbox' && <QuerySandbox />}
          </main>

          {/* Footer for Architecture View */}
          <footer className="border-t border-slate-200 bg-white py-3 text-xs text-slate-500 shadow-xs">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-medium tracking-wide">
              <div className="flex flex-wrap items-center gap-4 text-slate-600">
                <span className="font-semibold text-slate-800">BarterX Engine</span>
                <span>Nodes: <strong className="text-slate-700">42</strong> (London, NY, Tokyo)</span>
                <span>Database: <strong className="text-slate-700">PostgreSQL 14+ / 15.4</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-emerald-700 font-semibold">System Health: 100% (24.2ms)</span>
              </div>
            </div>
          </footer>
        </div>
      )}
    </div>
  );
}

