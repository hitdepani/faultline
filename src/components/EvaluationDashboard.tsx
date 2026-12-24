import React from 'react';
import { Download, FlaskConical, ShieldCheck, Target } from 'lucide-react';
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
    { label: 'Low', min: 0, max: 40 },
    { label: 'Mid', min: 41, max: 70 },
    { label: 'High', min: 71, max: 100 },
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
    <div className="mx-auto max-w-5xl space-y-6">
      <div
        className={`rounded-2xl border p-6 ${
          isDark ? 'border-slate-800 bg-surface' : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight">
              Exam Score vs. Real Understanding
            </h2>
            <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Traditional tests only grade the top bar. FaultLine exposes the gap underneath.
            </p>
          </div>
          <button
            type="button"
            onClick={onExportReport}
            className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-400 transition hover:bg-sky-500/25"
          >
            <Download className="h-4 w-4" />
            Export JSON Report
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <div className="mb-1.5 flex justify-between text-sm font-medium">
              <span>Traditional Exam Score (Right Answers)</span>
              <span className="font-mono font-bold">{metrics.surfaceAccuracy}%</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-500"
                style={{ width: `${metrics.surfaceAccuracy}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-sm font-medium">
              <span>Verified Understanding (Sound Reasoning)</span>
              <span className="font-mono font-bold text-emerald-400">
                {metrics.trueMasteryRate}%
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                style={{ width: `${metrics.trueMasteryRate}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-800 pt-5 sm:grid-cols-4">
          <div>
            <div className="text-xs text-slate-400">Illusion Gap</div>
            <div className="mt-1 font-mono text-2xl font-bold text-amber-400">
              {metrics.illusionOfCompetenceGap}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Brier Score</div>
            <div className="mt-1 font-mono text-2xl font-bold text-sky-400">
              {metrics.brierScore.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Gaps Found</div>
            <div className="mt-1 font-mono text-2xl font-bold text-rose-400">
              {metrics.rootFracturesDetected}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Transfer Recovery</div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">
              {metrics.transferRecoveryRate}%
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div
          className={`rounded-2xl border p-6 ${
            isDark ? 'border-slate-800 bg-surface' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="mb-3 flex items-center gap-2">
            <Target className="h-4 w-4 text-sky-400" />
            <h3 className="text-base font-semibold">Confidence Calibration</h3>
          </div>
          <div
            className={`rounded-xl border p-3 ${
              isDark ? 'border-slate-800 bg-canvas' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <svg viewBox="0 0 320 190" className="h-44 w-full">
              {[0, 50, 100].map((v) => {
                const y = 165 - (v / 100) * 140;
                return (
                  <g key={v}>
                    <line x1={38} y1={y} x2={300} y2={y} stroke={isDark ? '#1E293B' : '#E2E8F0'} />
                    <text x={30} y={y + 4} textAnchor="end" fill="#64748B" fontSize="10" fontFamily="JetBrains Mono">
                      {v}%
                    </text>
                  </g>
                );
              })}
              <line x1={38} y1={165} x2={300} y2={25} stroke="#38BDF8" strokeDasharray="4 4" opacity={0.6} />
              {calibrationPoints.map((pt) => {
                const cx = 38 + (pt.conf / 100) * 262;
                const cy = 165 - (pt.mastery / 100) * 140;
                return (
                  <circle
                    key={pt.label}
                    cx={cx}
                    cy={cy}
                    r={6.5}
                    fill={pt.conf - pt.mastery > 20 ? '#F59E0B' : '#10B981'}
                    stroke="#070C18"
                    strokeWidth="2"
                  />
                );
              })}
            </svg>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            Dots below the dashed line mean overconfidence (thinking you know it when there&apos;s a hidden gap).
          </p>
        </div>

        <div
          className={`rounded-2xl border p-6 ${
            isDark ? 'border-slate-800 bg-surface' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="mb-3 flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-sky-400" />
            <h3 className="text-base font-semibold">Evaluation &amp; Pilot Plan</h3>
          </div>
          <div className="space-y-3 text-sm text-slate-300">
            <p>
              <strong className="text-white">A/B Pilot (N=120):</strong> 4-week crossover study
              comparing standard correctness-only quizzes vs. FaultLine Two-Tier Probes + Visual
              Labs on delayed transfer exams.
            </p>
            <p>
              <strong className="text-white">Target Outcomes:</strong> +25% transfer exam gain,
              ≥35% drop in Illusion of Competence Gap, and Brier Score convergence toward ≤0.15.
            </p>
            <p className="flex items-start gap-2 text-xs text-slate-400">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              Zero PII stored server-side; Bayesian inference runs 100% locally in-browser with
              optional BYOK Gemini support.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
