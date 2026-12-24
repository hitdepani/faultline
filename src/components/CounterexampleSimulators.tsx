import React, { useEffect, useState } from 'react';
import { Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { SimulatorId } from '../types/faultline';

interface CounterexampleSimulatorsProps {
  simulatorId: SimulatorId;
  focusPrompt: string;
}

const CalculusLab: React.FC = () => {
  const [curve, setCurve] = useState<'corner' | 'smooth' | 'hole'>('corner');
  const [hStep, setHStep] = useState<number>(1.0);
  const [zoom, setZoom] = useState<number>(1);

  const evalFn = (x: number): number => {
    if (curve === 'corner') return Math.abs(x - 2) + 1.5;
    if (curve === 'smooth') return 0.45 * (x - 2) ** 2 + 1.5;
    return x + 0.5;
  };

  const f2 = curve === 'hole' ? 2.5 : evalFn(2);
  const leftSlope = Number(((evalFn(2 - hStep) - f2) / -hStep).toFixed(2));
  const rightSlope = Number(((evalFn(2 + hStep) - f2) / hStep).toFixed(2));
  const converges = Math.abs(leftSlope - rightSlope) < 0.12 && curve !== 'hole';

  const W = 560;
  const H = 220;
  const spanX = 4 / zoom;
  const spanY = 3.2 / zoom;
  const mapX = (x: number) => ((x - (2 - spanX)) / (2 * spanX)) * W;
  const mapY = (y: number) => H - ((y - (f2 - spanY * 0.45)) / (spanY * 1.5)) * H;

  const pts: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const x = 2 - spanX + (i / 120) * (2 * spanX);
    pts.push(`${mapX(x).toFixed(1)},${mapY(evalFn(x)).toFixed(1)}`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'corner', label: 'Sharp Corner |x − 2|' },
            { id: 'smooth', label: 'Smooth Parabola' },
            { id: 'hole', label: 'Removable Hole' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurve(item.id as 'corner' | 'smooth' | 'hole')}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                curve === item.id
                  ? 'border-[#18181B] bg-[#18181B] text-white'
                  : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400 hover:text-[#18181B]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold border ${
            converges
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {converges ? 'Unique tangent exists' : 'Slopes disagree — not differentiable'}
        </span>
      </div>

      <div className="rounded-xl border border-stone-200 bg-[#FAFAF9] p-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48">
          {[40, 90, 140, 190].map((y) => (
            <line key={y} x1="0" y1={y} x2={W} y2={y} stroke="#E7E5E4" strokeWidth="1" />
          ))}
          <line
            x1={mapX(2)}
            y1="0"
            x2={mapX(2)}
            y2={H}
            stroke="#D6D3D1"
            strokeDasharray="4 4"
          />
          <polyline fill="none" stroke="#0F766E" strokeWidth="2.5" points={pts.join(' ')} />
          <line
            x1={mapX(2 - hStep)}
            y1={mapY(evalFn(2 - hStep))}
            x2={mapX(2)}
            y2={mapY(f2)}
            stroke="#E11D48"
            strokeWidth="2"
            strokeDasharray="5 3"
          />
          <line
            x1={mapX(2)}
            y1={mapY(f2)}
            x2={mapX(2 + hStep)}
            y2={mapY(evalFn(2 + hStep))}
            stroke="#D97706"
            strokeWidth="2"
            strokeDasharray="5 3"
          />
          <circle
            cx={mapX(2)}
            cy={mapY(f2)}
            r="5.5"
            fill={curve === 'hole' ? '#FFFFFF' : '#18181B'}
            stroke="#18181B"
            strokeWidth="2"
          />
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3.5">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="font-medium text-stone-600">Step size h → 0</span>
            <span className="font-mono font-semibold text-[#18181B]">h = {hStep.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1.5}
            step={0.05}
            value={hStep}
            onChange={(e) => setHStep(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3.5">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="font-medium text-stone-600">Microscope Zoom at x = 2</span>
            <span className="font-mono font-semibold text-[#18181B]">{zoom.toFixed(1)}×</span>
          </div>
          <input
            type="range"
            min={1}
            max={6}
            step={0.5}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
          <div className="text-[11px] font-medium text-rose-800">Left Secant Slope (2 − h)</div>
          <div className="font-mono text-lg font-semibold text-rose-900 mt-0.5">{leftSlope}</div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <div className="text-[11px] font-medium text-amber-800">Right Secant Slope (2 + h)</div>
          <div className="font-mono text-lg font-semibold text-amber-900 mt-0.5">{rightSlope}</div>
        </div>
      </div>
    </div>
  );
};

const CallStackLab: React.FC = () => {
  const steps = [
    {
      label: 'Call fact(3)',
      stack: ['fact(3): waiting on fact(2)'],
      note: 'Frame pushed — cannot multiply by 3 yet.',
    },
    {
      label: 'Call fact(2)',
      stack: ['fact(3): waiting on fact(2)', 'fact(2): waiting on fact(1)'],
      note: 'Second frame pushed onto call stack.',
    },
    {
      label: 'Call fact(1)',
      stack: [
        'fact(3): waiting on fact(2)',
        'fact(2): waiting on fact(1)',
        'fact(1): base case → returns 1',
      ],
      note: 'Base case hit! Stack reaches peak depth = 3 (O(n) memory).',
    },
    {
      label: 'Unwind fact(2)',
      stack: ['fact(3): waiting on fact(2)', 'fact(2): 2 × 1 = 2 → returns 2'],
      note: 'Top frame pops and passes 1 back to caller.',
    },
    {
      label: 'Unwind fact(3)',
      stack: ['fact(3): 3 × 2 = 6 → returns 6'],
      note: 'Final frame computes 6 and returns to main.',
    },
  ];

  const [stepIdx, setStepIdx] = useState(0);
  const current = steps[stepIdx];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
          Step {stepIdx + 1}/{steps.length}: {current.label}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
            disabled={stepIdx === 0}
            className="p-1.5 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-40"
            aria-label="Previous step"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setStepIdx((s) => Math.min(steps.length - 1, s + 1))}
            disabled={stepIdx === steps.length - 1}
            className="p-1.5 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-40"
            aria-label="Next step"
          >
            <SkipForward className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setStepIdx(0)}
            className="p-1.5 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            aria-label="Reset stack"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-[#FAFAF9] p-4 min-h-[170px] flex flex-col justify-end gap-2">
        {current.stack.map((frame, i) => (
          <div
            key={frame}
            className={`rounded-lg border px-3.5 py-2.5 font-mono text-xs flex items-center justify-between ${
              i === current.stack.length - 1
                ? 'bg-teal-50 border-teal-300 text-teal-950 font-semibold'
                : 'bg-white border-stone-200 text-stone-700'
            }`}
          >
            <span>{frame}</span>
            <span className="text-[10px] text-stone-400">Frame #{i + 1}</span>
          </div>
        ))}
      </div>

      <p className="text-xs text-stone-600 bg-stone-50 border border-stone-200/80 rounded-xl p-3">
        {current.note}
      </p>
    </div>
  );
};

const PhysicsInertiaLab: React.FC = () => {
  const [friction, setFriction] = useState(0);
  const [running, setRunning] = useState(false);
  const [posX, setPosX] = useState(24);
  const [vel, setVel] = useState(3.2);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setPosX((p) => {
        if (p >= 480) {
          setRunning(false);
          return 480;
        }
        return p + vel * 2.2;
      });
      setVel((v) => {
        const nextV = Math.max(0, v - friction * 0.06);
        if (nextV <= 0.02) setRunning(false);
        return nextV;
      });
    }, 40);
    return () => window.clearInterval(id);
  }, [running, friction, vel]);

  const reset = () => {
    setRunning(false);
    setPosX(24);
    setVel(3.2);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (posX >= 475 || vel <= 0.05) {
                setPosX(24);
                setVel(3.2);
              }
              setRunning((r) => !r);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
          >
            <Play className="w-3.5 h-3.5" />
            {running ? 'Pause Puck' : 'Launch Puck (No Force After Push)'}
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-600 hover:text-[#18181B]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
        <span className="font-mono text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full">
          v = {vel.toFixed(2)} m/s · F_push = 0 N
        </span>
      </div>

      <div className="rounded-xl border border-stone-200 bg-[#FAFAF9] p-4">
        <svg viewBox="0 0 540 110" className="w-full h-24">
          <line x1="16" y1="84" x2="524" y2="84" stroke="#A8A29E" strokeWidth="2" />
          <rect
            x={posX}
            y="48"
            width="42"
            height="34"
            rx="6"
            fill="#0F766E"
            stroke="#134E4A"
            strokeWidth="1.5"
          />
          {vel > 0.1 && (
            <g>
              <line
                x1={posX + 46}
                y1="65"
                x2={posX + 46 + vel * 16}
                y2="65"
                stroke="#D97706"
                strokeWidth="2.5"
              />
              <text
                x={posX + 48}
                y="56"
                fill="#B45309"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                velocity
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3.5">
        <div className="flex justify-between text-xs mb-1.5">
          <span className="font-medium text-stone-600">Surface Friction (μ)</span>
          <span className="font-mono font-semibold text-[#18181B]">
            {friction === 0 ? '0.00 (Frictionless Ice)' : friction.toFixed(2)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.1}
          value={friction}
          onChange={(e) => {
            setFriction(Number(e.target.value));
            reset();
          }}
          className="w-full"
        />
      </div>
    </div>
  );
};

const BayesBaseRateLab: React.FC = () => {
  const [prevalence, setPrevalence] = useState(1);
  const sensitivity = 0.99;
  const falsePositiveRate = 0.05;

  const pop = 10000;
  const trueSick = Math.round((prevalence / 100) * pop);
  const trueHealthy = pop - trueSick;
  const truePositives = Math.round(trueSick * sensitivity);
  const falsePositives = Math.round(trueHealthy * falsePositiveRate);
  const totalPositives = Math.max(1, truePositives + falsePositives);
  const posterior = ((truePositives / totalPositives) * 100).toFixed(1);

  return (
    <div className="space-y-4">
      <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3.5">
        <div className="flex justify-between text-xs mb-1.5">
          <span className="font-medium text-stone-600">
            Base Rate (Disease Prevalence in 10,000 people)
          </span>
          <span className="font-mono font-semibold text-[#18181B]">{prevalence}%</span>
        </div>
        <input
          type="range"
          min={0.5}
          max={25}
          step={0.5}
          value={prevalence}
          onChange={(e) => setPrevalence(Number(e.target.value))}
          className="w-full"
        />
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
          <div className="text-[11px] font-medium text-emerald-800">True Positives</div>
          <div className="font-mono text-lg font-semibold text-emerald-900 mt-0.5">
            {truePositives}
          </div>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
          <div className="text-[11px] font-medium text-rose-800">False Positives</div>
          <div className="font-mono text-lg font-semibold text-rose-900 mt-0.5">
            {falsePositives}
          </div>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50/80 p-3">
          <div className="text-[11px] font-medium text-teal-800">Actual P(Sick | +)</div>
          <div className="font-mono text-lg font-semibold text-teal-950 mt-0.5">{posterior}%</div>
        </div>
      </div>

      <p className="text-xs text-stone-600 leading-relaxed">
        Even with a 99% sensitive test, when base prevalence is low ({prevalence}%), healthy people
        vastly outnumber sick people—so {falsePositives} false alarms swamp {truePositives} true
        cases.
      </p>
    </div>
  );
};

export const CounterexampleSimulators: React.FC<CounterexampleSimulatorsProps> = ({
  simulatorId,
  focusPrompt,
}) => {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm space-y-4">
      <div className="border-b border-stone-100 pb-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
          Interactive Counterexample Lab
        </span>
        <p className="text-xs text-stone-600 mt-1 leading-relaxed">{focusPrompt}</p>
      </div>

      {simulatorId === 'calculus-tangent' && <CalculusLab />}
      {simulatorId === 'cs-callstack' && <CallStackLab />}
      {simulatorId === 'physics-inertia' && <PhysicsInertiaLab />}
      {simulatorId === 'probability-bayes' && <BayesBaseRateLab />}
    </div>
  );
};
