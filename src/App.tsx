import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  GitBranch,
  KeyRound,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';
import { DOMAINS } from './data/domains';
import {
  DomainBlueprint,
  DomainId,
  NodeBeliefState,
  ProbeAttempt,
} from './types/faultline';
import {
  applyTransferRepair,
  computeEvaluationMetrics,
  createInitialBeliefMap,
  propagateBeliefUpdate,
} from './engine/diagnosticEngine';
import { JudgeGuideBar } from './components/JudgeGuideBar';
import { DiagnosticWorkspace } from './components/DiagnosticWorkspace';
import { PrerequisiteDAG } from './components/PrerequisiteDAG';
import { CustomAnalyzer } from './components/CustomAnalyzer';
import { EvaluationDashboard } from './components/EvaluationDashboard';
import {
  DomainSymbol,
  FaultLineLogoMark,
  HeroCornerDiagram,
  WorkflowSymbol,
} from './components/FaultLineIcons';

type ActiveTab = 'overview' | 'diagnose' | 'map' | 'custom' | 'results';

const DOMAIN_LIST: DomainBlueprint[] = [
  DOMAINS.calculus,
  DOMAINS.cs,
  DOMAINS.physics,
  DOMAINS.probability,
];

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [heroMode, setHeroMode] = useState<'faultline' | 'traditional'>('faultline');

  const [activeDomainId, setActiveDomainId] = useState<DomainId>('calculus');
  const [activeProbeId, setActiveProbeId] = useState<string>(DOMAINS.calculus.probes[0].id);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    DOMAINS.calculus.nodes[0].id
  );

  const [beliefsByDomain, setBeliefsByDomain] = useState<
    Record<DomainId, Record<string, NodeBeliefState>>
  >(() => ({
    calculus: createInitialBeliefMap(DOMAINS.calculus),
    cs: createInitialBeliefMap(DOMAINS.cs),
    physics: createInitialBeliefMap(DOMAINS.physics),
    probability: createInitialBeliefMap(DOMAINS.probability),
  }));

  const [attempts, setAttempts] = useState<ProbeAttempt[]>([]);
  const [completedJudgeSteps, setCompletedJudgeSteps] = useState<string[]>(['problem']);

  const [geminiApiKey, setGeminiApiKey] = useState<string>('');
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);

  const activeDomain = useMemo(() => DOMAINS[activeDomainId], [activeDomainId]);

  const activeProbe = useMemo(
    () =>
      activeDomain.probes.find((p) => p.id === activeProbeId) ||
      activeDomain.probes[0],
    [activeDomain, activeProbeId]
  );

  const allBeliefsFlat = useMemo(() => {
    const merged: Record<string, NodeBeliefState> = {};
    for (const d of DOMAIN_LIST) {
      Object.assign(merged, beliefsByDomain[d.id]);
    }
    return merged;
  }, [beliefsByDomain]);

  const metrics = useMemo(
    () => computeEvaluationMetrics(attempts, allBeliefsFlat),
    [attempts, allBeliefsFlat]
  );

  const markStepComplete = (stepId: string) => {
    setCompletedJudgeSteps((prev) => (prev.includes(stepId) ? prev : [...prev, stepId]));
  };

  const handleSelectDomain = (domainId: DomainId, openDiagnose = false) => {
    const found = DOMAINS[domainId];
    if (!found) return;
    setActiveDomainId(domainId);
    setActiveProbeId(found.probes[0].id);
    setSelectedNodeId(found.nodes[0].id);
    if (openDiagnose) {
      setActiveTab('diagnose');
    }
  };

  const handleAttemptRecorded = (attempt: ProbeAttempt) => {
    setAttempts((prev) => [...prev, attempt]);
    setBeliefsByDomain((prev) => {
      const domain = DOMAINS[attempt.domainId];
      if (!domain) return prev;
      return {
        ...prev,
        [attempt.domainId]: propagateBeliefUpdate(domain, prev[attempt.domainId], attempt),
      };
    });
    markStepComplete('probe');
  };

  const handleTransferPassed = (
    attemptId: string,
    targetNodeId: string,
    rootCauseNodeId?: string
  ) => {
    setAttempts((prev) =>
      prev.map((a) => (a.id === attemptId ? { ...a, transferPassed: true } : a))
    );
    setBeliefsByDomain((prev) => ({
      ...prev,
      [activeDomain.id]: applyTransferRepair(
        activeDomain,
        prev[activeDomain.id],
        targetNodeId,
        rootCauseNodeId
      ),
    }));
  };

  const handleJudgeStepSelect = (stepId: string) => {
    markStepComplete(stepId);
    if (stepId === 'problem') {
      setActiveTab('overview');
    } else if (stepId === 'probe') {
      handleSelectDomain('calculus', true);
    } else if (stepId === 'map') {
      setActiveTab('map');
    } else if (stepId === 'custom') {
      setActiveTab('custom');
    } else if (stepId === 'results') {
      setActiveTab('results');
    }
  };

  const activeJudgeStepId =
    activeTab === 'overview'
      ? 'problem'
      : activeTab === 'diagnose'
      ? 'probe'
      : activeTab === 'map'
      ? 'map'
      : activeTab === 'custom'
      ? 'custom'
      : 'results';

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#18181B] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#FAFAF9]/95 backdrop-blur border-b border-stone-200/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2.5 text-left shrink-0 group"
          >
            <FaultLineLogoMark className="w-9 h-9 shadow-sm group-hover:scale-[1.03] transition-transform" />
            <div>
              <span className="font-semibold text-sm tracking-tight text-[#18181B] block leading-none">
                FaultLine
              </span>
              <span className="text-[11px] text-stone-500 block mt-0.5">
                Cognitive Misconception Engine
              </span>
            </div>
          </button>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview', icon: BookOpen },
              { id: 'diagnose', label: 'Diagnose', icon: Sparkles },
              { id: 'map', label: 'Skill Map', icon: GitBranch },
              { id: 'custom', label: 'Analyze Any Problem', icon: FlaskConical },
              { id: 'results', label: 'Results', icon: Activity },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id as ActiveTab);
                    if (item.id === 'map') markStepComplete('map');
                    if (item.id === 'results') markStepComplete('results');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                    isActive
                      ? 'bg-[#18181B] text-white'
                      : 'text-stone-600 hover:text-[#18181B] hover:bg-stone-200/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.id === 'results' && attempts.length > 0 && (
                    <span
                      className={`ml-0.5 font-mono text-[10px] px-1.5 rounded-full ${
                        isActive ? 'bg-white/20 text-white' : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {attempts.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setShowKeyModal(true)}
            className={`hidden md:inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors shrink-0 ${
              geminiApiKey.trim()
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-white border-stone-200 text-stone-600 hover:border-stone-400 hover:text-[#18181B]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            {geminiApiKey.trim() ? 'Gemini Live On' : 'Optional AI Key'}
          </button>
        </div>
      </header>

      <JudgeGuideBar
        activeStepId={activeJudgeStepId}
        completedStepIds={completedJudgeSteps}
        onSelectStep={handleJudgeStepSelect}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12">
        {activeTab === 'overview' && (
          <div className="space-y-16">
            <section
              className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center rounded-3xl p-1"
              style={{
                backgroundImage:
                  'radial-gradient(#E7E5E4 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            >
              <div className="lg:col-span-6 space-y-6 bg-[#FAFAF9]/90 rounded-2xl p-2 sm:p-4">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
                  <Layers className="w-3.5 h-3.5" />
                  ConstructEd 2026 · Understand &amp; Diagnose
                </div>

                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#18181B] leading-[1.06] tracking-tight">
                  Right answers hide broken understanding.
                </h1>

                <p className="text-base text-stone-600 leading-relaxed max-w-xl">
                  High school GPAs keep rising while college STEM readiness keeps falling. Standard
                  quizzes only check if a student picked the right option—rewarding memorized
                  shortcuts and leaving hidden prerequisite fractures untouched.
                </p>

                <p className="text-sm text-stone-700 leading-relaxed max-w-xl bg-white border border-stone-200 rounded-xl p-4 shadow-sm">
                  <strong className="text-[#18181B]">What FaultLine does:</strong> It pairs every
                  answer with a reasoning check and confidence calibration, back-propagates flawed
                  justifications to their root prerequisite on a live skill map, and repairs gaps
                  with interactive counterexamples.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleJudgeStepSelect('probe')}
                    className="inline-flex items-center gap-2 bg-[#18181B] hover:bg-stone-800 text-white text-sm font-medium px-5 py-3 rounded-xl transition-colors shadow-sm"
                  >
                    Try a Live Trap Question
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleJudgeStepSelect('custom')}
                    className="inline-flex items-center gap-2 bg-white hover:bg-stone-50 text-[#18181B] border border-stone-300 text-sm font-medium px-5 py-3 rounded-xl transition-colors"
                  >
                    <FlaskConical className="w-4 h-4 text-teal-700" />
                    Stress-Test Your Own Question
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-md space-y-4">
                  <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-stone-100">
                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-stone-400">
                        Interactive Example · The Passing-Grade Paradox
                      </p>
                      <p className="text-sm font-semibold text-[#18181B] mt-0.5">
                        Calculus I · Is f(x) = |x − 2| differentiable at x = 2?
                      </p>
                    </div>
                    <DomainSymbol domainId="calculus" className="w-9 h-9 shrink-0" />
                  </div>

                  <HeroCornerDiagram mode={heroMode} />

                  <div className="rounded-xl bg-[#FAFAF9] border border-stone-200/80 p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-stone-700">Student Answer:</span>
                      <span className="font-mono font-semibold text-emerald-700">
                        &ldquo;No, not differentiable.&rdquo; (Correct)
                      </span>
                    </div>
                    <div className="text-stone-600 leading-relaxed">
                      <span className="font-semibold text-stone-700">Student&apos;s Why: </span>
                      &ldquo;Because absolute value graphs have a hole at x = 2, so the function is
                      discontinuous there.&rdquo;
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 bg-stone-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setHeroMode('traditional')}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                        heroMode === 'traditional'
                          ? 'bg-white text-[#18181B] shadow-sm'
                          : 'text-stone-500 hover:text-stone-900'
                      }`}
                    >
                      Traditional LMS Quiz
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroMode('faultline')}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                        heroMode === 'faultline'
                          ? 'bg-[#18181B] text-white shadow-sm'
                          : 'text-stone-500 hover:text-stone-900'
                      }`}
                    >
                      FaultLine Diagnosis
                    </button>
                  </div>

                  {heroMode === 'traditional' ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="w-4 h-4" />
                          Marked 100% Correct
                        </span>
                        <span className="font-mono text-xs font-semibold text-emerald-900">
                          GPA: 4.0 (A)
                        </span>
                      </div>
                      <p className="text-xs text-emerald-950/80 leading-relaxed">
                        The quiz checks only the final choice (&ldquo;No&rdquo;), awards full points,
                        and advances the student—completely missing that they confuse continuity with
                        differentiability.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                          <AlertTriangle className="w-4 h-4" />
                          Fragile Mastery Detected
                        </span>
                        <span className="font-mono text-[11px] font-semibold bg-white border border-amber-200 text-amber-900 px-2 py-0.5 rounded">
                          M-CALC-02
                        </span>
                      </div>
                      <p className="text-xs text-amber-950 leading-relaxed">
                        <strong>Root Prerequisite Fractured:</strong>{' '}
                        <em>Secant Slopes &amp; Limit Definition</em>. The function IS continuous at
                        x = 2; the derivative fails because left slope (−1) ≠ right slope (+1).
                      </p>
                      <div className="flex items-center justify-between pt-2 border-t border-amber-200/70 text-[11px] font-medium text-amber-900">
                        <span>Action: Opens Interactive Secant Zoom Lab</span>
                        <button
                          type="button"
                          onClick={() => handleJudgeStepSelect('probe')}
                          className="underline font-semibold hover:text-amber-950"
                        >
                          Try this exact probe →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            <section className="border-t border-stone-200 pt-12">
              <div className="flex items-end justify-between mb-6">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-teal-700">
                    How FaultLine Works
                  </p>
                  <h2 className="font-serif text-3xl text-[#18181B] mt-1">
                    Three steps from surface accuracy to real mastery.
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  {
                    step: '01' as const,
                    title: 'Two-Tier Diagnostic Probe',
                    desc: 'Learners submit their final answer, justify why it holds (structured or freeform), and calibrate their confidence—exposing lucky guesses and memorized shortcuts.',
                  },
                  {
                    step: '02' as const,
                    title: 'Bayesian Root-Cause Tracing',
                    desc: 'When reasoning fails behind a right answer, FaultLine back-propagates fault probability to the exact upstream prerequisite node on the concept DAG.',
                  },
                  {
                    step: '03' as const,
                    title: 'Counterexample Lab & Transfer',
                    desc: 'Instead of lecturing, students manipulate live visual counterexamples and pass an isomorphic transfer check to genuinely heal the broken concept node.',
                  },
                ].map((card) => (
                  <div
                    key={card.step}
                    className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <WorkflowSymbol step={card.step} className="w-10 h-10" />
                      <span className="font-mono text-[11px] font-semibold text-stone-400">
                        STEP {card.step}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#18181B] pt-1">{card.title}</h3>
                    <p className="text-sm text-stone-600 leading-relaxed">{card.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="border-t border-stone-200 pt-12">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-teal-700">
                    4 Built-In STEM Domains · 28 Prerequisite Nodes · 12 Probes
                  </p>
                  <h2 className="font-serif text-3xl text-[#18181B] mt-1">
                    Pick a subject to diagnose.
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleJudgeStepSelect('custom')}
                  className="text-xs font-medium text-teal-800 hover:text-teal-950 underline"
                >
                  Or test any custom subject →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {DOMAIN_LIST.map((domain) => {
                  const domBeliefs = Object.values(beliefsByDomain[domain.id]);
                  const masteredCount = domBeliefs.filter((b) => b.status === 'mastered').length;
                  const fracturedCount = domBeliefs.filter(
                    (b) => b.status === 'fractured' || b.status === 'fragile'
                  ).length;

                  return (
                    <button
                      key={domain.id}
                      type="button"
                      onClick={() => handleSelectDomain(domain.id, true)}
                      className="group text-left bg-white hover:bg-stone-50/80 border border-stone-200 hover:border-[#18181B] rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <DomainSymbol domainId={domain.id} className="w-10 h-10" />
                          <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-[#18181B] group-hover:translate-x-0.5 transition-all" />
                        </div>
                        <div>
                          <span className="text-[11px] font-mono uppercase tracking-wider text-stone-400">
                            {domain.probes.length} Probes · {domain.nodes.length} Nodes
                          </span>
                          <h3 className="text-base font-semibold text-[#18181B] mt-0.5">
                            {domain.name}
                          </h3>
                          <p className="text-xs text-stone-600 leading-relaxed mt-1">
                            {domain.tagline}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-[11px] font-mono">
                        <span className="text-emerald-700">{masteredCount} mastered</span>
                        <span className={fracturedCount > 0 ? 'text-amber-700' : 'text-stone-400'}>
                          {fracturedCount} flagged
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'diagnose' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
              <div className="flex items-center gap-3.5">
                <DomainSymbol domainId={activeDomain.id} className="w-11 h-11 shrink-0" />
                <div>
                  <h2 className="font-serif text-3xl text-[#18181B]">Diagnostic Workspace</h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Choose a STEM domain and test how FaultLine separates surface accuracy from real
                    understanding.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DOMAIN_LIST.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleSelectDomain(d.id, false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      activeDomain.id === d.id
                        ? 'bg-teal-50 text-teal-900 border-teal-300'
                        : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    {d.shortName}
                  </button>
                ))}
              </div>
            </div>

            <DiagnosticWorkspace
              domain={activeDomain}
              activeProbe={activeProbe}
              onSelectProbe={(pid) => setActiveProbeId(pid)}
              onAttemptRecorded={handleAttemptRecorded}
              onTransferPassed={handleTransferPassed}
              onViewSkillMap={(focusNodeId) => {
                if (focusNodeId) setSelectedNodeId(focusNodeId);
                markStepComplete('map');
                setActiveTab('map');
              }}
              geminiApiKey={geminiApiKey}
            />
          </div>
        )}

        {activeTab === 'map' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
              <div className="flex items-center gap-3.5">
                <DomainSymbol domainId={activeDomain.id} className="w-11 h-11 shrink-0" />
                <div>
                  <h2 className="font-serif text-3xl text-[#18181B]">Prerequisite Skill Map</h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Live Bayesian Knowledge Tracing (BKT) graph with prerequisite fault
                    back-propagation.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DOMAIN_LIST.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleSelectDomain(d.id, false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      activeDomain.id === d.id
                        ? 'bg-[#18181B] text-white border-[#18181B]'
                        : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    {d.shortName}
                  </button>
                ))}
              </div>
            </div>

            <PrerequisiteDAG
              domain={activeDomain}
              beliefs={beliefsByDomain[activeDomain.id]}
              selectedNodeId={selectedNodeId}
              activeTargetNodeId={activeProbe.targetNodeId}
              onSelectNode={(nid) => setSelectedNodeId(nid)}
            />
          </div>
        )}

        {activeTab === 'custom' && (
          <CustomAnalyzer
            geminiApiKey={geminiApiKey}
            onCompleteStep={() => markStepComplete('custom')}
          />
        )}

        {activeTab === 'results' && (
          <EvaluationDashboard
            metrics={metrics}
            attempts={attempts}
            domains={DOMAIN_LIST}
          />
        )}
      </main>

      <footer className="border-t border-stone-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <div className="flex items-center gap-2.5">
            <FaultLineLogoMark className="w-6 h-6" />
            <p>
              <strong className="text-[#18181B]">FaultLine</strong> — Built for ConstructEd 2026
              (&ldquo;Build beyond the right answer&rdquo;).
            </p>
          </div>
          <p>
            100% client-side deterministic BKT engine · Optional BYOK Gemini 2.0 Flash for live
            freeform audits.
          </p>
        </div>
      </footer>

      {showKeyModal && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#18181B]">
                  Optional Live Gemini API Key
                </h3>
                <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                  FaultLine works 100% offline with its deterministic cognitive classifier. Add a
                  Google AI Studio key only if you want live Gemini 2.0 Flash feedback on freeform
                  text. Stored in memory only.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="text-stone-400 hover:text-stone-800 p-1"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="password"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              placeholder="AIza..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm font-mono text-[#18181B] focus:bg-white focus:outline-none focus:border-teal-600"
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              {geminiApiKey && (
                <button
                  type="button"
                  onClick={() => setGeminiApiKey('')}
                  className="text-xs font-medium text-rose-700 hover:text-rose-900 px-3 py-2"
                >
                  Clear key
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="bg-[#18181B] hover:bg-stone-800 text-white text-xs font-medium px-4 py-2 rounded-lg"
              >
                Save &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
