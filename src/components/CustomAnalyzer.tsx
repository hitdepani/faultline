import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

interface CustomAnalyzerProps {
  geminiApiKey: string;
  onCompleteStep?: () => void;
}

interface CustomAuditResult {
  fragilityScore: number;
  verdict: 'Verified Causal Reasoning' | 'Fragile Heuristic Detected' | 'High Memorization Risk';
  surfaceAppearance: string;
  hiddenRisk: string;
  detectedSignals: { label: string; type: 'positive' | 'warning' }[];
  socraticProbes: string[];
  recommendedRepair: string;
  source: 'deterministic' | 'live_llm';
}

interface PresetScenario {
  id: string;
  badge: string;
  subject: string;
  question: string;
  studentAnswer: string;
  studentReasoning: string;
  confidence: number;
}

const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'bio-enzyme',
    badge: 'AP Biology',
    subject: 'Biology — Enzyme Kinetics',
    question:
      'What happens to the rate of an enzyme-catalyzed reaction if the temperature is raised from 37°C to 85°C?',
    studentAnswer: 'The reaction rate drops sharply to near zero.',
    studentReasoning:
      'Because heat kills the enzyme. I memorized from the textbook that high temperature kills enzymes so they die and stop working.',
    confidence: 92,
  },
  {
    id: 'linalg-matrix',
    badge: 'Linear Algebra',
    subject: 'Linear Algebra — Determinants',
    question: 'Is the matrix A = [[2, 4], [1, 2]] invertible?',
    studentAnswer: 'No, it is not invertible.',
    studentReasoning:
      'I just plugged the numbers into ad - bc = (2)(2) - (4)(1) = 0, and the rule says if the determinant is 0 then there is no inverse.',
    confidence: 88,
  },
  {
    id: 'econ-ceiling',
    badge: 'Microeconomics',
    subject: 'Economics — Market Equilibrium',
    question:
      'What happens when a government sets a binding price ceiling below the equilibrium price of apartments?',
    studentAnswer: 'There will be a housing shortage.',
    studentReasoning:
      'Because at a lower regulated price, more renters want apartments (quantity demanded rises) while fewer landlords can profitably supply units (quantity supplied falls), creating persistent excess demand unless supply shifts outward.',
    confidence: 84,
  },
];

function runDeterministicAudit(
  subject: string,
  question: string,
  answer: string,
  reasoning: string,
  confidence: number
): CustomAuditResult {
  const text = reasoning.toLowerCase();
  const wordCount = reasoning.trim().split(/\s+/).filter(Boolean).length;

  const shortcutPatterns = [
    { re: /\b(memoriz|remembered|textbook says|teacher said|rule says|formula says)\b/, label: 'Rule-memorization reliance' },
    { re: /\b(just plugged|plug in|plugged into|shortcut|trick|always works)\b/, label: 'Procedural formula-plugging' },
    { re: /\b(kills|dies|dead|wants to|tries to|feels like)\b/, label: 'Anthropomorphic / imprecise mental model' },
    { re: /\b(obviously|just is|by definition|everyone knows|guess)\b/, label: 'Unverified assertion without mechanism' },
  ];

  const causalPatterns = [
    { re: /\b(because|therefore|consequently|leads to|causes|results in)\b/, label: 'Explicit causal connector' },
    { re: /\b(unless|except|boundary|edge case|condition|assuming|when.*exceeds)\b/, label: 'Boundary / condition awareness' },
    { re: /\b(structure|shape|hydrogen|bonds|linearly dependent|collapse|dimension|equilibrium|quantity demanded|quantity supplied|invariant|conserved)\b/, label: 'Underlying mechanism / invariant cited' },
    { re: /\b(whereas|while|however|compare|counterexample|contrast)\b/, label: 'Comparative / counterfactual reasoning' },
  ];

  const detectedSignals: { label: string; type: 'positive' | 'warning' }[] = [];
  let risk = 38;

  for (const p of shortcutPatterns) {
    if (p.re.test(text)) {
      detectedSignals.push({ label: p.label, type: 'warning' });
      risk += 18;
    }
  }

  for (const p of causalPatterns) {
    if (p.re.test(text)) {
      detectedSignals.push({ label: p.label, type: 'positive' });
      risk -= 14;
    }
  }

  if (wordCount < 14) {
    detectedSignals.push({ label: 'Brief explanation (< 14 words) lacks mechanism depth', type: 'warning' });
    risk += 16;
  } else if (wordCount >= 24) {
    detectedSignals.push({ label: 'Substantive multi-clause justification', type: 'positive' });
    risk -= 6;
  }

  if (confidence >= 85 && risk >= 55) {
    detectedSignals.push({ label: `High confidence (${confidence}%) paired with surface shortcut`, type: 'warning' });
    risk += 8;
  }

  const fragilityScore = Math.max(8, Math.min(96, Math.round(risk)));

  const verdict: CustomAuditResult['verdict'] =
    fragilityScore >= 68
      ? 'High Memorization Risk'
      : fragilityScore >= 42
      ? 'Fragile Heuristic Detected'
      : 'Verified Causal Reasoning';

  const topicLabel = subject.trim() || 'this concept';

  let socraticProbes: string[] = [];
  if (text.includes('kill') || text.includes('enzyme') || text.includes('temperature')) {
    socraticProbes = [
      'Enzymes are protein molecules, not living cells. What physically happens to their 3D active site and non-covalent bonds at 85°C?',
      'If you cool the denatured enzyme back down to 37°C, does it always regain activity? Why or why not?',
      'How would a thermophilic bacterium’s enzyme behave at 85°C, and what structural difference allows that?',
    ];
  } else if (text.includes('ad - bc') || text.includes('determinant') || text.includes('matrix')) {
    socraticProbes = [
      'Geometrically, what happens to the area of the unit square when transformed by a matrix whose determinant is 0?',
      'Notice the second row [1, 2] is half the first row [2, 4]. Why does linear dependence make reversing the transformation impossible?',
      'Can two different input vectors map to the exact same output vector under this matrix? Give an example.',
    ];
  } else if (text.includes('price ceiling') || text.includes('shortage') || text.includes('equilibrium')) {
    socraticProbes = [
      'What happens if the government sets a price ceiling ABOVE the market equilibrium price instead of below it?',
      'How would the size of the shortage change if housing supply were completely inelastic in the short run vs. elastic in the long run?',
      'Beyond waiting lists, what non-price rationing mechanisms emerge when prices cannot legally adjust?',
    ];
  } else {
    socraticProbes = [
      `If you changed one boundary condition in "${question.slice(0, 68)}${question.length > 68 ? '…' : ''}", where would your current rule break down?`,
      `Can you explain WHY "${answer.slice(0, 60)}${answer.length > 60 ? '…' : ''}" holds without citing a memorized formula or textbook rule?`,
      `What counterexample would convince a skeptical peer that a naive shortcut fails on ${topicLabel}?`,
    ];
  }

  return {
    fragilityScore,
    verdict,
    surfaceAppearance:
      'A standard auto-grader sees a plausible final answer and awards full credit immediately.',
    hiddenRisk:
      verdict === 'Verified Causal Reasoning'
        ? `Your explanation links cause and mechanism in ${topicLabel}. Use the transfer probes below to verify edge-case resilience.`
        : `Your answer looks right on the surface, but the justification relies on a fragile shortcut or imprecise mental model in ${topicLabel}. Under a novel transfer question, this pattern typically collapses.`,
    detectedSignals:
      detectedSignals.length > 0
        ? detectedSignals
        : [{ label: 'Baseline reasoning structure detected', type: 'positive' }],
    socraticProbes,
    recommendedRepair:
      verdict === 'Verified Causal Reasoning'
        ? 'Mastery looks structurally sound. Test one edge-case variation to lock in long-term transfer.'
        : 'Re-explain the answer using a physical, geometric, or causal mechanism — forbidding yourself from saying "the rule says" or "I plugged it in."',
    source: 'deterministic',
  };
}

async function runGeminiCustomAudit(
  apiKey: string,
  subject: string,
  question: string,
  answer: string,
  reasoning: string,
  confidence: number
): Promise<CustomAuditResult | null> {
  try {
    const prompt = `You are FaultLine, a cognitive misconception diagnostic engine.
Subject: ${subject}
Question: ${question}
Student's Final Answer: ${answer}
Student's Reasoning ("Why?"): "${reasoning}"
Self-reported Confidence: ${confidence}%

Audit whether the student's reasoning reflects genuine causal understanding or a fragile shortcut/memorized rule.
Return ONLY valid JSON with these exact keys:
{
  "fragilityScore": <integer 0 to 100, higher means more fragile/memorized>,
  "verdict": <"Verified Causal Reasoning" | "Fragile Heuristic Detected" | "High Memorization Risk">,
  "hiddenRisk": "<2 concise sentences diagnosing the reasoning quality>",
  "detectedSignals": [{"label": "<short signal>", "type": "positive" | "warning"}],
  "socraticProbes": ["<probe 1>", "<probe 2>", "<probe 3>"],
  "recommendedRepair": "<1 concrete sentence telling the learner how to repair or verify understanding>"
}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        apiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.25, responseMimeType: 'application/json' },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed.fragilityScore !== 'number' ||
      !Array.isArray(parsed.socraticProbes)
    ) {
      return null;
    }
    return {
      fragilityScore: Math.max(0, Math.min(100, Math.round(parsed.fragilityScore))),
      verdict: parsed.verdict,
      surfaceAppearance:
        'A standard auto-grader sees the final answer and awards full credit immediately.',
      hiddenRisk: parsed.hiddenRisk,
      detectedSignals: Array.isArray(parsed.detectedSignals) ? parsed.detectedSignals : [],
      socraticProbes: parsed.socraticProbes.slice(0, 3),
      recommendedRepair: parsed.recommendedRepair || '',
      source: 'live_llm',
    };
  } catch {
    return null;
  }
}

export const CustomAnalyzer: React.FC<CustomAnalyzerProps> = ({
  geminiApiKey,
  onCompleteStep,
}) => {
  const [subject, setSubject] = useState(PRESET_SCENARIOS[0].subject);
  const [question, setQuestion] = useState(PRESET_SCENARIOS[0].question);
  const [answer, setAnswer] = useState(PRESET_SCENARIOS[0].studentAnswer);
  const [reasoning, setReasoning] = useState(PRESET_SCENARIOS[0].studentReasoning);
  const [confidence, setConfidence] = useState(PRESET_SCENARIOS[0].confidence);
  const [activePresetId, setActivePresetId] = useState<string>(PRESET_SCENARIOS[0].id);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<CustomAuditResult | null>(null);

  const loadPreset = (preset: PresetScenario) => {
    setActivePresetId(preset.id);
    setSubject(preset.subject);
    setQuestion(preset.question);
    setAnswer(preset.studentAnswer);
    setReasoning(preset.studentReasoning);
    setConfidence(preset.confidence);
    setResult(null);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !reasoning.trim()) return;
    setIsAnalyzing(true);

    let audit: CustomAuditResult | null = null;
    if (geminiApiKey.trim()) {
      audit = await runGeminiCustomAudit(
        geminiApiKey,
        subject,
        question,
        answer,
        reasoning,
        confidence
      );
    }
    if (!audit) {
      audit = runDeterministicAudit(subject, question, answer, reasoning, confidence);
    }

    setResult(audit);
    setIsAnalyzing(false);
    onCompleteStep?.();
  };

  const verdictStyle =
    result?.verdict === 'Verified Causal Reasoning'
      ? {
          bg: 'bg-emerald-50 border-emerald-200',
          badge: 'bg-emerald-100 text-emerald-800',
          bar: 'bg-emerald-600',
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-700" />,
        }
      : result?.verdict === 'Fragile Heuristic Detected'
      ? {
          bg: 'bg-amber-50 border-amber-200',
          badge: 'bg-amber-100 text-amber-800',
          bar: 'bg-amber-500',
          icon: <AlertTriangle className="w-5 h-5 text-amber-700" />,
        }
      : {
          bg: 'bg-rose-50 border-rose-200',
          badge: 'bg-rose-100 text-rose-800',
          bar: 'bg-rose-600',
          icon: <ShieldAlert className="w-5 h-5 text-rose-700" />,
        };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full mb-3">
            <FlaskConical className="w-3.5 h-3.5" />
            Domain-Agnostic Reasoning Audit
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#18181B] tracking-tight">
            Stress-test any question &amp; explanation.
          </h2>
          <p className="text-sm text-stone-600 mt-2 leading-relaxed">
            FaultLine isn&apos;t limited to our 4 STEM modules. Paste any homework problem, final
            answer, and &ldquo;why&rdquo; explanation below—or try a sample—to see whether the
            reasoning is structurally sound or masking a memorized shortcut.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_SCENARIOS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => loadPreset(preset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                activePresetId === preset.id
                  ? 'bg-[#18181B] text-white border-[#18181B]'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
              }`}
            >
              Sample: {preset.badge}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-5"
        >
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1.5">
              Subject / Topic
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => {
                setActivePresetId('');
                setSubject(e.target.value);
              }}
              placeholder="e.g., Organic Chemistry, World History, Linear Algebra"
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm text-[#18181B] focus:bg-white focus:outline-none focus:border-teal-600 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1.5">
              1. The Problem or Question
            </label>
            <textarea
              rows={2}
              value={question}
              onChange={(e) => {
                setActivePresetId('');
                setQuestion(e.target.value);
              }}
              placeholder="Paste any exam or homework question..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm text-[#18181B] focus:bg-white focus:outline-none focus:border-teal-600 transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1.5">
              2. Student&apos;s Final Answer
            </label>
            <input
              type="text"
              value={answer}
              onChange={(e) => {
                setActivePresetId('');
                setAnswer(e.target.value);
              }}
              placeholder="What final answer did the student give?"
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm text-[#18181B] focus:bg-white focus:outline-none focus:border-teal-600 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1.5">
              3. Student&apos;s Reasoning (&ldquo;Why is this true?&rdquo;)
            </label>
            <textarea
              rows={4}
              value={reasoning}
              onChange={(e) => {
                setActivePresetId('');
                setReasoning(e.target.value);
              }}
              placeholder="Type how the student explains their answer..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm text-[#18181B] focus:bg-white focus:outline-none focus:border-teal-600 transition-colors"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                4. Student Confidence
              </label>
              <span className="font-mono text-xs font-semibold text-[#18181B]">
                {confidence}%
              </span>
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

          <div className="flex items-center justify-between pt-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setSubject('');
                setQuestion('');
                setAnswer('');
                setReasoning('');
                setConfidence(70);
                setActivePresetId('');
                setResult(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900 px-3 py-2 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>

            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 bg-[#18181B] hover:bg-stone-800 disabled:opacity-60 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Auditing reasoning...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Run Reasoning Audit
                </>
              )}
            </button>
          </div>
        </form>

        <div className="lg:col-span-6">
          {!result ? (
            <div className="bg-stone-100/70 border border-dashed border-stone-300 rounded-2xl p-8 text-center space-y-3">
              <div className="w-11 h-11 rounded-full bg-white border border-stone-200 flex items-center justify-center mx-auto text-teal-700">
                <HelpCircle className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold text-[#18181B]">
                Ready to audit reasoning integrity
              </h3>
              <p className="text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
                Click <span className="font-medium text-[#18181B]">Run Reasoning Audit</span> on the
                preloaded AP Biology sample—or switch to Linear Algebra or Economics—to see how
                FaultLine separates memorized shortcuts from genuine causal understanding.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className={`rounded-2xl border p-6 ${verdictStyle.bg}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">{verdictStyle.icon}</div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${verdictStyle.badge}`}
                        >
                          {result.verdict}
                        </span>
                        <span className="text-[11px] font-mono text-stone-500">
                          {result.source === 'live_llm'
                            ? 'Live Gemini 2.0 Flash'
                            : 'Offline Cognitive Classifier'}
                        </span>
                      </div>
                      <p className="text-sm text-stone-800 mt-2.5 leading-relaxed">
                        {result.hiddenRisk}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-black/5">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-stone-700">
                      Fragility / Shortcut Risk Score
                    </span>
                    <span className="font-mono font-semibold text-[#18181B]">
                      {result.fragilityScore} / 100
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/80 overflow-hidden border border-black/5">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${verdictStyle.bar}`}
                      style={{ width: `${result.fragilityScore}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white border border-stone-200 rounded-xl p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                    What a Normal Quiz Sees
                  </p>
                  <p className="text-sm font-semibold text-emerald-700 mt-1">
                    ✓ Marked Correct (+10 pts)
                  </p>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                    {result.surfaceAppearance}
                  </p>
                </div>
                <div className="bg-white border border-stone-200 rounded-xl p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                    FaultLine Signals Detected
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {result.detectedSignals.map((sig, i) => (
                      <span
                        key={i}
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                          sig.type === 'positive'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {sig.type === 'positive' ? '+ ' : '! '}
                        {sig.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-3">
                  Generated Socratic Stress-Test Probes
                </h3>
                <ol className="space-y-2.5">
                  {result.socraticProbes.map((probeText, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-sm text-stone-800 bg-stone-50 border border-stone-200/70 rounded-xl p-3"
                    >
                      <span className="font-mono text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 w-6 h-6 rounded-full flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{probeText}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-4 pt-3 border-t border-stone-100 text-xs text-stone-600">
                  <span className="font-semibold text-[#18181B]">Repair Action:</span>{' '}
                  {result.recommendedRepair}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
