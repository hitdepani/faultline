import React from 'react';
import { AlertTriangle, CheckCircle2, CircleDashed, Sparkles, XCircle } from 'lucide-react';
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

const NODE_COLORS: Record<
  NodeStatus,
  { fillDark: string; strokeDark: string; fillLight: string; strokeLight: string; dot: string }
> = {
  unprobed: {
    fillDark: '#0F172A',
    strokeDark: '#334155',
    fillLight: '#FFFFFF',
    strokeLight: '#CBD5E1',
    dot: '#64748B',
  },
  mastered: {
    fillDark: '#06261E',
    strokeDark: '#10B981',
    fillLight: '#ECFDF5',
    strokeLight: '#059669',
    dot: '#10B981',
  },
  fragile: {
    fillDark: '#291D08',
    strokeDark: '#F59E0B',
    fillLight: '#FFFBEB',
    strokeLight: '#D97706',
    dot: '#F59E0B',
  },
  fractured: {
    fillDark: '#2C0D18',
    strokeDark: '#F43F5E',
    fillLight: '#FFF1F2',
    strokeLight: '#E11D48',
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
  const activeStatus = activeBelief?.status ?? 'unprobed';

  const W = 860;
  const H = 440;
  const nodePos = (node: ConceptNode) => ({
    cx: (node.x / 100) * (W - 220) + 110,
    cy: (node.y / 100) * (H - 96) + 48,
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
      className={`overflow-hidden rounded-2xl border ${
        isDark ? 'border-slate-800 bg-surface' : 'border-slate-200 bg-white'
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-4 border-b px-6 py-4 ${
          isDark ? 'border-slate-800' : 'border-slate-200'
        }`}
      >
        <div>
          <h2 className="text-base font-semibold tracking-tight">
            {domain.name} — Skill Dependency Map
          </h2>
          <p className={`mt-0.5 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Foundations sit at the top. Arrows show how deeper skills depend on them. Click any
            skill to inspect it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Mastered
          </span>
          <span className="flex items-center gap-1.5 text-amber-400">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Shaky (Fragile)
          </span>
          <span className="flex items-center gap-1.5 text-rose-400">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            Root Gap
          </span>
          <span className="flex items-center gap-1.5 text-slate-400">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
            Not Checked
          </span>
        </div>
      </div>

      <div className={isDark ? 'dag-dots-dark bg-canvas/80 p-4' : 'dag-dots-light bg-slate-50 p-4'}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-[360px] w-full select-none sm:h-[420px]">
          <defs>
            <marker
              id="arrow-clean"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill={isDark ? '#475569' : '#94A3B8'} />
            </marker>
            <marker
              id="arrow-red"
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

          {edges.map(({ from, to, isFaultPath }) => {
            const p1 = nodePos(from);
            const p2 = nodePos(to);
            const dy = p2.cy - p1.cy;
            const d = `M ${p1.cx} ${p1.cy + 26} C ${p1.cx} ${p1.cy + dy * 0.52}, ${p2.cx} ${
              p2.cy - dy * 0.52
            }, ${p2.cx} ${p2.cy - 28}`;
            return (
              <path
                key={`${from.id}-${to.id}`}
                d={d}
                fill="none"
                stroke={isFaultPath ? '#F43F5E' : isDark ? '#334155' : '#CBD5E1'}
                strokeWidth={isFaultPath ? 2.5 : 1.6}
                strokeDasharray={isFaultPath ? '6 4' : undefined}
                markerEnd={isFaultPath ? 'url(#arrow-red)' : 'url(#arrow-clean)'}
              />
            );
          })}

          {domain.nodes.map((node) => {
            const { cx, cy } = nodePos(node);
            const belief = beliefs[node.id];
            const status = belief?.status ?? 'unprobed';
            const style = NODE_COLORS[status];
            const isSelected = activeNode.id === node.id;
            const probPct = Math.round((belief?.pMastery ?? 0.5) * 100);

            return (
              <g
                key={node.id}
                transform={`translate(${cx}, ${cy})`}
                onClick={() => onSelectNode(node.id)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <rect
                    x={-88}
                    y={-30}
                    width={176}
                    height={60}
                    rx={14}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth={2}
                  />
                )}
                <rect
                  x={-84}
                  y={-26}
                  width={168}
                  height={52}
                  rx={11}
                  fill={isDark ? style.fillDark : style.fillLight}
                  stroke={isDark ? style.strokeDark : style.strokeLight}
                  strokeWidth={1.6}
                />
                <circle cx={-66} cy={-6} r={4.5} fill={style.dot} />
                <text
                  x={-54}
                  y={-2}
                  fill={isDark ? '#F8FAFC' : '#0F172A'}
                  fontSize="13"
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {node.shortLabel}
                </text>
                <text
                  x={-54}
                  y={15}
                  fill={isDark ? '#94A3B8' : '#64748B'}
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {probPct}% mastery{belief?.repaired ? ' · Fixed' : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div
        className={`border-t px-6 py-5 ${
          isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-slate-50'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-base font-semibold">{activeNode.label}</h3>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  activeStatus === 'mastered'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : activeStatus === 'fragile'
                    ? 'bg-amber-500/15 text-amber-400'
                    : activeStatus === 'fractured'
                    ? 'bg-rose-500/15 text-rose-400'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {activeStatus === 'mastered' && <CheckCircle2 className="h-3.5 w-3.5" />}
                {activeStatus === 'fragile' && <AlertTriangle className="h-3.5 w-3.5" />}
                {activeStatus === 'fractured' && <XCircle className="h-3.5 w-3.5" />}
                {activeStatus === 'unprobed' && <CircleDashed className="h-3.5 w-3.5" />}
                {getStatusLabel(activeStatus)}
              </span>
              {activeBelief?.repaired && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-medium text-sky-400">
                  <Sparkles className="h-3 w-3" />
                  Repaired via Transfer
                </span>
              )}
            </div>
            <p className={`mt-1.5 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {activeNode.summary}
            </p>
            <p className="mt-2 text-sm text-sky-400">
              <span className="font-semibold">Key Rule: </span>
              {activeNode.keyInvariant}
            </p>
          </div>

          <div
            className={`rounded-xl border px-4 py-2.5 text-right font-mono ${
              isDark ? 'border-slate-800 bg-canvas' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Mastery</div>
            <div className="text-xl font-bold text-sky-400">
              {Math.round((activeBelief?.pMastery ?? 0.5) * 100)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
