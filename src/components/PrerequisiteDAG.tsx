import React from 'react';
import { AlertTriangle, CheckCircle2, CircleDashed, GitBranch, Sparkles, XCircle } from 'lucide-react';
import { ConceptNode, DomainBlueprint, NodeBeliefState, NodeStatus } from '../types/faultline';
import { getStatusLabel } from '../engine/diagnosticEngine';

interface PrerequisiteDAGProps {
  domain: DomainBlueprint;
  beliefs: Record<string, NodeBeliefState>;
  selectedNodeId: string | null;
  activeTargetNodeId?: string;
  onSelectNode: (nodeId: string) => void;
  isDark: boolean;
}

const STATUS_STYLES: Record<
  NodeStatus,
  {
    fillDark: string;
    strokeDark: string;
    fillLight: string;
    strokeLight: string;
    badgeBg: string;
    badgeText: string;
    dot: string;
  }
> = {
  unprobed: {
    fillDark: '#0F1A30',
    strokeDark: '#263B63',
    fillLight: '#FFFFFF',
    strokeLight: '#CBD5E1',
    badgeBg: 'bg-slate-800/80 text-slate-300 border-slate-700',
    badgeText: 'text-slate-400',
    dot: '#64748B',
  },
  mastered: {
    fillDark: '#092421',
    strokeDark: '#10B981',
    fillLight: '#ECFDF5',
    strokeLight: '#059669',
    badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    badgeText: 'text-emerald-400',
    dot: '#10B981',
  },
  fragile: {
    fillDark: '#271E0B',
    strokeDark: '#F59E0B',
    fillLight: '#FFFBEB',
    strokeLight: '#D97706',
    badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    badgeText: 'text-amber-400',
    dot: '#F59E0B',
  },
  fractured: {
    fillDark: '#2A0F19',
    strokeDark: '#F43F5E',
    fillLight: '#FFF1F2',
    strokeLight: '#E11D48',
    badgeBg: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    badgeText: 'text-rose-400',
    dot: '#F43F5E',
  },
};

export const PrerequisiteDAG: React.FC<PrerequisiteDAGProps> = ({
  domain,
  beliefs,
  selectedNodeId,
  activeTargetNodeId,
  onSelectNode,
  isDark,
}) => {
  const activeNode: ConceptNode =
    domain.nodes.find((n) => n.id === selectedNodeId) ||
    domain.nodes.find((n) => n.id === activeTargetNodeId) ||
    domain.nodes[0];

  const activeBelief = beliefs[activeNode.id];

  const W = 640;
  const H = 420;
  const nodePos = (node: ConceptNode) => ({
    cx: (node.x / 100) * (W - 140) + 70,
    cy: (node.y / 100) * (H - 80) + 40,
  });

  const edges: { from: ConceptNode; to: ConceptNode; isFaultPath: boolean }[] = [];
  for (const node of domain.nodes) {
    for (const prereqId of node.prerequisites) {
      const prereq = domain.nodes.find((n) => n.id === prereqId);
      if (prereq) {
        const fromState = beliefs[prereq.id];
        const toState = beliefs[node.id];
        const isFaultPath =
          fromState?.status === 'fractured' &&
          (toState?.status === 'fragile' || toState?.status === 'fractured');
        edges.push({ from: prereq, to: node, isFaultPath });
      }
    }
  }

  return (
    <div
      className={`flex flex-col rounded-xl border ${
        isDark
          ? 'border-navy-700/80 bg-navy-900/90 shadow-elevated'
          : 'border-slate-200 bg-white shadow-sm'
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 ${
          isDark ? 'border-navy-700/70' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
              isDark
                ? 'border-ice-400/25 bg-ice-400/10 text-ice-400'
                : 'border-blue-200 bg-blue-50 text-blue-600'
            }`}
          >
            <GitBranch className="h-4 w-4" />
          </div>
          <div>
            <h2
              className={`text-sm font-semibold tracking-tight ${
                isDark ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              Prerequisite Knowledge Graph
            </h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Bayesian belief propagation · Click any node to inspect invariants
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Mastered
          </span>
          <span className="flex items-center gap-1.5 text-amber-400">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Fragile
          </span>
          <span className="flex items-center gap-1.5 text-rose-400">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Fractured
          </span>
          <span className={`flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            <span className="h-2 w-2 rounded-full bg-slate-500" />
            Unprobed
          </span>
        </div>
      </div>

      <div
        className={`relative overflow-hidden px-2 py-2 ${
          isDark ? 'dag-grid-dark bg-navy-950/70' : 'dag-grid-light bg-slate-50/70'
        }`}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="h-[340px] w-full select-none sm:h-[380px]">
          <defs>
            <marker
              id="arrow-default"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill={isDark ? '#3B568A' : '#94A3B8'} />
            </marker>
            <marker
              id="arrow-fault"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#F43F5E" />
            </marker>
          </defs>

          {[
            { y: 40, text: 'L0 FOUNDATIONS' },
            { y: 162, text: 'L1 MECHANISMS' },
            { y: 274, text: 'L2 SYNTHESIS' },
            { y: 368, text: 'L3 TRANSFER' },
          ].map((tier) => (
            <text
              key={tier.text}
              x={10}
              y={tier.y}
              fill={isDark ? '#334873' : '#94A3B8'}
              fontSize="8.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              letterSpacing="0.06em"
            >
              {tier.text}
            </text>
          ))}

          {edges.map(({ from, to, isFaultPath }) => {
            const p1 = nodePos(from);
            const p2 = nodePos(to);
            const dy = p2.cy - p1.cy;
            const d = `M ${p1.cx} ${p1.cy + 20} C ${p1.cx} ${p1.cy + dy * 0.55}, ${p2.cx} ${
              p2.cy - dy * 0.55
            }, ${p2.cx} ${p2.cy - 22}`;
            return (
              <path
                key={`${from.id}-${to.id}`}
                d={d}
                fill="none"
                stroke={isFaultPath ? '#F43F5E' : isDark ? '#273E6B' : '#CBD5E1'}
                strokeWidth={isFaultPath ? 2.2 : 1.4}
                strokeDasharray={isFaultPath ? '5 4' : undefined}
                markerEnd={isFaultPath ? 'url(#arrow-fault)' : 'url(#arrow-default)'}
                className="transition-all duration-300"
              />
            );
          })}

          {domain.nodes.map((node) => {
            const { cx, cy } = nodePos(node);
            const belief = beliefs[node.id];
            const status = belief?.status ?? 'unprobed';
            const style = STATUS_STYLES[status];
            const isSelected = activeNode.id === node.id;
            const isActiveTarget = activeTargetNodeId === node.id;
            const probPct = Math.round((belief?.pMastery ?? 0.5) * 100);

            return (
              <g
                key={node.id}
                transform={`translate(${cx}, ${cy})`}
                onClick={() => onSelectNode(node.id)}
                className="cursor-pointer"
              >
                {(isSelected || isActiveTarget) && (
                  <rect
                    x={-68}
                    y={-24}
                    width={136}
                    height={48}
                    rx={12}
                    fill="none"
                    stroke={isSelected ? '#38BDF8' : '#3B82F6'}
                    strokeWidth={isSelected ? 1.8 : 1.2}
                    strokeDasharray={isSelected ? undefined : '4 3'}
                    opacity={0.9}
                  />
                )}

                <rect
                  x={-64}
                  y={-20}
                  width={128}
                  height={40}
                  rx={9}
                  fill={isDark ? style.fillDark : style.fillLight}
                  stroke={isDark ? style.strokeDark : style.strokeLight}
                  strokeWidth={status === 'unprobed' ? 1.2 : 1.6}
                />

                <circle cx={-50} cy={-5} r={3.5} fill={style.dot} />

                <text
                  x={-41}
                  y={-2}
                  fill={isDark ? '#F1F5F9' : '#0F172A'}
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {node.shortLabel}
                </text>

                <text
                  x={-41}
                  y={11}
                  fill={isDark ? '#94A3B8' : '#64748B'}
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  P(m) {probPct}%{belief?.repaired ? ' · HEALED' : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div
        className={`border-t px-5 py-4 ${
          isDark ? 'border-navy-700/70 bg-navy-850/60' : 'border-slate-200 bg-slate-50/70'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}
              >
                {activeNode.label}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${
                  STATUS_STYLES[activeBelief?.status ?? 'unprobed'].badgeBg
                }`}
              >
                {activeBelief?.status === 'mastered' && <CheckCircle2 className="h-3 w-3" />}
                {activeBelief?.status === 'fragile' && <AlertTriangle className="h-3 w-3" />}
                {activeBelief?.status === 'fractured' && <XCircle className="h-3 w-3" />}
                {activeBelief?.status === 'unprobed' && <CircleDashed className="h-3 w-3" />}
                {getStatusLabel(activeBelief?.status ?? 'unprobed')}
              </span>
              {activeBelief?.repaired && (
                <span className="inline-flex items-center gap-1 rounded-md border border-ice-400/30 bg-ice-400/10 px-2 py-0.5 font-mono text-[11px] text-ice-400">
                  <Sparkles className="h-3 w-3" />
                  Transfer Repaired
                </span>
              )}
            </div>
            <p className={`mt-1 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {activeNode.summary}
            </p>
          </div>

          <div
            className={`rounded-lg border px-3 py-1.5 text-right font-mono ${
              isDark ? 'border-navy-700 bg-navy-900' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Bayesian P(m)</div>
            <div className={`text-sm font-semibold ${STATUS_STYLES[activeBelief?.status ?? 'unprobed'].badgeText}`}>
              {Math.round((activeBelief?.pMastery ?? 0.5) * 100)}%
            </div>
          </div>
        </div>

        <div
          className={`mt-3 rounded-lg border px-3.5 py-2.5 text-xs ${
            isDark
              ? 'border-navy-700/80 bg-navy-900/70 text-slate-300'
              : 'border-slate-200 bg-white text-slate-700'
          }`}
        >
          <span className="font-mono text-[11px] font-semibold text-ice-400">CORE INVARIANT: </span>
          {activeNode.keyInvariant}
        </div>

        {activeBelief?.misconceptionCode && (
          <div className="mt-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
            <span className="font-mono font-semibold text-rose-300">
              [{activeBelief.misconceptionCode}] {activeBelief.misconceptionName}:
            </span>{' '}
            {activeBelief.propagatedFrom
              ? 'Back-propagated root cause detected from a downstream fragile or failed probe.'
              : 'Active misconception flagged on this concept node.'}
          </div>
        )}
      </div>
    </div>
  );
};
