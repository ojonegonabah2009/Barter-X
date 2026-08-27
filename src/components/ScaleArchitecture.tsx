import React from 'react';
import { Shield, Zap, Globe, Cpu, Database, CheckCircle2, Lock } from 'lucide-react';

export const ScaleArchitecture: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Top Architecture Grid */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-2">
          <Globe className="h-5 w-5 text-emerald-500" />
          <h2 className="text-lg font-bold text-slate-900">
            Global High-Throughput Barter Engine Architecture
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Designed specifically to scale across millions of global users performing direct 2-way and 3-way multi-node circular swaps with strict data consistency and zero currency handling.
        </p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 hover:border-slate-300 transition">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm mb-2">
              <Zap className="h-4 w-4 text-amber-500" />
              <span>GIN Array Indexing</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Using PostgreSQL Generalized Inverted Indexes on <code className="bg-slate-200 px-1 py-0.5 rounded font-mono text-[10px] text-slate-800">trade_loops.involved_user_ids</code> (UUID[]) allows logarithmic <code className="font-mono text-[10px] text-slate-800">@&gt;</code> containment queries during real-time matching graph resolution.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 hover:border-slate-300 transition">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm mb-2">
              <Lock className="h-4 w-4 text-emerald-500" />
              <span>ACID Multi-Sign Escrow</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              <code className="bg-slate-200 px-1 py-0.5 rounded font-mono text-[10px] text-slate-800">digital_contracts</code> enforce multi-party cryptographic signing (Party A, B, and optional C) with atomic transitions ensuring no swap proceeds until 100% agreement.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 hover:border-slate-300 transition">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm mb-2">
              <Cpu className="h-4 w-4 text-blue-500" />
              <span>Enterprise Connection Pooling</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pre-configured SQLAlchemy engine with <code className="font-mono text-[10px] text-slate-800">pool_size=20</code>, <code className="font-mono text-[10px] text-slate-800">max_overflow=10</code>, and <code className="font-mono text-[10px] text-slate-800">pool_pre_ping=True</code> guarantees resilience against transient connection drops and socket timeouts.
            </p>
          </div>
        </div>
      </div>

      {/* Deep-Dive Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Index Strategy */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-purple-500" />
              <h3 className="font-bold text-slate-900 text-sm">PostgreSQL Indexing Strategy</h3>
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Production Tuned</span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
              <span className="font-mono font-bold text-emerald-700">idx_trade_loops_involved_users (GIN)</span>
              <p className="text-slate-600 mt-1">
                Enables instantaneous lookup of all trade cycles in which any individual user is currently participating:
              </p>
              <pre className="mt-2 p-2.5 bg-[#0F172A] text-emerald-400 rounded-lg font-mono text-[11px] overflow-x-auto border border-slate-800">
{`SELECT * FROM trade_loops 
WHERE involved_user_ids @> ARRAY['$USER_UUID']::uuid[];`}
              </pre>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
              <span className="font-mono font-bold text-blue-700">idx_items_location (Partial Spatial)</span>
              <p className="text-slate-600 mt-1">
                Partial composite B-tree on <code className="font-mono text-slate-800">(latitude, longitude) WHERE latitude IS NOT NULL</code> filters geo-tagged inventory with minimal index footprint.
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
              <span className="font-mono font-bold text-amber-700">idx_items_boosted (Partial Active Boosts)</span>
              <p className="text-slate-600 mt-1">
                Restricted to only <code className="font-mono text-slate-800">WHERE is_boosted = TRUE</code>, ensuring the top-of-feed featured auctions load in sub-millisecond query time.
              </p>
            </div>
          </div>
        </div>

        {/* Security & Integrity Checklist */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-emerald-500" />
              <h3 className="font-bold text-slate-900 text-sm">Security & Compliance Safeguards</h3>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded uppercase">Verified</span>
          </div>

          <div className="space-y-3 text-xs text-slate-700">
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">Zero Plaintext Credentials:</strong>
                <p className="text-slate-600 mt-0.5">Password hashes are stored in <code className="font-mono text-[10px] text-slate-800">users.password_hash</code> and strictly omitted from all public Pydantic serializer responses.</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">Double-Entry Financial Integrity:</strong>
                <p className="text-slate-600 mt-0.5">Monetization ledger via <code className="font-mono text-[10px] text-slate-800">premium_transactions</code> records immutable payment gateway references with unique constraints.</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">Constraint-Driven Reliability:</strong>
                <p className="text-slate-600 mt-0.5">Hard database CHECK constraints enforce non-negative shipping costs (<code className="font-mono text-[10px] text-slate-800">total_delivery_cost &gt;= 0.00</code>) and valid rating intervals (0.00 - 5.00).</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">CORS & Lifespan Readiness:</strong>
                <p className="text-slate-600 mt-0.5">FastAPI backend handles automatic startup table synchronization via modern <code className="font-mono text-[10px] text-slate-800">lifespan</code> event handler with CORS middleware enabled.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
