import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import clsx from 'clsx';

import { Transaction } from '@mysten/sui/transactions';
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';

import { daoConfig } from '../dao/daoConfig';

type Proposal = { id: bigint; title: string; yes: bigint };

const chain = 'sui:testnet' as const;

function short(id: string, n = 6) {
  return id ? `${id.slice(0, 2 + n)}…${id.slice(-n)}` : '';
}

export default function DaoPage(): JSX.Element {
  const account = useCurrentAccount();
  const client = useSuiClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  const [tab, setTab] = useState<'global' | 'region'>('global');

  // ===== Global state =====
  const [gBalance, setGBalance] = useState<bigint>(0n);
  const [gProposals, setGProposals] = useState<Proposal[]>([]);
  const [gTitle, setGTitle] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gVoteAmount, setGVoteAmount] = useState('1');

  // ===== Region state =====
  const [residentPassId, setResidentPassId] = useState('');
  const [rBalance, setRBalance] = useState<bigint>(0n);
  const [rProposals, setRProposals] = useState<Proposal[]>([]);
  const [rTitle, setRTitle] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rVoteAmount, setRVoteAmount] = useState('1');

  const isConnected = !!account?.address;

  // =========================
  // Shared: execute
  // =========================
  const execTx = async (tx: Transaction) => {
    if (!isConnected) throw new Error('Wallet 未接続');
    const res = await signAndExecute({ transaction: tx, chain });
    toast.success(`TX: ${res.digest.slice(0, 10)}…`);
    return res;
  };

  // =========================
  // Global: read (balance + proposals)
  // 既存の「開発版 DaoPage」に fetch ロジックがあるなら、そこから移植してここに置き換えてOK
  // =========================
  const refreshGlobal = async () => {
    // TODO: 既存ロジックに置き換え推奨
    // ここは「UI分離」用の枠だけ用意してあります
    // - GlobalGovState を getObject
    // - global_balances table の dynamic field で自分の残高取得
    // - global_proposals table の dynamic fields で提案一覧取得
    // 未実装の場合は 0 / 空のまま表示されます
  };

  // =========================
  // Region: read (balance + proposals)
  // Region の balances / proposals の構造が Global と同じとは限らないため、ここも枠にしています
  // =========================
  const refreshRegion = async () => {
    // TODO: RegionDaoState から残高/提案一覧を読むロジックを実装（コントラクトのTable構造に依存）
  };

  useEffect(() => {
    if (!isConnected) return;
    void refreshGlobal();
  }, [isConnected]);

  // =========================
  // Global: tx
  // =========================
  const createGlobalProposal = async () => {
    if (!gTitle.trim() || !gDesc.trim()) return toast.error('タイトルと説明を入力してください');
    const tx = new Transaction();
    tx.moveCall({
      target: `${daoConfig.govPkgId}::platform::create_global_proposal`,
      arguments: [
        tx.object(daoConfig.globalGovStateId),
        tx.pure.string(gTitle),
        tx.pure.string(gDesc),
      ],
    });
    await execTx(tx);
    setGTitle('');
    setGDesc('');
    await refreshGlobal();
  };

  const voteGlobal = async (proposalId: bigint) => {
    const amt = BigInt(gVoteAmount || '0');
    if (amt <= 0n) return toast.error('投票量は1以上');
    const tx = new Transaction();
    tx.moveCall({
      target: `${daoConfig.govPkgId}::platform::vote_global`,
      arguments: [
        tx.object(daoConfig.globalGovStateId),
        tx.pure.u64(proposalId),
        tx.pure.u64(amt),
      ],
    });
    await execTx(tx);
    await refreshGlobal();
  };

  // =========================
  // Region: tx
  // =========================
  const requirePass = () => {
    if (!residentPassId) {
      toast.error('ResidentPass（住民票NFT）の objectId が必要です');
      return false;
    }
    return true;
  };

  const createRegionProposal = async () => {
    if (!requirePass()) return;
    if (!rTitle.trim() || !rDesc.trim()) return toast.error('タイトルと説明を入力してください');

    const tx = new Transaction();
    tx.moveCall({
      target: `${daoConfig.platformPkgId}::region_dao::create_local_proposal`,
      arguments: [
        tx.object(daoConfig.regionDaoStateId),
        tx.object(residentPassId),
        tx.pure.string(rTitle),
        tx.pure.string(rDesc),
      ],
    });
    await execTx(tx);
    setRTitle('');
    setRDesc('');
    await refreshRegion();
  };

  const voteRegion = async (proposalId: bigint) => {
    if (!requirePass()) return;
    const amt = BigInt(rVoteAmount || '0');
    if (amt <= 0n) return toast.error('投票量は1以上');

    const tx = new Transaction();
    tx.moveCall({
      target: `${daoConfig.platformPkgId}::region_dao::vote_local`,
      arguments: [
        tx.object(daoConfig.regionDaoStateId),
        tx.object(residentPassId),
        tx.pure.u64(proposalId),
        tx.pure.u64(amt),
      ],
    });
    await execTx(tx);
    await refreshRegion();
  };

  const detectResidentPass = async () => {
    if (!account?.address) return;
    const res = await client.getOwnedObjects({
      owner: account.address,
      options: { showType: true },
      limit: 50,
    });

    const hit = (res.data ?? []).find((o) => {
      const t = (o.data as any)?.type as string | undefined;
      return t?.endsWith('::ResidentPass');
    });

    if (hit?.data?.objectId) {
      setResidentPassId(hit.data.objectId);
      toast.success(`ResidentPass: ${short(hit.data.objectId)}`);
      await refreshRegion();
    } else {
      toast.error('ResidentPass が見つかりません（limit=50内）');
    }
  };

  if (!isConnected) {
    return (
      <div className="p-4">
        <div className="rounded-2xl bg-white/40 border border-white/50 p-4">
          <div className="text-sm font-bold text-slate-800">Wallet 未接続</div>
          <div className="text-xs text-slate-600 mt-1">右上の ConnectButton で接続してください。</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="rounded-2xl bg-white/70 border border-white/50 p-4">
        <div className="flex items-center justify-between">
          <div className="text-lg font-bold">DAO</div>
          <div className="text-xs text-slate-600">testnet</div>
        </div>

        {/* Tabs */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            className={clsx(
              'py-2 rounded-xl font-bold text-sm border border-white/50',
              tab === 'global' ? 'bg-white text-slate-900' : 'bg-white/40 text-slate-600'
            )}
            onClick={() => setTab('global')}
          >
            全体DAO
          </button>
          <button
            className={clsx(
              'py-2 rounded-xl font-bold text-sm border border-white/50',
              tab === 'region' ? 'bg-white text-slate-900' : 'bg-white/40 text-slate-600'
            )}
            onClick={() => setTab('region')}
          >
            地方DAO
          </button>
        </div>
      </div>

      {/* Global */}
      {tab === 'global' && (
        <>
          <div className="rounded-2xl bg-white/60 border border-white/50 p-4">
            <div className="text-sm text-slate-600">あなたの投票力</div>
            <div className="text-2xl font-extrabold">{gBalance.toString()}</div>
            <button
              className="mt-3 w-full py-2 rounded-xl bg-white/70 border border-white/50 font-bold"
              onClick={() => refreshGlobal().catch((e) => toast.error(e?.message ?? String(e)))}
            >
              更新
            </button>
          </div>

          <div className="rounded-2xl bg-white/60 border border-white/50 p-4 space-y-2">
            <div className="font-bold">新しい提案</div>
            <input className="w-full rounded-xl p-2 bg-white/70 border border-white/50"
              placeholder="タイトル"
              value={gTitle}
              onChange={(e) => setGTitle(e.target.value)}
            />
            <textarea className="w-full rounded-xl p-2 bg-white/70 border border-white/50 min-h-[90px]"
              placeholder="説明"
              value={gDesc}
              onChange={(e) => setGDesc(e.target.value)}
            />
            <button
              className="w-full py-2 rounded-xl bg-blue-600 text-white font-bold"
              onClick={() => createGlobalProposal().catch((e) => toast.error(e?.message ?? String(e)))}
            >
              提案する
            </button>
          </div>

          <div className="rounded-2xl bg-white/60 border border-white/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold">提案一覧</div>
              <input
                className="w-28 rounded-xl p-2 bg-white/70 border border-white/50 text-sm"
                placeholder="投票量"
                value={gVoteAmount}
                onChange={(e) => setGVoteAmount(e.target.value)}
              />
            </div>

            {gProposals.length === 0 ? (
              <div className="text-sm text-slate-600">提案はまだありません</div>
            ) : (
              <div className="space-y-2">
                {gProposals.map((p) => (
                  <div key={p.id.toString()} className="rounded-xl bg-white/70 border border-white/50 p-3">
                    <div className="font-bold">#{p.id.toString()} {p.title}</div>
                    <div className="text-sm text-slate-600">YES: {p.yes.toString()}</div>
                    <button
                      className="mt-2 w-full py-2 rounded-xl bg-slate-900 text-white font-bold"
                      onClick={() => voteGlobal(p.id).catch((e) => toast.error(e?.message ?? String(e)))}
                    >
                      投票する
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Region */}
      {tab === 'region' && (
        <>
          <div className="rounded-2xl bg-white/60 border border-white/50 p-4 space-y-2">
            <div className="font-bold">住民票（ResidentPass）</div>
            <input
              className="w-full rounded-xl p-2 bg-white/70 border border-white/50 text-sm"
              placeholder="ResidentPass objectId（0x...）"
              value={residentPassId}
              onChange={(e) => setResidentPassId(e.target.value)}
            />
            <button
              className="w-full py-2 rounded-xl bg-white/80 border border-white/50 font-bold"
              onClick={() => detectResidentPass().catch((e) => toast.error(e?.message ?? String(e)))}
            >
              自動検出
            </button>
          </div>

          <div className="rounded-2xl bg-white/60 border border-white/50 p-4">
            <div className="text-sm text-slate-600">あなたの投票力</div>
            <div className="text-2xl font-extrabold">{rBalance.toString()}</div>
            <button
              className="mt-3 w-full py-2 rounded-xl bg-white/70 border border-white/50 font-bold"
              onClick={() => refreshRegion().catch((e) => toast.error(e?.message ?? String(e)))}
            >
              更新
            </button>
          </div>

          <div className="rounded-2xl bg-white/60 border border-white/50 p-4 space-y-2">
            <div className="font-bold">新しい提案</div>
            <input className="w-full rounded-xl p-2 bg-white/70 border border-white/50"
              placeholder="タイトル"
              value={rTitle}
              onChange={(e) => setRTitle(e.target.value)}
            />
            <textarea className="w-full rounded-xl p-2 bg-white/70 border border-white/50 min-h-[90px]"
              placeholder="説明"
              value={rDesc}
              onChange={(e) => setRDesc(e.target.value)}
            />
            <button
              className="w-full py-2 rounded-xl bg-blue-600 text-white font-bold"
              onClick={() => createRegionProposal().catch((e) => toast.error(e?.message ?? String(e)))}
            >
              提案する
            </button>
          </div>

          <div className="rounded-2xl bg-white/60 border border-white/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold">提案一覧</div>
              <input
                className="w-28 rounded-xl p-2 bg-white/70 border border-white/50 text-sm"
                placeholder="投票量"
                value={rVoteAmount}
                onChange={(e) => setRVoteAmount(e.target.value)}
              />
            </div>

            {rProposals.length === 0 ? (
              <div className="text-sm text-slate-600">提案はまだありません</div>
            ) : (
              <div className="space-y-2">
                {rProposals.map((p) => (
                  <div key={p.id.toString()} className="rounded-xl bg-white/70 border border-white/50 p-3">
                    <div className="font-bold">#{p.id.toString()} {p.title}</div>
                    <div className="text-sm text-slate-600">YES: {p.yes.toString()}</div>
                    <button
                      className="mt-2 w-full py-2 rounded-xl bg-slate-900 text-white font-bold"
                      onClick={() => voteRegion(p.id).catch((e) => toast.error(e?.message ?? String(e)))}
                    >
                      投票する
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
