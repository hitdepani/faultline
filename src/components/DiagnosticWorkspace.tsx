import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  HelpCircle,
  Loader2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { DiagnosticProbe, DomainBlueprint, ProbeAttempt } from '../types/faultline';
import {
  analyzeFreeformWithGemini,
  classifyDiagnosticOutcome,
  classifyFreeformReasoning,
  computeBrierScore,
} from '../engine/diagnosticEngine';
import { CounterexampleSimulators } from './CounterexampleSimulators';

interface DiagnosticWorkspaceProps {
  domain: DomainBlueprint;
  activeProbe: DiagnosticProbe;
  onBackToSubjects: () => void;
  onSelectProbe: (probeId: string) => void;
  onCompleteProbe: (attempt: ProbeAttempt) => void;
  onPassTransfer: (probeId: string, targetNodeId: string, rootCauseNodeId?: string) => void;
  onOpenSkillMap: (nodeId: string) => void;
  completedAttempts: ProbeAttempt[];
  geminiApiKey: string;
  isDark: boolean;
}

const CONFIDENCE_LEVELS = [
  { label: 'Guessing', value: 25 },
  { label: 'Unsure', value: 50 },
  { label: 'Confident', value: 80 },
  { label: '100% Certain', value: 95 },
];

export const DiagnosticWorkspace: React.FC<DiagnosticWorkspaceProps> = ({
  domain,
  activeProbe,
  onBackToSubjects,
  onSelectProbe,
  onCompleteProbe,
  onPassTransfer,
  onOpenSkillMap,
  completedAttempts,
  geminiApiKey,
  isDark,
}) => {
  const [selectedSurfaceId, setSelectedSurfaceId] = useState<string>('');
  const [reasoningMode, setReasoningMode] = useState<'select' | 'freeform'>('select');
  const [selectedReasoningId, setSelectedReasoningId] = useState<string>('');
  const [freeformText, setFreeformText] = useState<string>('');
  const [confidence, setConfidence] = useState<number>(80);
  const [revealedHintLevel, setRevealedHintLevel] = useState<number>(0);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  const [transferOptionId, setTransferOptionId] = useState<string>('');
  const [transferResult, setTransferResult] = useState<'idle' | 'passed' | 'failed'>('idle');

  const probeIdx = domain.probes.findIndex((p) => p.id === activeProbe.id);
  const nextProbe = domain.probes[probeIdx + 1];

  const latestAttempt = [...completedAttempts]
    .reverse()
    .find((a) => a.probeId === activeProbe.id);

  useEffect(() => {
    setSelectedSurfaceId('');
    setSelectedReasoningId('');
    setFreeformText('');
    setConfidence(80);
    setRevealedHintLevel(0);
    setTransferOptionId('');
    setTransferResult('idle');
    setReasoningMode('select');
  }, [activeProbe.id]);

  const canSubmit =
    Boolean(selectedSurfaceId) &&
    (reasoningMode === 'select' ? Boolean(selectedReasoningId) : freeformText.trim().length >= 8);

  const handleSubmit = async () => {
    if (!canSubmit || isAnalyzing) return;
    setIsAnalyzing(true);

    const surfaceOpt = activeProbe.surfaceOptions.find((o) => o.id === selectedSurfaceId)!;
    let matchedModel =
      reasoningMode === 'select'
        ? activeProbe.reasoningModels.find((m) => m.id === selectedReasoningId)!
        : classifyFreeformReasoning(activeProbe, freeformText);

    let analysisSource: 'deterministic_bkt' | 'live_llm' = 'deterministic_bkt';
    let aiFeedback: string | undefined;

    if (reasoningMode === 'freeform' && geminiApiKey.trim().length > 10) {
      const llmRes = await analyzeFreeformWithGemini(
        geminiApiKey,
        activeProbe,
        surfaceOpt.text,
        freeformText
      );
      if (llmRes) {
        const llmModel = activeProbe.reasoningModels.find((m) => m.id === llmRes.matchedModelId);
        if (llmModel) {
          matchedModel = llmModel;
          analysisSource = 'live_llm';
          aiFeedback = llmRes.feedback;
        }
      }
    }

    const surfaceCorrect = surfaceOpt.isCorrect;
    const reasoningSound = matchedModel.isSound;
    const outcome = classifyDiagnosticOutcome(surfaceCorrect, reasoningSound, confidence);
    const brierScore = computeBrierScore(confidence, surfaceCorrect && reasoningSound);

    const attempt: ProbeAttempt = {
      id: `${activeProbe.id}-${Date.now()}`,
      timestamp: new Date().toISOString(),
      domainId: activeProbe.domainId,
      probeId: activeProbe.id,
      targetNodeId: activeProbe.targetNodeId,
      surfaceCorrect,
      reasoningSound,
      confidence,
      selectedOptionId: surfaceOpt.id,
      selectedReasoningId: matchedModel.id,
      freeformReasoning: reasoningMode === 'freeform' ? freeformText.trim() : undefined,
      outcome,
      misconceptionCode: matchedModel.misconceptionCode,
      misconceptionName: matchedModel.misconceptionName,
      rootCauseNodeId: matchedModel.rootCauseNodeId,
      hintsUsed: revealedHintLevel,
      brierScore,
      analysisSource,
      aiFeedback,
    };

    setIsAnalyzing(false);
    onCompleteProbe(attempt);
  };

  const handleVerifyTransfer = () => {
    if (!transferOptionId || !latestAttempt) return;
    const chosen = activeProbe.transferCheck.options.find((o) => o.id === transferOptionId);
    if (chosen?.isCorrect) {
      setTransferResult('passed');
      onPassTransfer(activeProbe.id, activeProbe.targetNodeId, latestAttempt.rootCauseNodeId);
    } else {
      setTransferResult('failed');
    }
  };

  const rootCauseNode = latestAttempt?.rootCauseNodeId
    ? domain.nodes.find((n) => n.id === latestAttempt.rootCauseNodeId)
    : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBackToSubjects}
          className={`inline-flex items-center gap-1.5 text-sm font-medium transition ${
            isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ArrowLeft className="h-4 w-4" />
          All Subjects
        </button>

        <div className="flex items-center gap-2">
          {domain.probes.map((p, idx) => {
            const done = completedAttempts.find((a) => a.probeId === p.id);
            const active = p.id === activeProbe.id;
            return (
              <button
                key={p.id}
                onClick={() => onSelectProbe(p.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                    : isDark
                    ? 'border-slate-800 bg-surface text-slate-400 hover:border-slate-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <span>Q{idx + 1}</span>
                {done && (
                  <span
                    className={`h-2 w-2 rounded-full ${
                      done.reasoningSound || done.transferPassed
                        ? 'bg-emerald-400'
                        : done.outcome === 'fragile_mastery'
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={`rounded-2xl border p-6 sm:p-8 ${
          isDark ? 'border-slate-800 bg-surface' : 'border-slate-200 bg-white shadow-sm'
        }`}
      >
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
          <span>{domain.shortName}</span>
          <span>·</span>
          <span>{activeProbe.title}</span>
        </div>

        <p
          className={`rounded-xl border px-4 py-3 font-mono text-sm leading-relaxed ${
            isDark
              ? 'border-slate-800 bg-canvas text-slate-300'
              : 'border-slate-200 bg-slate-50 text-slate-700'
          }`}
        >
          {activeProbe.surfaceContext}
        </p>

        <h2 className="mt-5 text-xl font-bold tracking-tight sm:text-2xl">
          {activeProbe.surfaceQuestion}
        </h2>

        <div className="mt-6">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Step 1 · Pick your answer
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {activeProbe.surfaceOptions.map((opt) => {
              const selected = selectedSurfaceId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedSurfaceId(opt.id)}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left text-sm leading-relaxed transition ${
                    selected
                      ? 'border-sky-400 bg-sky-500/15 text-white'
                      : isDark
                      ? 'border-slate-800 bg-canvas/70 text-slate-300 hover:border-slate-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold uppercase ${
                      selected
                        ? 'bg-sky-400 text-slate-950'
                        : isDark
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {opt.id}
                  </span>
                  <span>{opt.text}</span>
                </button>
              );
            })}
          </div>
        </div>

        {selectedSurfaceId && (
          <div className="mt-8 border-t border-slate-800 pt-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Step 2 · Why is that true?
              </div>
              <button
                type="button"
                onClick={() =>
                  setReasoningMode((m) => (m === 'select' ? 'freeform' : 'select'))
                }
                className="text-xs font-medium text-sky-400 hover:underline"
              >
                {reasoningMode === 'select'
                  ? 'Prefer to type your own explanation?'
                  : 'Switch back to quick choices'}
              </button>
            </div>

            {reasoningMode === 'select' ? (
              <div className="space-y-2.5">
                {activeProbe.reasoningModels.map((model) => {
                  const selected = selectedReasoningId === model.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => setSelectedReasoningId(model.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm leading-relaxed transition ${
                        selected
                          ? 'border-sky-400 bg-sky-500/15 text-white'
                          : isDark
                          ? 'border-slate-800 bg-canvas/70 text-slate-300 hover:border-slate-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-3 w-3 shrink-0 rounded-full border ${
                          selected ? 'border-sky-400 bg-sky-400' : 'border-slate-600'
                        }`}
                      />
                      <span>{model.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <textarea
                rows={3}
                value={freeformText}
                onChange={(e) => setFreeformText(e.target.value)}
                placeholder="Explain in 1–2 sentences why your answer makes sense..."
                className={`w-full rounded-xl border p-4 text-sm leading-relaxed outline-none focus:border-sky-400 ${
                  isDark
                    ? 'border-slate-800 bg-canvas text-slate-100 placeholder:text-slate-500'
                    : 'border-slate-200 bg-white text-slate-800 placeholder:text-slate-400'
                }`}
              />
            )}

            <div className="mt-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Step 3 · How sure are you?
                </div>
                <div className="flex flex-wrap gap-2">
                  {CONFIDENCE_LEVELS.map((lvl) => (
                    <button
                      key={lvl.value}
                      type="button"
                      onClick={() => setConfidence(lvl.value)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        confidence === lvl.value
                          ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                          : isDark
                          ? 'border-slate-800 bg-canvas text-slate-400 hover:text-slate-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setRevealedHintLevel((l) => Math.min(3, l + 1))}
                  disabled={revealedHintLevel >= 3}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-sky-400 disabled:opacity-40"
                >
                  <HelpCircle className="h-4 w-4" />
                  Hint ({revealedHintLevel}/3)
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!canSubmit || isAnalyzing}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Checking...
                    </>
                  ) : (
                    <>
                      Check Understanding
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {revealedHintLevel > 0 && (
          <div className="mt-6 space-y-2 rounded-xl border border-sky-500/25 bg-sky-500/10 p-4">
            <div className="text-xs font-semibold text-sky-400">Guided Hints (No Score Penalty)</div>
            {activeProbe.socraticHints.slice(0, revealedHintLevel).map((h) => (
              <p key={h.level} className="text-sm leading-relaxed text-slate-200">
                <strong className="text-sky-300">{h.title}:</strong> {h.prompt}
              </p>
            ))}
          </div>
        )}
      </div>

      {latestAttempt && (
        <div className="space-y-6">
          <div
            className={`rounded-2xl border p-6 ${
              latestAttempt.outcome === 'true_mastery' || latestAttempt.transferPassed
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : latestAttempt.outcome === 'fragile_mastery'
                ? 'border-amber-500/40 bg-amber-500/10'
                : 'border-rose-500/40 bg-rose-500/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                {latestAttempt.outcome === 'true_mastery' || latestAttempt.transferPassed ? (
                  <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                ) : latestAttempt.outcome === 'fragile_mastery' ? (
                  <AlertTriangle className="h-6 w-6 text-amber-400" />
                ) : (
                  <XCircle className="h-6 w-6 text-rose-400" />
                )}
                <h3 className="text-lg font-bold">
                  {latestAttempt.transferPassed
                    ? 'Gap Fixed — Understanding Verified!'
                    : latestAttempt.outcome === 'true_mastery'
                    ? 'Solid Mastery — Right Answer & Sound Reasoning'
                    : latestAttempt.outcome === 'fragile_mastery'
                    ? 'Hidden Gap Found — Right Answer, Shaky Reasoning'
                    : 'Concept Gap Detected'}
                </h3>
              </div>

              <div className="flex items-center gap-3 font-mono text-xs">
                <span className="rounded-lg bg-slate-900/80 px-3 py-1.5 text-slate-200">
                  Exam Grade: <strong>{latestAttempt.surfaceCorrect ? '100%' : '0%'}</strong>
                </span>
                <span className="rounded-lg bg-slate-900/80 px-3 py-1.5 text-sky-400">
                  Real Mastery:{' '}
                  <strong>
                    {latestAttempt.reasoningSound || latestAttempt.transferPassed
                      ? 'Verified'
                      : 'Gap Found'}
                  </strong>
                </span>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-200">
              {latestAttempt.aiFeedback ||
                activeProbe.reasoningModels.find((m) => m.id === latestAttempt.selectedReasoningId)
                  ?.explanation}
            </p>

            {rootCauseNode && !latestAttempt.transferPassed && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-950/60 px-4 py-3 text-sm">
                <div>
                  <span className="text-slate-400">Root skill causing this gap: </span>
                  <strong className="text-white">{rootCauseNode.label}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSkillMap(rootCauseNode.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:underline"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  View on Skill Map →
                </button>
              </div>
            )}
          </div>

          <CounterexampleSimulators
            simulatorId={activeProbe.simulatorId}
            focusPrompt={activeProbe.simulatorFocus}
            isDark={isDark}
          />

          {!latestAttempt.reasoningSound && !latestAttempt.transferPassed && (
            <div
              className={`rounded-2xl border p-6 ${
                isDark ? 'border-slate-800 bg-surface' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <Sparkles className="h-4 w-4" />
                Quick Follow-Up · Prove It&apos;s Fixed
              </div>
              <p className="mt-2 text-base font-semibold leading-snug">
                {activeProbe.transferCheck.prompt}
              </p>

              <div className="mt-4 space-y-2.5">
                {activeProbe.transferCheck.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTransferOptionId(opt.id);
                      setTransferResult('idle');
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition ${
                      transferOptionId === opt.id
                        ? 'border-sky-400 bg-sky-500/15 text-white'
                        : isDark
                        ? 'border-slate-800 bg-canvas/70 text-slate-300 hover:border-slate-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        transferOptionId === opt.id ? 'bg-sky-400' : 'bg-slate-600'
                      }`}
                    />
                    <span>{opt.text}</span>
                  </button>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                {transferResult === 'failed' ? (
                  <span className="text-sm text-rose-400">
                    Not quite — play with the visual lab above and try again.
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">
                    Passing this heals the skill on your Skill Map.
                  </span>
                )}
                <button
                  type="button"
                  disabled={!transferOptionId}
                  onClick={handleVerifyTransfer}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-40"
                >
                  Verify &amp; Fix Skill
                </button>
              </div>
            </div>
          )}

          {(latestAttempt.reasoningSound || latestAttempt.transferPassed) && nextProbe && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onSelectProbe(nextProbe.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Next Question: {nextProbe.title}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
