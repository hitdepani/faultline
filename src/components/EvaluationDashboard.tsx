import React from 'react';
import { BarChart3, Download, FlaskConical, ShieldCheck, Target } from 'lucide-react';
import { EvaluationMetrics, ProbeAttempt } from '../types/faultline';

interface EvaluationDashboardProps {
  metrics: EvaluationMetrics;
  attempts: ProbeAttempt[];
  onExportReport: () => void;
  isDark: boolean;
}

export const EvaluationDashboard: React.FC<EvaluationDashboardProps> = ({
  metrics,
  attempts,
  onExportReport,
  isDark,
}) => {
  const binSpecs = [
    { label: 'Low (0–40%)', min: 0, max: 40, x: 25 },
    { label: 'Mid (41–70%)', min: 41, max: 70, x: 55 },
    { label: 'High (71–100%)', min: 71, max: 100, x: 85 },
  ];

  const calibrationPoints = binSpecs
    .map((b) => {
      const items = attempts.filter((a) => a.confidence >= b.min && a.confidence <= b.max);
      if (!items.length) return null;
      const avgConf = items.reduce((s, a) => s + a.confidence, 0) / items.length;
      const avgTrue =
        (items.filter((a) => a.surfaceCorrect && a.reasoningSound).length / items.length) * 100;
      return { label: b.label, conf: avgConf, mastery: avgTrue, count: items.length };
    })
    .filter(Boolean) as { label: string; conf: number; mastery: number; count: number }[];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: 'Surface Exam Score',
            value: `${metrics.surfaceAccuracy}%`,
            sub: 'What traditional GPA sees',
            accent: 'text-slate-100',
          },
          {
            label: 'True Mastery Rate',
            value: `${metrics.trueMasteryRate}%`,
            sub: 'Verified sound reasoning',
            accent: 'text-emerald-400',
          },
          {
            label: 'Illusion of Competence Gap',
            value: `${metrics.illusionOfCompetenceGap}%`,
            sub: 'Hidden prerequisite risk',
            accent: metrics.illusionOfCompetenceGap > 0 ? 'text-amber-400' : 'text-ice-400',
          },
          {
            label: 'Calibration (Brier / ECE)',
            value: `${metrics.brierScore.toFixed(2)} / ${metrics.ece.toFixed(2)}`,
            sub: 'Lower = sharper metacognition',
            accent: 'text-ice-400',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-xl border p-4 ${
              isDark ? 'border-navy-700/80 bg-navy-900/90' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="text-xs font-medium text-slate-400">{kpi.label}</div>
            <div className={`mt-1.5 font-mono text-2xl font-bold ${kpi.accent}`}>{kpi.value}</div>
            <div className="mt-1 text-[11px] text-slate-500">{kpi.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div
          className={`rounded-xl border p-5 ${
            isDark ? 'border-navy-700/80 bg-navy-900/90' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-ice-400" />
              <h3 className="text-sm font-semibold">Metacognitive Calibration Curve</h3>
            </div>
            <span className="font-mono text-[11px] text-slate-400">Confidence vs. True Mastery</span>
          </div>

          <div
            className={`rounded-lg border p-3 ${
              isDark ? 'border-navy-700 bg-navy-950' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <svg viewBox="0 0 320 200" className="h-48 w-full">
              {[0, 25, 50, 75, 100].map((v) => {
                const y = 175 - (v / 100) * 150;
                return (
                  <g key={v}>
                    <line
                      x1={38}
                      y1={y}
                      x2={300}
                      y2={y}
                      stroke={isDark ? '#182644' : '#E2E8F0'}
                      strokeWidth="1"
                    />
                    <text
                      x={32}
                      y={y + 3}
                      textAnchor="end"
                      fill="#64748B"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {v}%
                    </text>
                  </g>
                );
              })}

              <line
                x1={38}
                y1={175}
                x2={300}
                y2={25}
                stroke="#38BDF8"
                strokeWidth="1.4"
                strokeDasharray="4 4"
                opacity={0.55}
              />
              <text
                x={208}
                y={46}
                fill="#38BDF8"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                Ideal Calibration
              </text>

              {calibrationPoints.map((pt) => {
                const cx = 38 + (pt.conf / 100) * 262;
                const cy = 175 - (pt.mastery / 100) * 150;
                const overconfident = pt.conf - pt.mastery > 20;
                return (
                  <g key={pt.label}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={6}
                      fill={overconfident ? '#F59E0B' : '#10B981'}
                      stroke="#060B16"
                      strokeWidth="2"
                    />
                    <text
                      x={cx}
                      y={cy - 10}
                      textAnchor="middle"
                      fill={isDark ? '#E2E8F0' : '#0F172A'}
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      n={pt.count}
                    </text>
                  </g>
                );
              })}

              <text
                x={169}
                y={195}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="9.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                Reported Confidence (%) →
              </text>
            </svg>
          </div>
          <p className="mt-2.5 text-xs text-slate-400">
            Points below the dashed diagonal reveal <strong className="text-amber-400">overconfidence</strong>{' '}
            (the Illusion of Competence zone); points on the diagonal signify calibrated mastery.
          </p>
        </div>

        <div
          className={`flex flex-col justify-between rounded-xl border p-5 ${
            isDark ? 'border-navy-700/80 bg-navy-900/90' : 'border-slate-200 bg-white'
          }`}
        >
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-ice-400" />
                <h3 className="text-sm font-semibold">Diagnostic Event Log</h3>
              </div>
              <button
                type="button"
                onClick={onExportReport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ice-400/35 bg-ice-400/10 px-3 py-1.5 text-xs font-semibold text-ice-400 transition hover:bg-ice-400/20"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON Telemetry
              </button>
            </div>

            {attempts.length === 0 ? (
              <div
                className={`rounded-lg border border-dashed p-6 text-center text-xs ${
                  isDark ? 'border-navy-700 text-slate-400' : 'border-slate-300 text-slate-500'
                }`}
              >
                Complete at least one Two-Tier Diagnostic Probe to populate live BKT telemetry,
                Illusion of Competence metrics, and calibration curves.
              </div>
            ) : (
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {attempts.map((a) => (
                  <div
                    key={a.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      isDark ? 'border-navy-700 bg-navy-950/70' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="font-mono text-[11px] font-semibold text-slate-200">
                        {a.domainId.toUpperCase()} · {a.targetNodeId}
                        {a.misconceptionCode ? ` · ${a.misconceptionCode}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Surface: {a.surfaceCorrect ? 'Right' : 'Wrong'} · Conf: {a.confidence}% ·
                        Outcome: {a.outcome.replace(/_/g, ' ')}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        a.transferPassed || a.reasoningSound
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : a.outcome === 'fragile_mastery'
                          ? 'bg-amber-500/15 text-amber-400'
                          : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {a.transferPassed ? 'HEALED' : `Brier ${a.brierScore.toFixed(2)}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-navy-700/70 pt-3 font-mono text-xs">
            <div className="text-slate-400">
              Fractures Found: <strong className="text-rose-400">{metrics.rootFracturesDetected}</strong>
            </div>
            <div className="text-right text-slate-400">
              Transfer Recovery:{' '}
              <strong className="text-emerald-400">{metrics.transferRecoveryRate}%</strong>
            </div>
          </div>
        </div>
      </div>

      <div
        className={`rounded-xl border p-5 ${
          isDark ? 'border-navy-700/80 bg-navy-900/90' : 'border-slate-200 bg-white'
        }`}
      >
        <div className="mb-4 flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-ice-400" />
          <h3 className="text-sm font-semibold">
            Empirical Evaluation Protocol &amp; Institutional Deployment Plan
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div
            className={`rounded-lg border p-3.5 ${
              isDark ? 'border-navy-700 bg-navy-950/70' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="font-mono text-[11px] font-semibold text-ice-400">
              01 · RANDOMIZED A/B PILOT
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              4-week crossover study across N=120 first-year STEM undergraduates comparing standard
              correctness-only homework feedback (Control) vs. FaultLine Two-Tier DAG +
              Counterexample Labs (Treatment) on delayed isomorphic transfer exams.
            </p>
          </div>
          <div
            className={`rounded-lg border p-3.5 ${
              isDark ? 'border-navy-700 bg-navy-950/70' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="font-mono text-[11px] font-semibold text-emerald-400">
              02 · PRIMARY SUCCESS METRICS
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              (a) +25% isomorphic transfer gain (Δ) on novel problems, (b) ≥35% reduction in
              Illusion of Competence Gap, (c) Brier Score improvement toward ≤0.15, and (d)
              prerequisite root-cause localization precision validated by faculty rubrics.
            </p>
          </div>
          <div
            className={`rounded-lg border p-3.5 ${
              isDark ? 'border-navy-700 bg-navy-950/70' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-amber-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              03 · PRIVACY &amp; GUARDRAILS
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Zero PII stored server-side; all BKT inference runs locally in-browser with optional
              BYOK LLM routing. Socratic hints carry zero grade penalties so learners never hide
              uncertainty to game a score.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
