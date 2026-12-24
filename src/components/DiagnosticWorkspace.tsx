import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  GitBranch,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  DiagnosticOutcome,
  DiagnosticProbe,
  DomainBlueprint,
  ProbeAttempt,
  ReasoningModel,
} from '../types/faultline';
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
  onSelectProbe: (probeId: string) => void;
  onAttemptRecorded: (attempt: ProbeAttempt) => void;
  onTransferPassed: (attemptId: string, targetNodeId: string, rootCauseNodeId?: string) => void;
  onViewSkillMap: (focusNodeId?: string) => void;
  geminiApiKey: string;
}

const OUTCOME_META: Record<
  DiagnosticOutcome,
  {
    title: string;
    subtitle: string;
    cardClass: string;
    badgeClass: string;
  }
> = {
  true_mastery: {
    title: 'Verified Mastery',
    subtitle: 'Correct answer backed by sound, transferable reasoning.',
    cardClass: 'bg-emerald-50 border-emerald-200',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
  fragile_mastery: {
    title: 'Fragile Mastery — Illusion of Competence',
    subtitle:
      'You chose the right answer, but your reasoning hides a broken prerequisite. A normal exam would give you 100% and move on.',
    cardClass: 'bg-amber-50 border-amber-200',
    badgeClass: 'bg-amber-100 text-amber-900',
  },
  lucky_guess: {
    title: 'Low-Confidence Match',
    subtitle: 'Your answer and reasoning align, though your low confidence signals shaky recall.',
    cardClass: 'bg-teal-50 border-teal-200',
    badgeClass: 'bg-teal-100 text-teal-900',
  },
  high_confidence_misconception: {
    title: 'High-Confidence Misconception (Hypercorrection Zone)',
    subtitle:
      'Strong certainty paired with a conceptual fracture. Interactive counterexamples work best right here.',
    cardClass: 'bg-rose-50 border-rose-200',
    badgeClass: 'bg-rose-100 text-rose-900',
  },
  calibrated_gap: {
    title: 'Calibrated Knowledge Gap',
    subtitle: 'You accurately recognized uncertainty — a healthy starting point for repair.',
    cardClass: 'bg-stone-100 border-stone-300',
    badgeClass: 'bg-stone-200 text-stone-800',
  },
};

export const DiagnosticWorkspace: React.FC<DiagnosticWorkspaceProps> = ({
  domain,
  activeProbe,
  onSelectProbe,
  onAttemptRecorded,
  onTransferPassed,
  onViewSkillMap,
  geminiApiKey,
}) => {
  const [selectedOptionId, setSelectedOptionId] = useState<string>('');
  const [reasoningMode, setReasoningMode] = useState<'structured' | 'freeform'>('structured');
  const [selectedReasoningId, setSelectedReasoningId] = useState<string>('');
  const [freeformText, setFreeformText] = useState<string>('');
  const [confidence, setConfidence] = useState<number>(80);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);

  const [currentAttempt, setCurrentAttempt] = useState<ProbeAttempt | null>(null);
  const [matchedModel, setMatchedModel] = useState<ReasoningModel | null>(null);
  const [compareView, setCompareView] = useState<'faultline' | 'traditional'>('faultline');

  const [revealedHintLevel, setRevealedHintLevel] = useState<number>(0);
  const [showSimulator, setShowSimulator] = useState<boolean>(false);
  const [transferOptionId, setTransferOptionId] = useState<string>('');
  const [transferResult, setTransferResult] = useState<'idle' | 'passed' | 'failed'>('idle');

  useEffect(() => {
    setSelectedOptionId('');
    setSelectedReasoningId('');
    setFreeformText('');
    setConfidence(80);
    setCurrentAttempt(null);
    setMatchedModel(null);
    setCompareView('faultline');
    setRevealedHintLevel(0);
    setShowSimulator(false);
    setTransferOptionId('');
    setTransferResult('idle');
  }, [activeProbe.id]);

  const executeDiagnosis = async (
    optId: string,
    mode: 'structured' | 'freeform',
    reasonId: string,
    freeform: string,
    conf: number
  ) => {
    const surfaceOpt = activeProbe.surfaceOptions.find((o) => o.id === optId);
    if (!surfaceOpt) return;

    setIsEvaluating(true);

    let model: ReasoningModel | undefined;
    let analysisSource: 'deterministic_bkt' | 'live_llm' = 'deterministic_bkt';
    let aiFeedback: string | undefined;

    if (mode === 'structured') {
      model = activeProbe.reasoningModels.find((m) => m.id === reasonId);
    } else {
      if (geminiApiKey.trim()) {
        const aiResult = await analyzeFreeformWithGemini(
          geminiApiKey,
          activeProbe,
          surfaceOpt.text,
          freeform
        );
        if (aiResult) {
          model = activeProbe.reasoningModels.find((m) => m.id === aiResult.matchedModelId);
          aiFeedback = aiResult.feedback;
          analysisSource = 'live_llm';
        }
      }
      if (!model) {
        model = classifyFreeformReasoning(activeProbe, freeform);
      }
    }

    if (!model) {
      setIsEvaluating(false);
      return;
    }

    const outcome = classifyDiagnosticOutcome(surfaceOpt.isCorrect, model.isSound, conf);
    const brier = computeBrierScore(conf, surfaceOpt.isCorrect && model.isSound);

    const attempt: ProbeAttempt = {
      id: `att-${Date.now()}`,
      timestamp: new Date().toISOString(),
      domainId: domain.id,
      probeId: activeProbe.id,
      targetNodeId: activeProbe.targetNodeId,
      surfaceCorrect: surfaceOpt.isCorrect,
      reasoningSound: model.isSound,
      confidence: conf,
      selectedOptionId: surfaceOpt.id,
      selectedReasoningId: model.id,
      freeformReasoning: mode === 'freeform' ? freeform : undefined,
      outcome,
      misconceptionCode: model.misconceptionCode,
      misconceptionName: model.misconceptionName,
      rootCauseNodeId: model.rootCauseNodeId,
      hintsUsed: 0,
      brierScore: brier,
      analysisSource,
      aiFeedback,
    };

    setMatchedModel(model);
    setCurrentAttempt(attempt);
    setCompareView('faultline');
    setShowSimulator(!model.isSound);
    onAttemptRecorded(attempt);
    setIsEvaluating(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOptionId) return;
    if (reasoningMode === 'structured' && !selectedReasoningId) return;
    if (reasoningMode === 'freeform' && !freeformText.trim()) return;
    executeDiagnosis(
      selectedOptionId,
      reasoningMode,
      selectedReasoningId,
      freeformText,
      confidence
    );
  };

  const handleSimulateFragileStudent = () => {
    const correctOpt = activeProbe.surfaceOptions.find((o) => o.isCorrect);
    const flawedModel = activeProbe.reasoningModels.find((m) => !m.isSound);
    if (!correctOpt || !flawedModel) return;

    setReasoningMode('structured');
    setSelectedOptionId(correctOpt.id);
    setSelectedReasoningId(flawedModel.id);
    setConfidence(92);
    executeDiagnosis(correctOpt.id, 'structured', flawedModel.id, '', 92);
  };

  const handleCheckTransfer = () => {
    if (!transferOptionId || !currentAttempt) return;
    const chosen = activeProbe.transferCheck.options.find((o) => o.id === transferOptionId);
    if (!chosen) return;

    if (chosen.isCorrect) {
      setTransferResult('passed');
      onTransferPassed(
        currentAttempt.id,
        activeProbe.targetNodeId,
        currentAttempt.rootCauseNodeId
      );
    } else {
      setTransferResult('failed');
    }
  };

  const rootCauseNode = currentAttempt?.rootCauseNodeId
    ? domain.nodes.find((n) => n.id === currentAttempt.rootCauseNodeId)
    : undefined;

  const canSubmit =
    Boolean(selectedOptionId) &&
    (reasoningMode === 'structured'
      ? Boolean(selectedReasoningId)
      : freeformText.trim().length > 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {domain.probes.map((probe, idx) => {
            const isActive = probe.id === activeProbe.id;
            return (
              <button
                key={probe.id}
                type="button"
                onClick={() => onSelectProbe(probe.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all ${
                  isActive
                    ? 'bg-[#18181B] text-white border-[#18181B] shadow-sm'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400 hover:text-[#18181B]'
                }`}
              >
                <span className="font-mono opacity-70 mr-1.5">0{idx + 1}</span>
                {probe.title}
              </button>
            );
          })}
        </div>

        {!currentAttempt && (
          <button
            type="button"
            onClick={handleSimulateFragileStudent}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-3.5 py-2 rounded-xl transition-colors shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            Demo: Simulate Fragile Student
          </button>
        )}
      </div>

      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full">
              {domain.shortName}
            </span>
            <span className="text-[11px] font-medium text-stone-500 bg-stone-100 px-2.5 py-0.5 rounded-full">
              {activeProbe.difficulty}
            </span>
          </div>
          <span className="text-xs text-stone-400 font-mono">Two-Tier Diagnostic Probe</span>
        </div>

        <div className="mt-5 space-y-2">
          <p className="text-sm text-stone-600 leading-relaxed">{activeProbe.surfaceContext}</p>
          <h3 className="text-xl sm:text-2xl font-semibold text-[#18181B] tracking-tight leading-snug">
            {activeProbe.surfaceQuestion}
          </h3>
        </div>

        {!currentAttempt ? (
          <form onSubmit={handleSubmit} className="mt-7 space-y-7">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Step 1 · Choose your final answer
                </label>
                <span className="text-[11px] text-stone-400">What traditional exams grade</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeProbe.surfaceOptions.map((opt) => {
                  const selected = selectedOptionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`text-left p-4 rounded-xl border text-sm transition-all ${
                        selected
                          ? 'bg-teal-50/70 border-teal-600 text-[#18181B] ring-1 ring-teal-600'
                          : 'bg-[#FAFAF9] border-stone-200 text-stone-700 hover:bg-white hover:border-stone-400'
                      }`}
                    >
                      <span className="font-mono text-xs font-semibold text-stone-400 mr-2">
                        {opt.id.toUpperCase()}.
                      </span>
                      {opt.text}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-stone-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-teal-800">
                  Step 2 · Explain WHY (FaultLine Reasoning Tier)
                </label>
                <div className="inline-flex rounded-lg border border-stone-200 bg-stone-100 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setReasoningMode('structured')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      reasoningMode === 'structured'
                        ? 'bg-white text-[#18181B] shadow-sm'
                        : 'text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    Pick closest reasoning
                  </button>
                  <button
                    type="button"
                    onClick={() => setReasoningMode('freeform')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      reasoningMode === 'freeform'
                        ? 'bg-white text-[#18181B] shadow-sm'
                        : 'text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    Write my own
                  </button>
                </div>
              </div>

              <p className="text-sm text-stone-600">{activeProbe.reasoningPrompt}</p>

              {reasoningMode === 'structured' ? (
                <div className="space-y-2.5">
                  {activeProbe.reasoningModels.map((model) => {
                    const selected = selectedReasoningId === model.id;
                    return (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => setSelectedReasoningId(model.id)}
                        className={`w-full text-left p-4 rounded-xl border text-sm leading-relaxed transition-all ${
                          selected
                            ? 'bg-teal-50/70 border-teal-600 text-[#18181B] ring-1 ring-teal-600'
                            : 'bg-[#FAFAF9] border-stone-200 text-stone-700 hover:bg-white hover:border-stone-400'
                        }`}
                      >
                        {model.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  rows={3}
                  value={freeformText}
                  onChange={(e) => setFreeformText(e.target.value)}
                  placeholder="Write your explanation in plain words (e.g., why the rule works or fails here)..."
                  className="w-full rounded-xl border border-stone-200 bg-[#FAFAF9] px-4 py-3 text-sm text-[#18181B] focus:bg-white focus:outline-none focus:border-teal-600"
                />
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pt-4 border-t border-stone-100">
              <div className="flex-1 max-w-md">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold uppercase tracking-wider text-stone-500">
                    Step 3 · How confident are you?
                  </span>
                  <span className="font-mono font-semibold text-[#18181B]">{confidence}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={confidence}
                  onChange={(e) => setConfidence(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <button
                type="submit"
                disabled={!canSubmit || isEvaluating}
                className="inline-flex items-center justify-center gap-2 bg-[#18181B] hover:bg-stone-800 disabled:opacity-40 text-white text-sm font-medium px-6 py-3 rounded-xl transition-colors shrink-0"
              >
                {isEvaluating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Diagnosing...
                  </>
                ) : (
                  <>
                    Run FaultLine Diagnosis
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-100/90 border border-stone-200 rounded-xl p-2">
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCompareView('faultline')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    compareView === 'faultline'
                      ? 'bg-[#18181B] text-white shadow-sm'
                      : 'text-stone-600 hover:text-[#18181B]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  What FaultLine Reveals
                </button>
                <button
                  type="button"
                  onClick={() => setCompareView('traditional')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    compareView === 'traditional'
                      ? 'bg-white text-[#18181B] border border-stone-200 shadow-sm'
                      : 'text-stone-600 hover:text-[#18181B]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  What a Normal Quiz Shows
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCurrentAttempt(null);
                  setMatchedModel(null);
                  setRevealedHintLevel(0);
                  setTransferResult('idle');
                  setTransferOptionId('');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-[#18181B] px-2.5 py-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Try again
              </button>
            </div>

            {compareView === 'traditional' ? (
              <div className="rounded-2xl border border-stone-200 bg-[#FAFAF9] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-stone-400">
                    Standard Auto-Grader / Multiple-Choice LMS
                  </span>
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full ${
                      currentAttempt.surfaceCorrect
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {currentAttempt.surfaceCorrect ? '✓ Correct (+10 / 10 pts)' : '✗ Incorrect (0 / 10 pts)'}
                  </span>
                </div>
                <p className="text-base font-semibold text-[#18181B]">
                  {currentAttempt.surfaceCorrect
                    ? 'Great job! You got the right answer. Moving on to the next question.'
                    : 'Wrong choice. Review the textbook chapter and try again.'}
                </p>
                <p className="text-xs text-stone-500 leading-relaxed border-t border-stone-200 pt-3">
                  <strong className="text-stone-800">Why this fails learners:</strong>{' '}
                  {currentAttempt.surfaceCorrect && !currentAttempt.reasoningSound
                    ? 'A traditional grader never checked your reasoning. It rewarded a memorized shortcut with 100% credit, leaving a hidden prerequisite fracture that will cause failure on harder transfer problems.'
                    : 'A traditional grader only reports right/wrong without identifying which upstream prerequisite caused the breakdown.'}
                </p>
              </div>
            ) : (
              <div
                className={`rounded-2xl border p-6 space-y-4 ${
                  OUTCOME_META[currentAttempt.outcome].cardClass
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          OUTCOME_META[currentAttempt.outcome].badgeClass
                        }`}
                      >
                        {currentAttempt.reasoningSound ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : currentAttempt.outcome === 'fragile_mastery' ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        )}
                        {OUTCOME_META[currentAttempt.outcome].title}
                      </span>
                      {currentAttempt.misconceptionCode && (
                        <span className="font-mono text-[11px] font-semibold text-stone-700 bg-white/80 border border-black/10 px-2 py-0.5 rounded">
                          {currentAttempt.misconceptionCode}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-stone-800 leading-relaxed pt-1">
                      {OUTCOME_META[currentAttempt.outcome].subtitle}
                    </p>
                  </div>

                  <div className="text-right font-mono text-xs bg-white/80 border border-black/10 rounded-xl px-3 py-2 shrink-0">
                    <div className="text-stone-500">Brier Calibration</div>
                    <div className="text-sm font-semibold text-[#18181B]">
                      {currentAttempt.brierScore.toFixed(3)}
                    </div>
                  </div>
                </div>

                {matchedModel && (
                  <div className="bg-white/90 border border-black/5 rounded-xl p-4 text-sm text-stone-700 leading-relaxed">
                    <span className="font-semibold text-[#18181B]">Cognitive Analysis: </span>
                    {currentAttempt.aiFeedback || matchedModel.explanation}
                  </div>
                )}

                {rootCauseNode && !currentAttempt.reasoningSound && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-stone-200 rounded-xl p-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
                        Root-Cause Prerequisite Traced
                      </p>
                      <p className="text-sm font-semibold text-[#18181B] mt-0.5">
                        {rootCauseNode.label}
                      </p>
                      <p className="text-xs text-stone-600 mt-0.5">{rootCauseNode.keyInvariant}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onViewSkillMap(rootCauseNode.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium bg-[#18181B] hover:bg-stone-800 text-white px-3.5 py-2 rounded-lg transition-colors shrink-0"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      Inspect on Skill Map
                    </button>
                  </div>
                )}
              </div>
            )}

            {!currentAttempt.reasoningSound && (
              <div className="space-y-5 pt-2">
                <div className="rounded-2xl border border-stone-200 bg-[#FAFAF9] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-teal-700" />
                      <h4 className="text-sm font-semibold text-[#18181B]">
                        Socratic Guidance Ladder (No Spoiler Answers)
                      </h4>
                    </div>
                    {revealedHintLevel < 3 && (
                      <button
                        type="button"
                        onClick={() => setRevealedHintLevel((l) => Math.min(3, l + 1))}
                        className="text-xs font-medium text-teal-800 bg-white hover:bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-lg transition-colors"
                      >
                        Reveal Hint Level {revealedHintLevel + 1} / 3
                      </button>
                    )}
                  </div>

                  {revealedHintLevel === 0 ? (
                    <p className="text-xs text-stone-500">
                      Need a nudge? Unlock progressive Socratic questions that guide you to spot the
                      flaw yourself.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {activeProbe.socraticHints.slice(0, revealedHintLevel).map((hint) => (
                        <div
                          key={hint.level}
                          className="bg-white border border-stone-200 rounded-xl p-3.5 text-sm text-stone-700"
                        >
                          <span className="font-mono text-[11px] font-semibold text-teal-800 mr-2">
                            L{hint.level} · {hint.title}:
                          </span>
                          {hint.prompt}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  {!showSimulator ? (
                    <button
                      type="button"
                      onClick={() => setShowSimulator(true)}
                      className="inline-flex items-center gap-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 px-4 py-2 rounded-xl"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      Open Interactive Counterexample Lab
                    </button>
                  ) : (
                    <CounterexampleSimulators
                      simulatorId={activeProbe.simulatorId}
                      focusPrompt={activeProbe.simulatorFocus}
                    />
                  )}
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                      Verify Repair · Isomorphic Transfer Check
                    </span>
                    <p className="text-sm font-semibold text-[#18181B] mt-1 leading-relaxed">
                      {activeProbe.transferCheck.prompt}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {activeProbe.transferCheck.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setTransferOptionId(opt.id);
                          setTransferResult('idle');
                        }}
                        className={`w-full text-left p-3.5 rounded-xl border text-sm transition-all ${
                          transferOptionId === opt.id
                            ? 'bg-teal-50/70 border-teal-600 text-[#18181B]'
                            : 'bg-[#FAFAF9] border-stone-200 text-stone-700 hover:bg-white hover:border-stone-400'
                        }`}
                      >
                        {opt.text}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleCheckTransfer}
                      disabled={!transferOptionId}
                      className="inline-flex items-center gap-2 bg-[#18181B] hover:bg-stone-800 disabled:opacity-40 text-white text-xs font-medium px-4 py-2.5 rounded-xl transition-colors"
                    >
                      Verify Transfer &amp; Heal Concept Node
                    </button>

                    {transferResult === 'passed' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                        <CheckCircle2 className="w-4 h-4" />
                        Node Repaired! Posterior mastery updated on Skill Map.
                      </span>
                    )}
                    {transferResult === 'failed' && (
                      <span className="text-xs font-medium text-rose-700">
                        Not quite — test the counterexample lab above and try again.
                      </span>
                    )}
                  </div>

                  {transferResult === 'passed' && (
                    <p className="text-xs text-stone-600 bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-3.5 leading-relaxed">
                      {activeProbe.transferCheck.explanation}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
