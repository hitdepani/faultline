import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Compass,
  HelpCircle,
  Loader2,
  MessageSquareText,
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

interface DiagnosticWorkspaceProps {
  domain: DomainBlueprint;
  activeProbe: DiagnosticProbe;
  onSelectProbe: (probeId: string) => void;
  onCompleteProbe: (attempt: ProbeAttempt) => void;
  onPassTransfer: (probeId: string, targetNodeId: string, rootCauseNodeId?: string) => void;
  onInspectNode: (nodeId: string) => void;
  completedAttempts: ProbeAttempt[];
  geminiApiKey: string;
  isDark: boolean;
}

export const DiagnosticWorkspace: React.FC<DiagnosticWorkspaceProps> = ({
  domain,
  activeProbe,
  onSelectProbe,
  onCompleteProbe,
  onPassTransfer,
  onInspectNode,
  completedAttempts,
  geminiApiKey,
  isDark,
}) => {
  const [selectedSurfaceId, setSelectedSurfaceId] = useState<string>('');
  const [reasoningMode, setReasoningMode] = useState<'select' | 'freeform'>('select');
  const [selectedReasoningId, setSelectedReasoningId] = useState<string>('');
  const [freeformText, setFreeformText] = useState<string>('');
  const [confidence, setConfidence] = useState<number>(75);
  const [revealedHintLevel, setRevealedHintLevel] = useState<number>(0);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  const [transferOptionId, setTransferOptionId] = useState<string>('');
  const [transferResult, setTransferResult] = useState<'idle' | 'passed' | 'failed'>('idle');

  const latestAttempt = [...completedAttempts]
    .reverse()
    .find((a) => a.probeId === activeProbe.id);

  useEffect(() => {
    setSelectedSurfaceId('');
    setSelectedReasoningId('');
    setFreeformText('');
    setConfidence(75);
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
    if (matchedModel.rootCauseNodeId) {
      onInspectNode(matchedModel.rootCauseNodeId);
    }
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
            <Brain className="h-4 w-4" />
          </div>
          <div>
            <h2
              className={`text-sm font-semibold tracking-tight ${
                isDark ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              Two-Tier Diagnostic Probe
            </h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Separating surface exam accuracy from genuine conceptual mastery
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {domain.probes.map((p, idx) => {
            const done = completedAttempts.find((a) => a.probeId === p.id);
            const active = p.id === activeProbe.id;
            return (
              <button
                key={p.id}
                onClick={() => onSelectProbe(p.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-ice-400/50 bg-ice-400/15 text-ice-400'
                    : isDark
                    ? 'border-navy-700 bg-navy-850 text-slate-400 hover:text-slate-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="font-mono text-[10px]">0{idx + 1}</span>
                <span className="hidden sm:inline">{p.title.split(' ').slice(0, 2).join(' ')}</span>
                {done && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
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

      <div className="space-y-5 p-5">
        <div
          className={`rounded-lg border p-4 ${
            isDark ? 'border-navy-700 bg-navy-950/80' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ice-400">
              {activeProbe.title}
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${
                isDark
                  ? 'border-navy-700 bg-navy-900 text-slate-400'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              {activeProbe.difficulty}
            </span>
          </div>
          <p className={`font-mono text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            {activeProbe.surfaceContext}
          </p>
          <p
            className={`mt-2.5 text-sm font-semibold leading-snug ${
              isDark ? 'text-slate-100' : 'text-slate-900'
            }`}
          >
            {activeProbe.surfaceQuestion}
          </p>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Tier 1 · Surface Answer
            </label>
            <span className="font-mono text-[11px] text-slate-500">What an exam grades</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeProbe.surfaceOptions.map((opt) => {
              const selected = selectedSurfaceId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedSurfaceId(opt.id)}
                  className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-xs leading-relaxed transition ${
                    selected
                      ? 'border-ice-400 bg-ice-400/12 text-slate-100 shadow-accent-glow'
                      : isDark
                      ? 'border-navy-700 bg-navy-850/70 text-slate-300 hover:border-navy-600'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded font-mono text-[10px] font-bold uppercase ${
                      selected
                        ? 'bg-ice-400 text-navy-950'
                        : isDark
                        ? 'bg-navy-800 text-slate-400'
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

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Tier 2 · Mental Model &amp; Reasoning
            </label>
            <div className="flex rounded-lg border border-navy-700 bg-navy-950 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setReasoningMode('select')}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  reasoningMode === 'select'
                    ? 'bg-navy-800 text-ice-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Mental Models
              </button>
              <button
                type="button"
                onClick={() => setReasoningMode('freeform')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                  reasoningMode === 'freeform'
                    ? 'bg-navy-800 text-ice-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <MessageSquareText className="h-3 w-3" />
                Write My Own
              </button>
            </div>
          </div>

          {reasoningMode === 'select' ? (
            <div className="space-y-2">
              {activeProbe.reasoningModels.map((model) => {
                const selected = selectedReasoningId === model.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => setSelectedReasoningId(model.id)}
                    className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-xs leading-relaxed transition ${
                      selected
                        ? 'border-ice-400 bg-ice-400/12 text-slate-100'
                        : isDark
                        ? 'border-navy-700 bg-navy-850/70 text-slate-300 hover:border-navy-600'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full border ${
                        selected
                          ? 'border-ice-400 bg-ice-400'
                          : isDark
                          ? 'border-slate-600'
                          : 'border-slate-300'
                      }`}
                    />
                    <span>{model.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                rows={3}
                value={freeformText}
                onChange={(e) => setFreeformText(e.target.value)}
                placeholder="Explain in your own words WHY your answer holds. FaultLine maps your explanation to the misconception ontology..."
                className={`w-full rounded-lg border p-3 text-xs leading-relaxed outline-none transition focus:border-ice-400 ${
                  isDark
                    ? 'border-navy-700 bg-navy-950 text-slate-100 placeholder:text-slate-500'
                    : 'border-slate-200 bg-white text-slate-800 placeholder:text-slate-400'
                }`}
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  Engine:{' '}
                  <strong className="font-mono text-ice-400">
                    {geminiApiKey.trim().length > 10
                      ? 'Live Gemini 2.0 Flash + BKT'
                      : 'Deterministic NLP + BKT Classifier'}
                  </strong>
                </span>
                <span className="font-mono">{freeformText.trim().length} chars</span>
              </div>
            </div>
          )}
        </div>

        <div
          className={`flex flex-col gap-4 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between ${
            isDark ? 'border-navy-700 bg-navy-950/60' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex-1">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">
                Tier 3 · Metacognitive Confidence
              </span>
              <span className="font-mono font-semibold text-ice-400">{confidence}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={confidence}
              onChange={(e) => setConfidence(Number(e.target.value))}
              className="fl-slider w-full bg-navy-700"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRevealedHintLevel((l) => Math.min(3, l + 1))}
              disabled={revealedHintLevel >= 3}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition disabled:opacity-45 ${
                isDark
                  ? 'border-navy-700 bg-navy-900 text-slate-300 hover:border-navy-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5 text-ice-400" />
              Socratic Hint ({revealedHintLevel}/3)
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit || isAnalyzing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cobalt-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-cobalt-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Diagnosing...
                </>
              ) : (
                <>
                  Run Diagnostic
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

        {revealedHintLevel > 0 && (
          <div className="space-y-2 rounded-lg border border-ice-400/25 bg-ice-400/5 p-3.5">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-ice-400">
              <Compass className="h-3.5 w-3.5" />
              SOCRATIC SUPPORT LADDER (ZERO GRADE PENALTY)
            </div>
            {activeProbe.socraticHints.slice(0, revealedHintLevel).map((hint) => (
              <div
                key={hint.level}
                className={`rounded-md border px-3 py-2 text-xs ${
                  isDark
                    ? 'border-navy-700/80 bg-navy-900/90 text-slate-300'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <span className="font-mono text-[10px] font-semibold text-ice-400">
                  L{hint.level} · {hint.title.toUpperCase()}:{' '}
                </span>
                {hint.prompt}
              </div>
            ))}
          </div>
        )}

        {latestAttempt && (
          <div
            className={`space-y-4 rounded-xl border p-4 ${
              latestAttempt.outcome === 'true_mastery' || latestAttempt.transferPassed
                ? 'border-emerald-500/35 bg-emerald-500/8'
                : latestAttempt.outcome === 'fragile_mastery'
                ? 'border-amber-500/40 bg-amber-500/8'
                : 'border-rose-500/40 bg-rose-500/8'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {latestAttempt.outcome === 'true_mastery' || latestAttempt.transferPassed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : latestAttempt.outcome === 'fragile_mastery' ? (
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-400" />
                )}
                <span className="text-xs font-bold uppercase tracking-wider text-slate-100">
                  {latestAttempt.transferPassed
                    ? 'Mental Model Repaired · Transfer Verified'
                    : latestAttempt.outcome === 'true_mastery'
                    ? 'Verified True Mastery'
                    : latestAttempt.outcome === 'fragile_mastery'
                    ? 'Illusion of Competence Detected (Fragile Mastery)'
                    : latestAttempt.outcome === 'high_confidence_misconception'
                    ? 'High-Confidence Misconception (Hypercorrection Zone)'
                    : latestAttempt.outcome === 'lucky_guess'
                    ? 'Underconfident Mastery / Lucky Guess'
                    : 'Calibrated Conceptual Gap'}
                </span>
              </div>

              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="rounded border border-navy-700 bg-navy-950/80 px-2 py-0.5 text-slate-300">
                  Exam Score: {latestAttempt.surfaceCorrect ? '100%' : '0%'}
                </span>
                <span className="rounded border border-navy-700 bg-navy-950/80 px-2 py-0.5 text-ice-400">
                  Brier: {latestAttempt.brierScore.toFixed(2)}
                </span>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-200">
              {latestAttempt.aiFeedback ||
                activeProbe.reasoningModels.find((m) => m.id === latestAttempt.selectedReasoningId)
                  ?.explanation}
            </p>

            {rootCauseNode && !latestAttempt.transferPassed && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-700/80 bg-navy-950/75 px-3.5 py-2.5 text-xs">
                <div>
                  <span className="font-mono text-[10px] font-semibold text-rose-400">
                    BACK-PROPAGATED ROOT CAUSE:{' '}
                  </span>
                  <span className="font-semibold text-slate-100">{rootCauseNode.label}</span>
                  {latestAttempt.misconceptionCode && (
                    <span className="ml-2 font-mono text-[11px] text-slate-400">
                      ({latestAttempt.misconceptionCode})
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onInspectNode(rootCauseNode.id)}
                  className="font-mono text-[11px] font-semibold text-ice-400 hover:underline"
                >
                  Highlight in DAG →
                </button>
              </div>
            )}

            {!latestAttempt.reasoningSound && !latestAttempt.transferPassed && (
              <div className="space-y-3 rounded-lg border border-ice-400/30 bg-navy-950/90 p-4">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-ice-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  REPAIR PROTOCOL · ISOMORPHIC TRANSFER CHECK
                </div>
                <p className="text-xs leading-relaxed text-slate-200">
                  Test your repaired mental model in the Counterexample Lab below, then pass this
                  novel transfer problem to heal the fractured node in your Knowledge Graph:
                </p>
                <p className="text-xs font-semibold text-slate-100">
                  {activeProbe.transferCheck.prompt}
                </p>

                <div className="space-y-1.5">
                  {activeProbe.transferCheck.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setTransferOptionId(opt.id);
                        setTransferResult('idle');
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition ${
                        transferOptionId === opt.id
                          ? 'border-ice-400 bg-ice-400/15 text-slate-100'
                          : 'border-navy-700 bg-navy-900 text-slate-300 hover:border-navy-600'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          transferOptionId === opt.id ? 'bg-ice-400' : 'bg-slate-600'
                        }`}
                      />
                      <span>{opt.text}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  {transferResult === 'failed' ? (
                    <span className="text-xs text-rose-400">
                      Not quite — inspect the Counterexample Lab below and try again.
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      Passing updates Bayesian P(mastery) → 91% and heals downstream nodes.
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={!transferOptionId}
                    onClick={handleVerifyTransfer}
                    className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-40"
                  >
                    Verify Transfer &amp; Heal Node
                  </button>
                </div>
              </div>
            )}

            {latestAttempt.transferPassed && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                <strong className="text-emerald-300">Transfer Verified:</strong>{' '}
                {activeProbe.transferCheck.explanation}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
