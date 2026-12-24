import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Compass, ArrowRight } from 'lucide-react';

export interface JudgeStep {
  id: string;
  number: number;
  label: string;
  hint: string;
}

interface JudgeGuideBarProps {
  activeStepId: string;
  completedStepIds: string[];
  onSelectStep: (stepId: string) => void;
}

export const JUDGE_STEPS: JudgeStep[] = [
  {
    id: 'problem',
    number: 1,
    label: 'The Problem',
    hint: 'See why a 92% exam score can hide broken fundamentals.',
  },
  {
    id: 'probe',
    number: 2,
    label: 'Try a Trap Question',
    hint: 'Answer a two-tier probe or click "Simulate Fragile Student" to trigger a hidden gap.',
  },
  {
    id: 'map',
    number: 3,
    label: 'Inspect Skill Map',
    hint: 'Watch one flawed justification back-propagate to its root prerequisite.',
  },
  {
    id: 'custom',
    number: 4,
    label: 'Test Any Question',
    hint: 'Paste any question & explanation (Bio, Econ, Math) to stress-test reasoning.',
  },
  {
    id: 'results',
    number: 5,
    label: 'Impact & Study Plan',
    hint: 'Compare exam accuracy vs. true mastery and export a repair plan.',
  },
];

export const JudgeGuideBar: React.FC<JudgeGuideBarProps> = ({
  activeStepId,
  completedStepIds,
  onSelectStep,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const currentIdx = Math.max(
    0,
    JUDGE_STEPS.findIndex((s) => s.id === activeStepId)
  );
  const currentStep = JUDGE_STEPS[currentIdx];
  const nextStep = JUDGE_STEPS[currentIdx + 1];

  return (
    <div className="bg-stone-100/90 border-b border-stone-200/90">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-3 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full shrink-0">
              <Compass className="w-3.5 h-3.5" />
              Judge Walkthrough
            </span>
            <p className="text-xs text-stone-600 truncate hidden sm:block">
              <span className="font-semibold text-stone-900">
                Step {currentStep.number}/5 — {currentStep.label}:
              </span>{' '}
              {currentStep.hint}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {nextStep && !collapsed && (
              <button
                type="button"
                onClick={() => onSelectStep(nextStep.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-800 hover:text-teal-950 bg-white border border-stone-200 hover:border-teal-300 px-2.5 py-1 rounded-md transition-colors"
              >
                Next: {nextStep.label}
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900 px-2 py-1 rounded-md transition-colors"
              aria-label={collapsed ? 'Expand walkthrough' : 'Collapse walkthrough'}
            >
              {collapsed ? (
                <>
                  Show tour <ChevronDown className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  Hide <ChevronUp className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

        {!collapsed && (
          <div className="pb-3 pt-0.5 flex items-center gap-1.5 overflow-x-auto">
            {JUDGE_STEPS.map((step) => {
              const isActive = step.id === activeStepId;
              const isDone = completedStepIds.includes(step.id);

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onSelectStep(step.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 border ${
                    isActive
                      ? 'bg-[#18181B] text-white border-[#18181B] shadow-sm'
                      : isDone
                      ? 'bg-white text-stone-700 border-emerald-200 hover:border-emerald-300'
                      : 'bg-white/70 text-stone-600 border-stone-200/80 hover:bg-white hover:text-stone-900'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-semibold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : isDone
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {isDone && !isActive ? <Check className="w-2.5 h-2.5" /> : step.number}
                  </span>
                  <span>{step.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
