import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Binary,
  Calculator,
  Compass,
  Dices,
  GitBranch,
  KeyRound,
  Moon,
  Orbit,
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
import { EvaluationDashboard } from './components/EvaluationDashboard';

function buildInitialAllBeliefs(): Record<DomainId, Record<string, NodeBeliefState>> {
  return {
    calculus: createInitialBeliefMap(DOMAINS.calculus),
    cs: createInitialBeliefMap(DOMAINS.cs),
    physics: createInitialBeliefMap(DOMAINS.physics),
    probability: createInitialBeliefMap(DOMAINS.probability),
  };
}

const DOMAIN_ICONS: Record<DomainId, React.ReactNode> = {
  calculus: <Calculator className="h-5 w-5 text-sky-400" />,
  cs: <Binary className="h-5 w-5 text-sky-400" />,
  physics: <Orbit className="h-5 w-5 text-sky-400" />,
  probability: <Dices className="h-5 w-5 text-sky-400" />,
};

export const App: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'diagnose' | 'map' | 'insights'>('diagnose');
  const [selectedDomainId, setSelectedDomainId] = useState<DomainId | null>(null);
  const [mapDomainId, setMapDomainId] = useState<DomainId>('calculus');
  const [activeProbeId, setActiveProbeId] = useState<string>(DOMAINS.calculus.probes[0].id);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const [beliefsByDomain, setBeliefsByDomain] =
    useState<Record<DomainId, Record<string, NodeBeliefState>>>(buildInitialAllBeliefs);
  const [attempts, setAttempts] = useState<ProbeAttempt[]>([]);

  const [geminiApiKey, setGeminiApiKey] = useState<string>('');
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const activeDomain = selectedDomainId ? DOMAINS[selectedDomainId] : DOMAINS.calculus;
  const activeProbe =
    activeDomain.probes.find((p) => p.id === activeProbeId) || activeDomain.probes[0];

  const handleStartDomain = (domainId: DomainId) => {
    setSelectedDomainId(domainId);
    setMapDomainId(domainId);
    setActiveProbeId(DOMAINS[domainId].probes[0].id);
    setSelectedNodeId(DOMAINS[domainId].probes[0].targetNodeId);
    setActiveTab('diagnose');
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
    const domainId = selectedDomainId || 'calculus';
    setAttempts((prev) =>
      prev.map((a) => (a.probeId === probeId ? { ...a, transferPassed: true } : a))
    );
    setBeliefsByDomain((prev) => ({
      ...prev,
      [domainId]: applyTransferRepair(
        DOMAINS[domainId],
        prev[domainId],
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
    setSelectedDomainId('calculus');
    setMapDomainId('calculus');
    setActiveProbeId('calc-p1');
    setSelectedNodeId('calc-secant');
    setActiveTab('insights');
  };

  const handleResetAll = () => {
    setBeliefsByDomain(buildInitialAllBeliefs());
    setAttempts([]);
    setSelectedDomainId(null);
    setActiveTab('diagnose');
  };

  const flattenedBeliefs = useMemo(() => {
    const merged: Record<string, NodeBeliefState> = {};
    for (const d of DOMAIN_LIST) Object.assign(merged, beliefsByDomain[d.id]);
    return merged;
  }, [beliefsByDomain]);

  const metrics = useMemo(
    () => computeEvaluationMetrics(attempts, flattenedBeliefs),
    [attempts, flattenedBeliefs]
  );

  const handleExportReport = () => {
    const blob = new Blob(
      [JSON.stringify({ platform: 'FaultLine', exportedAt: new Date().toISOString(), metrics, attempts }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `faultline-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`min-h-screen transition-colors ${
        isDark ? 'bg-canvas text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isDark ? 'border-slate-800/80 bg-canvas/90' : 'border-slate-200 bg-white/90'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <button
            onClick={() => {
              setSelectedDomainId(null);
              setActiveTab('diagnose');
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 ring-1 ring-sky-400/30">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                <path d="M4 17L10 11L13.5 14.5L20 7" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="10" cy="11" r="2.2" fill="#F43F5E" />
                <circle cx="20" cy="7" r="2.2" fill="#10B981" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight">FaultLine</span>
          </button>

          <nav
            className={`flex items-center rounded-xl border p-1 text-xs font-semibold ${
              isDark ? 'border-slate-800 bg-surface' : 'border-slate-200 bg-slate-100'
            }`}
          >
            {[
              { id: 'diagnose', label: 'Diagnose', icon: <Compass className="h-3.5 w-3.5" /> },
              { id: 'map', label: 'Skill Map', icon: <GitBranch className="h-3.5 w-3.5" /> },
              { id: 'insights', label: 'Insights', icon: <BarChart3 className="h-3.5 w-3.5" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as 'diagnose' | 'map' | 'insights')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 transition ${
                  activeTab === tab.id
                    ? isDark
                      ? 'bg-slate-800 text-sky-400'
                      : 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={handleLoadJudgeDemo}
              className="hidden items-center gap-1.5 rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-400 ring-1 ring-sky-400/30 transition hover:bg-sky-500/25 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Try Demo
            </button>
            <button
              onClick={() => setShowKeyModal(true)}
              className={`rounded-lg border p-2 transition ${
                geminiApiKey.trim().length > 10
                  ? 'border-emerald-500/40 text-emerald-400'
                  : isDark
                  ? 'border-slate-800 bg-surface text-slate-400 hover:text-white'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900'
              }`}
              title="Optional Gemini API Key"
            >
              <KeyRound className="h-4 w-4" />
            </button>
            <button
              onClick={handleResetAll}
              className={`rounded-lg border p-2 transition ${
                isDark
                  ? 'border-slate-800 bg-surface text-slate-400 hover:text-white'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900'
              }`}
              title="Reset progress"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              onClick={() => setIsDark((d) => !d)}
              className={`rounded-lg border p-2 transition ${
                isDark
                  ? 'border-slate-800 bg-surface text-slate-400 hover:text-white'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900'
              }`}
              title="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {activeTab === 'diagnose' && !selectedDomainId && (
          <div className="mx-auto max-w-4xl space-y-12">
            <section className="text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3.5 py-1 text-xs font-medium text-sky-400">
                ConstructEd 2026 · Built beyond the right answer
              </div>
              <h1 className="mx-auto mt-5 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-tight">
                You got the right answer. Do you actually know why?
              </h1>
              <p
                className={`mx-auto mt-4 max-w-xl text-base leading-relaxed ${
                  isDark ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                Exams reward memorized shortcuts. FaultLine tests your reasoning, pinpoints the
                exact prerequisite gap underneath, and lets you fix it in an interactive visual lab.
              </p>

              <div className="mx-auto mt-8 grid max-w-2xl grid-cols-1 gap-3 text-left sm:grid-cols-3">
                {[
                  { num: '01', title: 'Answer & Explain', desc: 'Pick an answer and why you believe it.' },
                  { num: '02', title: 'Find the Blind Spot', desc: 'Trace shaky shortcuts back to root skills.' },
                  { num: '03', title: 'Fix It Visually', desc: 'Play with a live lab until it clicks.' },
                ].map((s) => (
                  <div
                    key={s.num}
                    className={`rounded-xl border p-4 ${
                      isDark ? 'border-slate-800 bg-surface/70' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="font-mono text-xs font-bold text-sky-400">{s.num}</div>
                    <div className="mt-1 text-sm font-semibold">{s.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{s.desc}</div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                  Choose a subject to start
                </h2>
                <button
                  onClick={handleLoadJudgeDemo}
                  className="text-xs font-semibold text-sky-400 hover:underline sm:hidden"
                >
                  Or load instant demo →
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {DOMAIN_LIST.map((d) => {
                  const doneCount = attempts.filter((a) => a.domainId === d.id).length;
                  return (
                    <button
                      key={d.id}
                      onClick={() => handleStartDomain(d.id)}
                      className={`group flex flex-col justify-between rounded-2xl border p-6 text-left transition ${
                        isDark
                          ? 'border-slate-800 bg-surface hover:border-sky-400/50 hover:bg-surfaceHover'
                          : 'border-slate-200 bg-white hover:border-blue-400 hover:shadow-md'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 ring-1 ring-sky-400/20">
                            {DOMAIN_ICONS[d.id]}
                          </div>
                          <span className="font-mono text-xs text-slate-400">
                            {doneCount}/{d.probes.length} checked
                          </span>
                        </div>
                        <h3 className="mt-4 text-lg font-bold tracking-tight">{d.name}</h3>
                        <p
                          className={`mt-1.5 text-sm leading-relaxed ${
                            isDark ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {d.tagline}
                        </p>
                      </div>

                      <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-sky-400">
                        Start Diagnostic
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'diagnose' && selectedDomainId && (
          <DiagnosticWorkspace
            domain={activeDomain}
            activeProbe={activeProbe}
            onBackToSubjects={() => setSelectedDomainId(null)}
            onSelectProbe={(id) => setActiveProbeId(id)}
            onCompleteProbe={handleCompleteProbe}
            onPassTransfer={handlePassTransfer}
            onOpenSkillMap={(nodeId) => {
              setMapDomainId(selectedDomainId);
              setSelectedNodeId(nodeId);
              setActiveTab('map');
            }}
            completedAttempts={attempts}
            geminiApiKey={geminiApiKey}
            isDark={isDark}
          />
        )}

        {activeTab === 'map' && (
          <div className="mx-auto max-w-5xl space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {DOMAIN_LIST.map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setMapDomainId(d.id);
                    setSelectedNodeId(d.nodes[0].id);
                  }}
                  className={`rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                    mapDomainId === d.id
                      ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                      : isDark
                      ? 'border-slate-800 bg-surface text-slate-400 hover:text-slate-200'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {d.shortName}
                </button>
              ))}
            </div>

            <PrerequisiteDAG
              domain={DOMAINS[mapDomainId]}
              beliefs={beliefsByDomain[mapDomainId]}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              isDark={isDark}
            />
          </div>
        )}

        {activeTab === 'insights' && (
          <EvaluationDashboard
            metrics={metrics}
            attempts={attempts}
            onExportReport={handleExportReport}
            isDark={isDark}
          />
        )}
      </main>

      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-surface p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Optional Gemini API Key</h3>
              <button onClick={() => setShowKeyModal(false)} className="text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              FaultLine works completely offline using our built-in diagnostic engine. Optionally
              add a Gemini API key to evaluate typed freeform explanations live.
            </p>
            <input
              type="password"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="mt-4 w-full rounded-xl border border-slate-800 bg-canvas px-3.5 py-2.5 font-mono text-xs text-white outline-none focus:border-sky-400"
            />
            <div className="mt-4 flex justify-end gap-2">
              {geminiApiKey && (
                <button
                  onClick={() => setGeminiApiKey('')}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => setShowKeyModal(false)}
                className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
