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
}

const NODE_STYLES: Record<
  NodeStatus,
  { fill: string; stroke: string; text: string; badgeBg: string; dot: string }
> = {
  unprobed: {
    fill: '#FFFFFF',
    stroke: '#D6D3D1',
    text: '#292524',
    badgeBg: '#F5F5F4',
    dot: '#A8A29E',
  },
  mastered: {
    fill: '#ECFDF5',
    stroke: '#059669',
    text: '#065F46',
    badgeBg: '#D1FAE5',
    dot: '#059669',
  },
  fragile: {
    fill: '#FFFBEB',
    stroke: '#D97706',
    text: '#92400E',
    badgeBg: '#FEF3C7',
    dot: '#D97706',
  },
  fractured: {
    fill: '#FFF1F2',
    stroke: '#E11D48',
    text: '#9F1239',
    badgeBg: '#FFE4E6',
    dot: '#E11D48',
  },
};

export const PrerequisiteDAG: React.FC<PrerequisiteDAGProps> = ({
  domain,
  beliefs,
  selectedNodeId,
  activeTargetNodeId,
  onSelectNode,
}) => {
  const activeNode: ConceptNode =
    domain.nodes.find((n) => n.id === selectedNodeId) ||
    domain.nodes.find((n) => n.id === activeTargetNodeId) ||
    domain.nodes[0];

  const activeBelief = beliefs[activeNode.id] || {
    nodeId: activeNode.id,
    pMastery: 0.5,
    status: 'unprobed' as NodeStatus,
  };

  const renderStatusIcon = (status: NodeStatus) => {
    switch (status) {
      case 'mastered':
        return <CheckCircle2 className="w-4 h-4 text-emerald-700" />;
      case 'fragile':
        return <AlertTriangle className="w-4 h-4 text-amber-700" />;
      case 'fractured':
        return <XCircle className="w-4 h-4 text-rose-700" />;
      default:
        return <CircleDashed className="w-4 h-4 text-stone-400" />;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#18181B]">
              {domain.name} — Prerequisite Skill Map
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Click any concept node to inspect Bayesian mastery probability and root-cause links.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-stone-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              Mastered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Fragile
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
              Root Fracture
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-stone-300" />
              Unprobed
            </span>
          </div>
        </div>

        <div className="relative w-full overflow-x-auto rounded-xl bg-[#FAFAF9] border border-stone-200/80 p-3">
          <svg
            viewBox="0 0 760 400"
            className="w-full h-auto min-w-[540px]"
            role="img"
            aria-label={`${domain.name} prerequisite graph`}
          >
            <defs>
              <marker
                id="arrow-default"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#A8A29E" />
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
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#E11D48" />
              </marker>
              <marker
                id="arrow-mastered"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
              </marker>
            </defs>

            {[
              { y: 68, label: 'L0 · Foundation' },
              { y: 158, label: 'L1 · Core Mechanism' },
              { y: 248, label: 'L2 · Application' },
              { y: 338, label: 'L3 · Transfer' },
            ].map((tier) => (
              <g key={tier.label}>
                <line
                  x1="12"
                  y1={tier.y}
                  x2="748"
                  y2={tier.y}
                  stroke="#E7E5E4"
                  strokeDasharray="3 4"
                  strokeWidth="1"
                />
                <text
                  x="16"
                  y={tier.y - 8}
                  fill="#A8A29E"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tier.label}
                </text>
              </g>
            ))}

            {domain.nodes.map((node) =>
              node.prerequisites.map((prereqId) => {
                const parent = domain.nodes.find((n) => n.id === prereqId);
                if (!parent) return null;

                const x1 = (parent.x / 100) * 660 + 50;
                const y1 = (parent.y / 100) * 320 + 44;
                const x2 = (node.x / 100) * 660 + 50;
                const y2 = (node.y / 100) * 320 + 44;

                const parentState = beliefs[parent.id];
                const childState = beliefs[node.id];
                const isFaultEdge =
                  parentState?.status === 'fractured' ||
                  (childState?.status === 'fragile' && childState?.propagatedFrom === parent.id);
                const isMasteredEdge =
                  parentState?.status === 'mastered' && childState?.status === 'mastered';

                const strokeColor = isFaultEdge
                  ? '#E11D48'
                  : isMasteredEdge
                  ? '#059669'
                  : '#D6D3D1';

                const marker = isFaultEdge
                  ? 'url(#arrow-fault)'
                  : isMasteredEdge
                  ? 'url(#arrow-mastered)'
                  : 'url(#arrow-default)';

                const dx = x2 - x1;
                const dy = y2 - y1;
                const dist = Math.hypot(dx, dy) || 1;
                const startX = x1 + (dx / dist) * 26;
                const startY = y1 + (dy / dist) * 22;
                const endX = x2 - (dx / dist) * 32;
                const endY = y2 - (dy / dist) * 26;

                return (
                  <line
                    key={`${prereqId}-${node.id}`}
                    x1={startX}
                    y1={startY}
                    x2={endX}
                    y2={endY}
                    stroke={strokeColor}
                    strokeWidth={isFaultEdge ? 2.25 : 1.5}
                    strokeDasharray={isFaultEdge ? '5 3' : undefined}
                    markerEnd={marker}
                  />
                );
              })
            )}

            {domain.nodes.map((node) => {
              const belief = beliefs[node.id] || {
                nodeId: node.id,
                pMastery: 0.5,
                status: 'unprobed' as NodeStatus,
              };
              const style = NODE_STYLES[belief.status];
              const cx = (node.x / 100) * 660 + 50;
              const cy = (node.y / 100) * 320 + 44;
              const isSelected = activeNode.id === node.id;

              return (
                <g
                  key={node.id}
                  transform={`translate(${cx}, ${cy})`}
                  onClick={() => onSelectNode(node.id)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <rect
                      x="-80"
                      y="-29"
                      width="160"
                      height="58"
                      rx="14"
                      fill="none"
                      stroke="#0F766E"
                      strokeWidth="2.5"
                    />
                  )}
                  <rect
                    x="-75"
                    y="-24"
                    width="150"
                    height="48"
                    rx="11"
                    fill={style.fill}
                    stroke={style.stroke}
                    strokeWidth={isSelected ? 2 : 1.5}
                  />
                  <circle cx="-58" cy="-5" r="4" fill={style.dot} />
                  <text
                    x="-48"
                    y="-1"
                    fill={style.text}
                    fontSize="11.5"
                    fontWeight="600"
                    fontFamily="Inter, sans-serif"
                  >
                    {node.shortLabel.length > 16
                      ? `${node.shortLabel.slice(0, 15)}…`
                      : node.shortLabel}
                  </text>
                  <text
                    x="-58"
                    y="14"
                    fill="#78716C"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    P(mastery) = {Math.round(belief.pMastery * 100)}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-stone-400">
              Level {activeNode.level} Concept
            </span>
            <h4 className="text-lg font-semibold text-[#18181B] mt-0.5">{activeNode.label}</h4>
          </div>
          <div className="shrink-0">{renderStatusIcon(activeBelief.status)}</div>
        </div>

        <div className="flex items-center justify-between bg-stone-50 border border-stone-200/80 rounded-xl px-3.5 py-2.5">
          <span className="text-xs font-medium text-stone-600">
            {getStatusLabel(activeBelief.status)}
          </span>
          <span className="font-mono text-sm font-semibold text-[#18181B]">
            {Math.round(activeBelief.pMastery * 100)}%
          </span>
        </div>

        <p className="text-sm text-stone-600 leading-relaxed">{activeNode.summary}</p>

        <div className="bg-teal-50/70 border border-teal-200/80 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-800 mb-1">
            Core Conceptual Invariant
          </p>
          <p className="text-xs text-teal-950 leading-relaxed">{activeNode.keyInvariant}</p>
        </div>

        {activeBelief.misconceptionName && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4">
            <p className="text-[11px] font-mono font-semibold text-rose-800 uppercase">
              Active Fault · {activeBelief.misconceptionCode}
            </p>
            <p className="text-xs font-medium text-rose-950 mt-1">
              {activeBelief.misconceptionName}
            </p>
          </div>
        )}

        {activeBelief.repaired && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2 text-xs font-medium text-emerald-800">
            <Sparkles className="w-4 h-4 shrink-0" />
            Repaired via counterexample simulation &amp; transfer check.
          </div>
        )}

        {activeNode.prerequisites.length > 0 && (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 mb-2">
              Depends On
            </p>
            <div className="flex flex-wrap gap-1.5">
              {activeNode.prerequisites.map((pid) => {
                const pNode = domain.nodes.find((n) => n.id === pid);
                if (!pNode) return null;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => onSelectNode(pid)}
                    className="text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 px-2.5 py-1 rounded-md transition-colors"
                  >
                    {pNode.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
