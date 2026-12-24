import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Cpu,
  KeyRound,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { DOMAIN_LIST, DOMAINS } from './data/domains';
import { DomainId, NodeBeliefState, ProbeAttempt } from './types/faultline';
import {
  applyTransferRepair,
  computeEvaluationMetrics,
  createInitialBeliefMap,
  propagateBeliefUpdate,
} from './engine/diagnosticEngine';
import { PrerequisiteDAG } from './components/PrerequisiteDAG';
import { DiagnosticWorkspace } from './components/DiagnosticWorkspace';
import { CounterexampleSimulators } from './components/CounterexampleSimulators';
import { EvaluationDashboard } from './components/EvaluationDashboard';

function buildInitialAllBeliefs(): Record<DomainId, Record<string, NodeBeliefState>> {
  return {
    calculus: createInitialBeliefMap(DOMAINS.calculus),
    cs: createInitialBeliefMap(DOMAINS.cs),
    physics: createInitialBeliefMap(DOMAINS.physics),
    probability: createInitialBeliefMap(DOMAINS.probability),
  };
}

export const App: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'lab' | 'evaluation'>('lab');
  const [activeDomainId, setActiveDomainId] = useState<DomainId>('calculus');
  const [activeProbeId, setActiveProbeId] = useState<string>(DOMAINS.calculus.probes[0].id);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    DOMAINS.calculus.probes[0].targetNodeId
  );

  const [beliefsByDomain, setBeliefsByDomain] =
    useState<Record<DomainId, Record<string, NodeBeliefState>>>(buildInitialAllBeliefs);
  const [attempts, setAttempts] = useState<ProbeAttempt[]>([]);

  const [geminiApiKey, setGeminiApiKey] = useState<string>('');
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const activeDomain = DOMAINS[activeDomainId];
  const activeProbe =
    activeDomain.probes.find((p) => p.id === activeProbeId) || activeDomain.probes[0];
  const activeBeliefs = beliefsByDomain[activeDomainId];

  const handleSwitchDomain = (domainId: DomainId) => {
    setActiveDomainId(domainId);
    const firstProbe = DOMAINS[domainId].probes[0];
    setActiveProbeId(firstProbe.id);
    setSelectedNodeId(firstProbe.targetNodeId);
  };

  const handleSelectProbe = (probeId: string) => {
    setActiveProbeId(probeId);
    const found = activeDomain.probes.find((p) => p.id === probeId);
    if (found) setSelectedNodeId(found.targetNodeId);
  };

  const handleCompleteProbe = (attempt: ProbeAttempt) => {
    setAttempts((prev) => [...prev, attempt]);
    setBeliefsByDomain((prev) => ({
      ...prev,
      [attempt.domainId]: propagateBeliefUpdate(
        DOMAINS[attempt.domainId],
        prev[attempt.domainId],
        attempt
      ),
    }));
  };

  const handlePassTransfer = (
    probeId: string,
    targetNodeId: string,
    rootCauseNodeId?: string
  ) => {
    setAttempts((prev) =>
      prev.map((a) => (a.probeId === probeId ? { ...a, transferPassed: true } : a))
    );
    setBeliefsByDomain((prev) => ({
      ...prev,
      [activeDomainId]: applyTransferRepair(
        activeDomain,
        prev[activeDomainId],
        targetNodeId,
        rootCauseNodeId
      ),
    }));
  };

  const handleLoadJudgeDemo = () => {
    let nextBeliefs = buildInitialAllBeliefs();
    const demoAttempts: ProbeAttempt[] = [
      {
        id: 'demo-calc-1',
        timestamp: new Date(Date.now() - 180000).toISOString(),
        domainId: 'calculus',
        probeId: 'calc-p1',
        targetNodeId: 'calc-diff',
        surfaceCorrect: true,
        reasoningSound: false,
        confidence: 90,
        selectedOptionId: 'b',
        selectedReasoningId: 'r-abs-rule',
        outcome: 'fragile_mastery',
        misconceptionCode: 'M-CALC-02',
        misconceptionName: 'Overgeneralized Surface Rule',
        rootCauseNodeId: 'calc-secant',
        hintsUsed: 0,
        brierScore: 0.81,
        analysisSource: 'deterministic_bkt',
      },
      {
        id: 'demo-cs-1',
        timestamp: new Date(Date.now() - 120000).toISOString(),
        domainId: 'cs',
        probeId: 'cs-p1',
        targetNodeId: 'cs-rec',
        surfaceCorrect: true,
        reasoningSound: false,
        confidence: 85,
        selectedOptionId: 'b',
        selectedReasoningId: 'r-loop-reverse',
        outcome: 'fragile_mastery',
        misconceptionCode: 'M-CS-01',
        misconceptionName: 'Loop-Replacement Heuristic',
        rootCauseNodeId: 'cs-stack',
        hintsUsed: 1,
        brierScore: 0.7225,
        analysisSource: 'deterministic_bkt',
      },
      {
        id: 'demo-prob-1',
        timestamp: new Date(Date.now() - 60000).toISOString(),
        domainId: 'probability',
        probeId: 'prob-p1',
        targetNodeId: 'prob-bayes',
        surfaceCorrect: true,
        reasoningSound: true,
        confidence: 85,
        selectedOptionId: 'b',
        selectedReasoningId: 'r-sound',
        outcome: 'true_mastery',
        hintsUsed: 0,
        brierScore: 0.0225,
        analysisSource: 'deterministic_bkt',
      },
    ];

    for (const a of demoAttempts) {
      nextBeliefs = {
        ...nextBeliefs,
        [a.domainId]: propagateBeliefUpdate(DOMAINS[a.domainId], nextBeliefs[a.domainId], a),
      };
    }

    setBeliefsByDomain(nextBeliefs);
    setAttempts(demoAttempts);
    setActiveDomainId('calculus');
    setActiveProbeId('calc-p1');
    setSelectedNodeId('calc-secant');
  };

  const handleResetAll = () => {
    setBeliefsByDomain(buildInitialAllBeliefs());
    setAttempts([]);
    setSelectedNodeId(activeProbe.targetNodeId);
  };

  const flattenedBeliefs = useMemo(() => {
    const merged: Record<string, NodeBeliefState> = {};
    for (const d of DOMAIN_LIST) {
      Object.assign(merged, beliefsByDomain[d.id]);
    }
    return merged;
  }, [beliefsByDomain]);

  const metrics = useMemo(
    () => computeEvaluationMetrics(attempts, flattenedBeliefs),
    [attempts, flattenedBeliefs]
  );

  const handleExportReport = () => {
    const payload = {
      platform: 'FaultLine — ConstructEd 2026',
      exportedAt: new Date().toISOString(),
      summaryMetrics: metrics,
      attempts,
      beliefStates: beliefsByDomain,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `faultline-diagnostic-telemetry-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${
        isDark ? 'bg-navy-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isDark
            ? 'border-navy-700/70 bg-navy-950/88'
            : 'border-slate-200 bg-white/90'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-ice-400/35 bg-gradient-to-br from-navy-800 to-navy-950 shadow-accent-glow">
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
                <path
                  d="M4 17L10 11L13.5 14.5L20 7"
                  stroke="#38BDF8"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="10" cy="11" r="2" fill="#F43F5E" />
                <circle cx="20" cy="7" r="2" fill="#10B981" />
              </svg>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold tracking-tight">FaultLine</span>
              <span
                className={`hidden rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium sm:inline-block ${
                  isDark
                    ? 'border-navy-700 bg-navy-900 text-ice-400'
                    : 'border-blue-200 bg-blue-50 text-blue-700'
                }`}
              >
                ConstructEd 2026
              </span>
            </div>
          </div>

          <nav
            className={`flex items-center rounded-lg border p-0.5 text-xs font-medium ${
              isDark ? 'border-navy-700 bg-navy-900' : 'border-slate-200 bg-slate-100'
            }`}
          >
            <button
              onClick={() => setActiveTab('lab')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition ${
                activeTab === 'lab'
                  ? isDark
                    ? 'bg-navy-800 text-ice-400 shadow-subtle'
                    : 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              Diagnostic Lab
            </button>
            <button
              onClick={() => setActiveTab('evaluation')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition ${
                activeTab === 'evaluation'
                  ? isDark
                    ? 'bg-navy-800 text-ice-400 shadow-subtle'
                    : 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Evaluation
              {attempts.length > 0 && (
                <span className="rounded bg-ice-400/20 px-1.5 py-0.2 font-mono text-[10px] text-ice-400">
                  {attempts.length}
                </span>
              )}
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={handleLoadJudgeDemo}
              className="hidden items-center gap-1.5 rounded-lg border border-ice-400/35 bg-ice-400/10 px-3 py-1.5 text-xs font-semibold text-ice-400 transition hover:bg-ice-400/20 md:inline-flex"
              title="Populate a 3-probe Illusion of Competence demo for instant evaluation"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Load Judge Demo
            </button>

            <button
              onClick={() => setShowKeyModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                geminiApiKey.trim().length > 10
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                  : isDark
                  ? 'border-navy-700 bg-navy-900 text-slate-300 hover:border-navy-600'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
              title="Optional BYOK Gemini API key for live freeform NLP diagnosis"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">
                {geminiApiKey.trim().length > 10 ? 'Gemini Live' : 'AI Key'}
              </span>
            </button>

            <button
              onClick={handleResetAll}
              className={`rounded-lg border p-1.5 transition ${
                isDark
                  ? 'border-navy-700 bg-navy-900 text-slate-400 hover:text-slate-100'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900'
              }`}
              title="Reset session"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              onClick={() => setIsDark((d) => !d)}
              className={`rounded-lg border p-1.5 transition ${
                isDark
                  ? 'border-navy-700 bg-navy-900 text-slate-400 hover:text-slate-100'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900'
              }`}
              title="Toggle Dark / Light theme"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <section
          className={`flex flex-col justify-between gap-4 rounded-xl border p-5 lg:flex-row lg:items-center ${
            isDark
              ? 'border-navy-700/80 bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900'
              : 'border-slate-200 bg-white'
          }`}
        >
          <div className="max-w-2xl">
            <h1 className="text-lg font-bold tracking-tight sm:text-xl">
              Diagnose the prerequisite fracture behind a passing grade.
            </h1>
            <p className={`mt-1 text-xs leading-relaxed sm:text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              FaultLine separates surface exam accuracy from genuine understanding using two-tier
              confidence probes, Bayesian prerequisite back-propagation, and interactive
              counterexample labs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <div
              className={`rounded-lg border px-3 py-2 ${
                isDark ? 'border-navy-700 bg-navy-950/80' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="text-[10px] text-slate-500">EXAM SCORE</div>
              <div className="font-bold text-slate-100">{metrics.surfaceAccuracy}%</div>
            </div>
            <div
              className={`rounded-lg border px-3 py-2 ${
                isDark ? 'border-navy-700 bg-navy-950/80' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="text-[10px] text-slate-500">TRUE MASTERY</div>
              <div className="font-bold text-emerald-400">{metrics.trueMasteryRate}%</div>
            </div>
            <div
              className={`rounded-lg border px-3 py-2 ${
                metrics.illusionOfCompetenceGap > 0
                  ? 'border-amber-500/40 bg-amber-500/10'
                  : isDark
                  ? 'border-navy-700 bg-navy-950/80'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="text-[10px] text-amber-400/90">ILLUSION GAP</div>
              <div className="font-bold text-amber-400">{metrics.illusionOfCompetenceGap}%</div>
            </div>
          </div>
        </section>

        {activeTab === 'lab' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {DOMAIN_LIST.map((d) => {
                const active = d.id === activeDomainId;
                const dAttempts = attempts.filter((a) => a.domainId === d.id).length;
                return (
                  <button
                    key={d.id}
                    onClick={() => handleSwitchDomain(d.id)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-ice-400/50 bg-ice-400/15 text-ice-400 shadow-accent-glow'
                        : isDark
                        ? 'border-navy-700 bg-navy-900 text-slate-300 hover:border-navy-600'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{d.shortName}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                        active ? 'bg-ice-400/20 text-ice-300' : 'bg-navy-800 text-slate-400'
                      }`}
                    >
                      {dAttempts}/{d.probes.length}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Activity className="h-3.5 w-3.5 text-ice-400" />
              <span>{activeDomain.courseContext}</span>
            </div>
          </div>
        )}

        {activeTab === 'lab' ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="xl:col-span-7">
                <DiagnosticWorkspace
                  domain={activeDomain}
                  activeProbe={activeProbe}
                  onSelectProbe={handleSelectProbe}
                  onCompleteProbe={handleCompleteProbe}
                  onPassTransfer={handlePassTransfer}
                  onInspectNode={setSelectedNodeId}
                  completedAttempts={attempts}
                  geminiApiKey={geminiApiKey}
                  isDark={isDark}
                />
              </div>
              <div className="xl:col-span-5">
                <PrerequisiteDAG
                  domain={activeDomain}
                  beliefs={activeBeliefs}
                  selectedNodeId={selectedNodeId}
                  activeTargetNodeId={activeProbe.targetNodeId}
                  onSelectNode={setSelectedNodeId}
                  isDark={isDark}
                />
              </div>
            </div>

            <CounterexampleSimulators
              simulatorId={activeProbe.simulatorId}
              focusPrompt={activeProbe.simulatorFocus}
              isDark={isDark}
            />
          </div>
        ) : (
          <EvaluationDashboard
            metrics={metrics}
            attempts={attempts}
            onExportReport={handleExportReport}
            isDark={isDark}
          />
        )}
      </main>

      <footer
        className={`mt-10 border-t py-5 text-center text-xs ${
          isDark ? 'border-navy-800 text-slate-500' : 'border-slate-200 text-slate-500'
        }`}
      >
        FaultLine · Built for ConstructEd 2026 · Understand &amp; Diagnose · Explain &amp; Explore ·
        Support &amp; Empower
      </footer>

      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-navy-700 bg-navy-900 p-5 shadow-elevated">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-ice-400" />
                <h3 className="text-sm font-semibold text-slate-100">
                  Optional Live Gemini API Key (BYOK)
                </h3>
              </div>
              <button
                onClick={() => setShowKeyModal(false)}
                className="rounded p-1 text-slate-400 hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              FaultLine runs 100% locally with our deterministic Bayesian Knowledge Tracing &amp;
              Misconception Classifier. Optionally paste a Gemini API key to enable live LLM
              evaluation of freeform student explanations (stored only in memory for this tab).
            </p>
            <input
              type="password"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="mt-3 w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 font-mono text-xs text-slate-100 outline-none focus:border-ice-400"
            />
            <div className="mt-4 flex justify-end gap-2">
              {geminiApiKey && (
                <button
                  onClick={() => setGeminiApiKey('')}
                  className="rounded-lg border border-navy-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-navy-800"
                >
                  Clear Key
                </button>
              )}
              <button
                onClick={() => setShowKeyModal(false)}
                className="rounded-lg bg-cobalt-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-cobalt-600"
              >
                Save &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
