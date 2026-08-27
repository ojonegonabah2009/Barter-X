import React, { useState } from 'react';
import { SAMPLE_SIMULATED_DATA } from '../data/schemaData';
import { Terminal, FileText, Truck, Sparkles, CheckCircle2 } from 'lucide-react';

export const QuerySandbox: React.FC = () => {
  const [activeQuery, setActiveQuery] = useState<'3way' | 'boosted' | 'contract'>('3way');
  const [partyASigned, setPartyASigned] = useState(true);
  const [partyBSigned, setPartyBSigned] = useState(true);
  const [partyCSigned, setPartyCSigned] = useState(false);

  const isContractFullySigned = partyASigned && partyBSigned && partyCSigned;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Terminal className="h-5 w-5 text-emerald-500" />
              <h2 className="text-lg font-bold text-slate-900">Interactive Barter Query & Engine Sandbox</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Test relational queries and explore how 3-way trade loops, contract multi-signing, and split logistics execute.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/80">
            <button
              id="sandbox-btn-3way"
              onClick={() => setActiveQuery('3way')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition duration-150 ${
                activeQuery === '3way'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              Triple 3-Way Loop
            </button>
            <button
              id="sandbox-btn-boosted"
              onClick={() => setActiveQuery('boosted')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition duration-150 ${
                activeQuery === 'boosted'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              Boosted Inventory
            </button>
            <button
              id="sandbox-btn-contract"
              onClick={() => setActiveQuery('contract')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition duration-150 ${
                activeQuery === 'contract'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              Digital Contract Escrow
            </button>
          </div>
        </div>

        {/* Sandbox Content */}
        {activeQuery === '3way' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl bg-[#0F172A] p-4 text-emerald-400 font-mono text-xs overflow-x-auto shadow-md border border-slate-800">
              <span className="text-slate-400">-- High performance 3-way circular loop resolution with GIN array query:</span>
              <pre className="mt-1.5 text-emerald-300">
{`SELECT 
    tl.id AS loop_id,
    tl.loop_type,
    tl.status,
    u.full_name AS participant,
    i.title AS offered_item,
    i.estimated_value_tier
FROM trade_loops tl
JOIN users u ON u.id = ANY(tl.involved_user_ids)
JOIN items i ON i.owner_id = u.id
WHERE tl.loop_type = 'triple_3_way' AND tl.status = 'contracts_signed';`}
              </pre>
            </div>

            <div className="flex items-center justify-between mt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Simulated Graph Result: Active 3-Way Cycle
              </h4>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                3 Users in Loop
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SAMPLE_SIMULATED_DATA.users.map((user, idx) => {
                const item = SAMPLE_SIMULATED_DATA.items[idx];
                const nextUser = SAMPLE_SIMULATED_DATA.users[(idx + 1) % 3];
                return (
                  <div key={user.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-sm">{user.full_name}</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                        Trust: {user.trust_rating} ★
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      <strong>Offers:</strong> {item.title} <span className="text-slate-400">({item.category})</span>
                    </div>
                    <div className="text-xs text-purple-800 font-semibold bg-purple-50/80 p-2 rounded-lg border border-purple-200/70 flex items-center justify-between">
                      <span>➔ Swaps to:</span>
                      <strong className="text-purple-900">{nextUser.full_name}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeQuery === 'boosted' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl bg-[#0F172A] p-4 text-emerald-400 font-mono text-xs overflow-x-auto shadow-md border border-slate-800">
              <span className="text-slate-400">-- High-priority query on partial index idx_items_boosted:</span>
              <pre className="mt-1.5 text-emerald-300">
{`SELECT title, category, estimated_value_tier, city, country 
FROM items 
WHERE is_boosted = TRUE AND status = 'available'
ORDER BY boost_expires_at DESC;`}
              </pre>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              {SAMPLE_SIMULATED_DATA.items.filter(i => i.is_boosted).map(item => (
                <div key={item.id} className="rounded-xl border border-amber-300 bg-amber-50/60 p-4 shadow-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-amber-800 uppercase flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-amber-600" /> Featured Boosted
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-700 bg-white/80 border border-amber-200 px-2 py-0.5 rounded">{item.city}, {item.country}</span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm">{item.title}</h4>
                  <p className="text-xs text-slate-600 mt-1">Tier: <strong className="text-slate-800">{item.estimated_value_tier}</strong> • Owner: <strong className="text-slate-800">{item.owner}</strong></p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeQuery === 'contract' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl bg-[#0F172A] p-4 text-emerald-400 font-mono text-xs overflow-x-auto shadow-md border border-slate-800">
              <span className="text-slate-400">-- Multi-Party Digital Contract Ratification:</span>
              <pre className="mt-1.5 text-emerald-300">
{`UPDATE digital_contracts
SET party_c_signed = TRUE,
    signed_at = CURRENT_TIMESTAMP
WHERE trade_loop_id = '9a8b7c6d-5e4f-4321-8765-43210fedcba9'
RETURNING id, party_a_signed, party_b_signed, party_c_signed, signed_at;`}
              </pre>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4 text-purple-600" />
                  <span>3-Party Smart Escrow Contract Signatures</span>
                </h4>
                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  isContractFullySigned
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : 'bg-amber-100 text-amber-800 border-amber-200'
                }`}>
                  {isContractFullySigned ? 'CONTRACT EXECUTED' : 'PENDING SIGNATURES'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center gap-3 p-3.5 bg-white rounded-xl border border-slate-200 cursor-pointer shadow-2xs hover:border-slate-300 transition">
                  <input
                    type="checkbox"
                    checked={partyASigned}
                    onChange={(e) => setPartyASigned(e.target.checked)}
                    className="rounded text-emerald-500 focus:ring-emerald-500 h-4 w-4"
                  />
                  <div className="text-xs">
                    <div className="font-bold text-slate-900">Party A (Elena)</div>
                    <div className={partyASigned ? 'text-emerald-600 font-semibold' : 'text-slate-400'}>
                      {partyASigned ? '✓ Signed' : 'Unsigned'}
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3.5 bg-white rounded-xl border border-slate-200 cursor-pointer shadow-2xs hover:border-slate-300 transition">
                  <input
                    type="checkbox"
                    checked={partyBSigned}
                    onChange={(e) => setPartyBSigned(e.target.checked)}
                    className="rounded text-emerald-500 focus:ring-emerald-500 h-4 w-4"
                  />
                  <div className="text-xs">
                    <div className="font-bold text-slate-900">Party B (Marcus)</div>
                    <div className={partyBSigned ? 'text-emerald-600 font-semibold' : 'text-slate-400'}>
                      {partyBSigned ? '✓ Signed' : 'Unsigned'}
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3.5 bg-white rounded-xl border border-slate-200 cursor-pointer shadow-2xs hover:border-slate-300 transition">
                  <input
                    type="checkbox"
                    checked={partyCSigned}
                    onChange={(e) => setPartyCSigned(e.target.checked)}
                    className="rounded text-emerald-500 focus:ring-emerald-500 h-4 w-4"
                  />
                  <div className="text-xs">
                    <div className="font-bold text-slate-900">Party C (Sophia)</div>
                    <div className={partyCSigned ? 'text-emerald-600 font-semibold' : 'text-slate-400'}>
                      {partyCSigned ? '✓ Signed' : 'Unsigned'}
                    </div>
                  </div>
                </label>
              </div>

              <div className="p-3.5 bg-white rounded-xl border border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-cyan-600" />
                  <span>Logistics Carrier: <strong>FedEx Freight Custom Critical</strong> (Cost: $450.00 split 3-way)</span>
                </div>
                <span className="font-bold text-slate-900">
                  {isContractFullySigned ? 'Dispatch Scheduled' : 'Awaiting Full Execution'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
