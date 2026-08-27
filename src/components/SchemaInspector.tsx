import React, { useState } from 'react';
import { BARTERX_TABLES, BARTERX_ENUMS, TableDef } from '../data/schemaData';
import { Key, Shield, ArrowRight, Tag, Database, Hash, Sparkles } from 'lucide-react';

export const SchemaInspector: React.FC = () => {
  const [selectedTableId, setSelectedTableId] = useState<string>('users');
  const [filterQuery, setFilterQuery] = useState<string>('');

  const selectedTable = BARTERX_TABLES.find((t) => t.id === selectedTableId) || BARTERX_TABLES[0];

  const filteredColumns = selectedTable.columns.filter((c) =>
    c.name.toLowerCase().includes(filterQuery.toLowerCase()) ||
    c.type.toLowerCase().includes(filterQuery.toLowerCase()) ||
    c.description.toLowerCase().includes(filterQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Banner Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 transition">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            <Database className="h-4 w-4 text-emerald-500" />
            <span>Tables</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 tracking-tight">7 Tables</p>
          <p className="mt-1 text-xs text-slate-500">UUIDv4 primary keys throughout</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 transition">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            <Tag className="h-4 w-4 text-blue-500" />
            <span>Custom ENUMs</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 tracking-tight">10 ENUM Types</p>
          <p className="mt-1 text-xs text-slate-500">Strict domain integrity values</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 transition">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            <Hash className="h-4 w-4 text-purple-500" />
            <span>Indexes</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 tracking-tight">17 Indexes</p>
          <p className="mt-1 text-xs text-slate-500">GIN, spatial, partial & b-tree</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 transition">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            <Shield className="h-4 w-4 text-amber-500" />
            <span>Constraints</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 tracking-tight">ACID Hardened</p>
          <p className="mt-1 text-xs text-slate-500">CHECK, FK, UNIQUE, TIMESTAMPTZ</p>
        </div>
      </div>

      {/* Main Table Inspector Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Navigation: Table List */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Database Tables ({BARTERX_TABLES.length})
            </h3>
            <div className="space-y-2">
              {BARTERX_TABLES.map((table) => {
                const isSelected = table.id === selectedTableId;
                return (
                  <button
                    key={table.id}
                    id={`btn-table-${table.id}`}
                    onClick={() => setSelectedTableId(table.id)}
                    className={`w-full text-left rounded-xl p-3.5 border transition duration-150 ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/60 shadow-xs ring-1 ring-emerald-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-mono text-sm font-bold ${isSelected ? 'text-emerald-950' : 'text-slate-900'}`}>
                        {table.name}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        isSelected ? 'bg-emerald-200/70 text-emerald-900' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {table.columns.length} cols
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {table.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PostgreSQL ENUMs Box */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-blue-500" />
                <span>PostgreSQL ENUMs</span>
              </span>
              <span className="text-[10px] font-bold text-slate-400">10 TYPES</span>
            </h4>
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {BARTERX_ENUMS.map((enm) => (
                <div key={enm.name} className="rounded-lg bg-slate-50 p-2.5 border border-slate-200/80 text-xs">
                  <div className="font-mono font-bold text-[11px] text-blue-700">
                    {enm.name}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {enm.values.map((v) => (
                      <span key={v} className="rounded bg-white border border-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
                        '{v}'
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Detail: Selected Table Columns & Indexes */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="font-mono text-xl font-bold text-slate-900">
                    {selectedTable.name}
                  </h2>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                    UUID Primary Key
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{selectedTable.description}</p>
              </div>

              <input
                type="text"
                placeholder="Filter columns..."
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 w-full sm:w-48 bg-slate-50/50"
              />
            </div>

            {/* Columns Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 font-bold">Column</th>
                    <th className="py-2.5 font-bold">PostgreSQL Type</th>
                    <th className="py-2.5 font-bold">Nullability</th>
                    <th className="py-2.5 font-bold">Default / Rules</th>
                    <th className="py-2.5 font-bold">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredColumns.map((col) => (
                    <tr key={col.name} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pr-2 font-mono font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          {col.isPrimary && (
                            <Key className="h-3.5 w-3.5 text-amber-500 shrink-0" title="Primary Key" />
                          )}
                          {col.foreignKey && (
                            <ArrowRight className="h-3.5 w-3.5 text-blue-500 shrink-0" title="Foreign Key" />
                          )}
                          <span>{col.name}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-2 font-mono text-emerald-700 font-bold">
                        {col.type}
                      </td>
                      <td className="py-3 pr-2">
                        {col.nullable ? (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                            NULL
                          </span>
                        ) : (
                          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-700 border border-rose-200">
                            NOT NULL
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-2 font-mono text-[11px] text-slate-600">
                        {col.defaultVal && (
                          <div className="text-slate-700">default: {col.defaultVal}</div>
                        )}
                        {col.foreignKey && (
                          <div className="text-blue-700 font-semibold">FK: {col.foreignKey}</div>
                        )}
                        {col.constraints && col.constraints.map((c, i) => (
                          <div key={i} className="text-purple-700 font-semibold">chk: {c}</div>
                        ))}
                        {!col.defaultVal && !col.foreignKey && !col.constraints && (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 text-slate-600 text-xs leading-relaxed">
                        {col.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Indexes Section */}
            <div className="mt-6 pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Hash className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Production Indexes for {selectedTable.name}</span>
                </span>
                <span className="text-[10px] text-slate-400">{selectedTable.indexes.length} configured</span>
              </h4>
              <div className="space-y-1.5">
                {selectedTable.indexes.map((idx, i) => (
                  <div
                    key={i}
                    className="rounded-lg bg-[#0F172A] p-2.5 font-mono text-xs text-emerald-400 overflow-x-auto shadow-inner border border-slate-800"
                  >
                    {idx}
                  </div>
                ))}
              </div>
            </div>

            {/* Relational Foreign Keys */}
            {selectedTable.relationships.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center gap-1.5">
                  <ArrowRight className="h-3.5 w-3.5 text-blue-500" />
                  <span>Relational Links & Cascades</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedTable.relationships.map((rel, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700 flex items-center justify-between"
                    >
                      <span className="font-mono font-bold text-slate-800">{rel.sourceColumn}</span>
                      <span className="rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold px-1.5 py-0.5 text-[10px] uppercase">
                        {rel.type}
                      </span>
                      <span className="font-mono text-slate-900 font-bold">
                        {rel.targetTable}.{rel.targetColumn}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
