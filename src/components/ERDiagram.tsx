import React from 'react';
import { Users, Package, Heart, RefreshCw, FileText, Truck, CreditCard, ArrowDown, Database, ShieldCheck } from 'lucide-react';

export const ERDiagram: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-emerald-500" />
              <h2 className="text-lg font-bold text-slate-900">Entity Relationship (ER) Schema Architecture</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Relational graph topology showing 1:N and N:1 cascade references, foreign keys, and multi-user arrays.
            </p>
          </div>
          <span className="self-start sm:self-auto rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700 uppercase tracking-wider">
            PostgreSQL 14+ Dialect
          </span>
        </div>

        {/* Diagram Canvas */}
        <div className="mt-6 p-6 rounded-xl bg-[#0F172A] text-white overflow-x-auto shadow-md border border-slate-800">
          <div className="min-w-[780px] grid grid-cols-3 gap-8 relative">
            
            {/* Column 1: Users & User-centric entities */}
            <div className="space-y-6">
              {/* Users Node */}
              <div className="rounded-xl border-2 border-emerald-500 bg-[#1E293B] p-4 shadow-lg">
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-emerald-400" />
                    <span className="font-mono font-bold text-emerald-400">users</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                    Root Entity
                  </span>
                </div>
                <div className="font-mono text-[11px] space-y-1 text-slate-300">
                  <div className="text-amber-400 font-bold">PK: id (UUID)</div>
                  <div>email (VARCHAR 320, UNIQUE)</div>
                  <div>password_hash (TEXT)</div>
                  <div>full_name (VARCHAR 255)</div>
                  <div>trust_rating (DECIMAL 4,2)</div>
                  <div>id_verification_status (ENUM)</div>
                  <div>account_tier (ENUM)</div>
                  <div>subscription_expires_at</div>
                </div>
              </div>

              <div className="flex justify-center text-slate-500">
                <ArrowDown className="h-5 w-5 animate-pulse text-emerald-400" />
              </div>

              {/* Wishlist Node */}
              <div className="rounded-xl border border-slate-700 bg-[#1E293B] p-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-pink-400" />
                    <span className="font-mono font-bold text-pink-400">hooks_wishlist</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-white/10 text-slate-300 px-2 py-0.5 rounded border border-white/10">
                    FK: user_id
                  </span>
                </div>
                <div className="font-mono text-[11px] space-y-1 text-slate-300">
                  <div className="text-amber-400 font-bold">PK: id (UUID)</div>
                  <div className="text-blue-400 font-semibold">FK: user_id ➔ users.id</div>
                  <div>search_query_text (TEXT)</div>
                  <div>preferred_category (ENUM)</div>
                  <div>max_distance_miles (DECIMAL)</div>
                </div>
              </div>

              {/* Premium Transactions Node */}
              <div className="rounded-xl border border-slate-700 bg-[#1E293B] p-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-amber-400" />
                    <span className="font-mono font-bold text-amber-400">premium_transactions</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-white/10 text-slate-300 px-2 py-0.5 rounded border border-white/10">
                    FK: user_id
                  </span>
                </div>
                <div className="font-mono text-[11px] space-y-1 text-slate-300">
                  <div className="text-amber-400 font-bold">PK: id (UUID)</div>
                  <div className="text-blue-400 font-semibold">FK: user_id ➔ users.id</div>
                  <div>payment_type (ENUM)</div>
                  <div>amount_paid (DECIMAL 18,2)</div>
                  <div>payment_gateway_ref (UNIQUE)</div>
                  <div>transaction_date (TIMESTAMPTZ)</div>
                </div>
              </div>
            </div>

            {/* Column 2: Items & Graph Engine */}
            <div className="space-y-6">
              {/* Items Node */}
              <div className="rounded-xl border-2 border-cyan-500 bg-[#1E293B] p-4 shadow-lg">
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-cyan-400" />
                    <span className="font-mono font-bold text-cyan-400">items</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/30">
                    Inventory Node
                  </span>
                </div>
                <div className="font-mono text-[11px] space-y-1 text-slate-300">
                  <div className="text-amber-400 font-bold">PK: id (UUID)</div>
                  <div className="text-blue-400 font-semibold">FK: owner_id ➔ users.id</div>
                  <div>title (VARCHAR 255)</div>
                  <div>category (ENUM)</div>
                  <div>estimated_value_tier (ENUM)</div>
                  <div>latitude, longitude (DECIMAL)</div>
                  <div>city, country (VARCHAR)</div>
                  <div>status (available/reserved/swapped)</div>
                  <div>is_boosted, boost_expires_at</div>
                </div>
              </div>

              <div className="flex justify-center text-slate-500">
                <ArrowDown className="h-5 w-5 animate-pulse text-purple-400" />
              </div>

              {/* Trade Loops Engine Node */}
              <div className="rounded-xl border-2 border-purple-500 bg-[#1E293B] p-4 shadow-lg">
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 text-purple-400" />
                    <span className="font-mono font-bold text-purple-400">trade_loops</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded border border-purple-500/30">
                    Cycle Graph
                  </span>
                </div>
                <div className="font-mono text-[11px] space-y-1 text-slate-300">
                  <div className="text-amber-400 font-bold">PK: id (UUID)</div>
                  <div>loop_type (direct_2_way / triple_3_way)</div>
                  <div className="text-purple-300 font-bold bg-purple-950/80 px-1.5 py-0.5 rounded border border-purple-500/40">
                    GIN ARRAY: involved_user_ids (UUID[])
                  </div>
                  <div>status (matching/proposed/etc.)</div>
                </div>
              </div>
            </div>

            {/* Column 3: Legal Escrow & Shipping Logistics */}
            <div className="space-y-6">
              {/* Digital Contracts */}
              <div className="rounded-xl border border-slate-700 bg-[#1E293B] p-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-400" />
                    <span className="font-mono font-bold text-emerald-400">digital_contracts</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-white/10 text-slate-300 px-2 py-0.5 rounded border border-white/10">
                    Escrow Legal
                  </span>
                </div>
                <div className="font-mono text-[11px] space-y-1 text-slate-300">
                  <div className="text-amber-400 font-bold">PK: id (UUID)</div>
                  <div className="text-purple-400 font-semibold">FK: trade_loop_id ➔ trade_loops.id</div>
                  <div>legal_contract_text (TEXT)</div>
                  <div>party_a_signed (BOOLEAN)</div>
                  <div>party_b_signed (BOOLEAN)</div>
                  <div>party_c_signed (BOOLEAN)</div>
                  <div>signed_at (TIMESTAMPTZ)</div>
                </div>
              </div>

              {/* Deliveries Logistics */}
              <div className="rounded-xl border border-slate-700 bg-[#1E293B] p-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-cyan-400" />
                    <span className="font-mono font-bold text-cyan-400">deliveries_logistics</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-white/10 text-slate-300 px-2 py-0.5 rounded border border-white/10">
                    Logistics & Freight
                  </span>
                </div>
                <div className="font-mono text-[11px] space-y-1 text-slate-300">
                  <div className="text-amber-400 font-bold">PK: id (UUID)</div>
                  <div className="text-purple-400 font-semibold">FK: trade_loop_id ➔ trade_loops.id</div>
                  <div>carrier_name (VARCHAR 255)</div>
                  <div>delivery_status (ENUM)</div>
                  <div>total_delivery_cost (DECIMAL 18,2)</div>
                  <div>party_a_cost_share (DECIMAL 18,2)</div>
                  <div>party_b_cost_share (DECIMAL 18,2)</div>
                  <div>payment_status (ENUM)</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-600 font-medium">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded bg-amber-400"></div>
            <span>Primary Key (UUIDv4)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded bg-blue-500"></div>
            <span>Foreign Key (CASCADE)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded bg-purple-500"></div>
            <span>Array Index (GIN Inverted)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded bg-emerald-500"></div>
            <span>Check & ACID Constraints</span>
          </div>
        </div>
      </div>
    </div>
  );
};
