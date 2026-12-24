import React, { useEffect, useState } from 'react';
import { Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { SimulatorId } from '../types/faultline';

interface CounterexampleSimulatorsProps {
  simulatorId: SimulatorId;
  focusPrompt: string;
  isDark: boolean;
}

const CalculusLab: React.FC<{ isDark: boolean }> = ({ isDark }) => {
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
            { id: 'corner', label: 'Sharp Corner |x-2|' },
            { id: 'smooth', label: 'Smooth Curve' },
            { id: 'hole', label: 'Removable Hole' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setCurve(item.id as 'corner' | 'smooth' | 'hole')}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                curve === item.id
                  ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                  : isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            converges
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'bg-rose-500/15 text-rose-400'
          }`}
        >
          {curve === 'hole'
            ? 'Limit = 2.5 (ignores the dot)'
            : converges
            ? 'Slopes match — Differentiable'
            : 'Slopes clash (-1 vs +1) — Not Differentiable'}
        </span>
      </div>

      <div
        className={`overflow-hidden rounded-xl border ${
          isDark ? 'border-slate-800 bg-canvas' : 'border-slate-200 bg-slate-50'
        }`}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="h-52 w-full">
          <line x1={mapX(2)} y1={0} x2={mapX(2)} y2={H} stroke={isDark ? '#1E293B' : '#CBD5E1'} strokeDasharray="4 4" />
          <line x1={0} y1={mapY(f2)} x2={W} y2={mapY(f2)} stroke={isDark ? '#1E293B' : '#CBD5E1'} strokeDasharray="4 4" />
          <polyline fill="none" stroke="#38BDF8" strokeWidth="2.8" points={pts.join(' ')} />
          <line x1={mapX(2 - hStep)} y1={mapY(evalFn(2 - hStep))} x2={mapX(2)} y2={mapY(f2)} stroke="#F43F5E" strokeWidth="2.2" />
          <circle cx={mapX(2 - hStep)} cy={mapY(evalFn(2 - hStep))} r={5} fill="#F43F5E" />
          <line x1={mapX(2)} y1={mapY(f2)} x2={mapX(2 + hStep)} y2={mapY(evalFn(2 + hStep))} stroke="#10B981" strokeWidth="2.2" />
          <circle cx={mapX(2 + hStep)} cy={mapY(evalFn(2 + hStep))} r={5} fill="#10B981" />
          {curve === 'hole' ? (
            <>
              <circle cx={mapX(2)} cy={mapY(f2)} r={5.5} fill={isDark ? '#070C18' : '#FFFFFF'} stroke="#38BDF8" strokeWidth="2.5" />
              <circle cx={mapX(2)} cy={mapY(3.3)} r={5} fill="#F59E0B" />
            </>
          ) : (
            <circle cx={mapX(2)} cy={mapY(f2)} r={5} fill="#F8FAFC" stroke="#38BDF8" strokeWidth="2" />
          )}
        </svg>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-3">
          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-slate-400">Move points closer (h)</span>
              <span className="font-mono text-sky-400">{hStep.toFixed(2)}</span>
            </div>
            <input type="range" min={0.05} max={1.8} step={0.05} value={hStep} onChange={(e) => setHStep(Number(e.target.value))} className="fl-range w-full" />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-slate-400">Zoom in on x = 2</span>
              <span className="font-mono text-sky-400">{zoom}×</span>
            </div>
            <input type="range" min={1} max={12} step={1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="fl-range w-full" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 font-mono">
          <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3">
            <div className="text-[11px] text-rose-300">Left Slope</div>
            <div className="mt-1 text-2xl font-bold text-rose-400">{leftSlope}</div>
          </div>
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
            <div className="text-[11px] text-emerald-300">Right Slope</div>
            <div className="mt-1 text-2xl font-bold text-emerald-400">{rightSlope}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StackStep {
  desc: string;
  activeLine: number;
  frames: { fn: string; phase: string }[];
  output: number[];
}

const CALL_STACK_STEPS: StackStep[] = [
  { desc: 'Start trace(3). Push frame #1 onto the call stack.', activeLine: 1, frames: [{ fn: 'trace(3)', phase: 'Running' }], output: [] },
  { desc: 'trace(3) pauses BEFORE printing 3 and calls trace(2).', activeLine: 3, frames: [{ fn: 'trace(3)', phase: 'Paused at line 3' }, { fn: 'trace(2)', phase: 'Running' }], output: [] },
  { desc: 'trace(2) pauses BEFORE printing 2 and calls trace(1).', activeLine: 3, frames: [{ fn: 'trace(3)', phase: 'Paused at line 3' }, { fn: 'trace(2)', phase: 'Paused at line 3' }, { fn: 'trace(1)', phase: 'Running' }], output: [] },
  { desc: 'trace(0) hits the base case and returns — popping ONLY itself.', activeLine: 2, frames: [{ fn: 'trace(3)', phase: 'Paused at line 3' }, { fn: 'trace(2)', phase: 'Paused at line 3' }, { fn: 'trace(1)', phase: 'Paused at line 3' }, { fn: 'trace(0)', phase: 'Returns immediately' }], output: [] },
  { desc: 'trace(1) resumes at line 4 → prints 1, then finishes.', activeLine: 4, frames: [{ fn: 'trace(3)', phase: 'Paused at line 3' }, { fn: 'trace(2)', phase: 'Paused at line 3' }, { fn: 'trace(1)', phase: 'Prints 1' }], output: [1] },
  { desc: 'trace(2) resumes at line 4 → prints 2, then finishes.', activeLine: 4, frames: [{ fn: 'trace(3)', phase: 'Paused at line 3' }, { fn: 'trace(2)', phase: 'Prints 2' }], output: [1, 2] },
  { desc: 'trace(3) resumes at line 4 → prints 3. Stack is now empty!', activeLine: 4, frames: [{ fn: 'trace(3)', phase: 'Prints 3' }], output: [1, 2, 3] },
];

const CallStackLab: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const step = CALL_STACK_STEPS[stepIdx];
  const codeLines = ['function trace(n) {', '  if (n === 0) return;', '  trace(n - 1);', '  console.log(n);', '}'];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button onClick={() => setStepIdx((s) => Math.max(0, s - 1))} disabled={stepIdx === 0} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 disabled:opacity-40">
            <SkipBack className="h-3.5 w-3.5" /> Back
          </button>
          <button onClick={() => setStepIdx((s) => Math.min(CALL_STACK_STEPS.length - 1, s + 1))} disabled={stepIdx === CALL_STACK_STEPS.length - 1} className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-40">
            Step Forward <SkipForward className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => setStepIdx(0)} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200">
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
        <span className="font-mono text-xs text-slate-400">Step {stepIdx + 1} of {CALL_STACK_STEPS.length}</span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-canvas p-4 font-mono text-xs text-slate-200">
          {codeLines.map((line, i) => (
            <div key={i} className={`flex items-center gap-3 rounded-md px-2.5 py-1.5 ${step.activeLine === i + 1 ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400'}`}>
              <span className="w-4 text-right text-[11px] opacity-50">{i + 1}</span>
              <pre className="m-0">{line}</pre>
            </div>
          ))}
          <div className="mt-3 rounded-lg bg-slate-900 px-3 py-2 text-xs">
            <span className="text-emerald-400">Console Output: </span>
            {step.output.length ? step.output.join(', ') : '(nothing printed yet)'}
          </div>
        </div>

        <div className={`flex flex-col justify-between rounded-xl border p-4 ${isDark ? 'border-slate-800 bg-canvas' : 'border-slate-200 bg-slate-50'}`}>
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-400">Active Call Stack (Last-In, First-Out)</div>
            <div className="flex flex-col-reverse gap-2">
              {step.frames.map((frame, i) => (
                <div key={i} className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-xs ${i === step.frames.length - 1 ? 'border-sky-400 bg-sky-500/15 text-sky-300' : isDark ? 'border-slate-800 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-700'}`}>
                  <span className="font-semibold">{frame.fn}</span>
                  <span className="text-[11px] opacity-80">{frame.phase}</span>
                </div>
              ))}
            </div>
          </div>
          <p className={`mt-3 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{step.desc}</p>
        </div>
      </div>
    </div>
  );
};

const PhysicsLab: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [thrust, setThrust] = useState<number>(0);
  const [friction, setFriction] = useState<number>(0);
  const [mass, setMass] = useState<number>(4);
  const [velocity, setVelocity] = useState<number>(12);
  const [posX, setPosX] = useState<number>(15);
  const [running, setRunning] = useState<boolean>(true);

  const netForce = Number((thrust - (velocity !== 0 ? Math.sign(velocity) * friction : 0)).toFixed(1));
  const accel = Number((netForce / mass).toFixed(2));

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setVelocity((v) => {
        const drag = Math.abs(v) > 0.05 ? Math.sign(v) * friction : 0;
        const nextV = v + ((thrust - drag) / mass) * 0.08;
        if (friction > 0 && thrust === 0 && Math.sign(nextV) !== Math.sign(v)) return 0;
        return Math.max(-25, Math.min(25, nextV));
      });
      setPosX((x) => {
        const next = x + velocity * 0.12;
        return next > 94 ? 6 : next < 6 ? 94 : next;
      });
    }, 60);
    return () => window.clearInterval(id);
  }, [running, thrust, friction, mass, velocity]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button onClick={() => { setThrust(0); setFriction(0); setVelocity(12); }} className="rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950">
            Cut Engines (0 N Force)
          </button>
          <button onClick={() => setRunning((r) => !r)} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200">
            <Play className="h-3.5 w-3.5" /> {running ? 'Pause' : 'Play'}
          </button>
        </div>
        <div className="flex gap-4 font-mono text-xs">
          <span>Net Force: <strong className="text-sky-400">{netForce} N</strong></span>
          <span>Accel: <strong className="text-amber-400">{accel} m/s²</strong></span>
          <span>Speed: <strong className="text-emerald-400">{velocity.toFixed(1)} m/s</strong></span>
        </div>
      </div>

      <div className="relative h-28 overflow-hidden rounded-xl border border-slate-800 bg-canvas">
        <div className="absolute top-1/2 -translate-y-1/2" style={{ left: `${posX}%` }}>
          <div className="flex h-10 w-16 -translate-x-1/2 items-center justify-center rounded-lg border border-sky-400 bg-slate-900 font-mono text-xs font-bold text-sky-300">
            PROBE
          </div>
        </div>
        <div className="absolute bottom-2.5 left-4 text-xs text-slate-400">
          {Math.abs(netForce) < 0.05 && Math.abs(velocity) > 0.1
            ? 'Zero force acting on probe — yet it keeps gliding at constant speed!'
            : 'Non-zero force is actively speeding up or slowing down the probe.'}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <div className="mb-1 flex justify-between text-xs"><span className="text-slate-400">Thrust</span><span className="font-mono text-sky-400">{thrust} N</span></div>
          <input type="range" min={-20} max={20} step={2} value={thrust} onChange={(e) => setThrust(Number(e.target.value))} className="fl-range w-full" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs"><span className="text-slate-400">Friction</span><span className="font-mono text-rose-400">{friction} N</span></div>
          <input type="range" min={0} max={16} step={2} value={friction} onChange={(e) => setFriction(Number(e.target.value))} className="fl-range w-full" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs"><span className="text-slate-400">Mass</span><span className="font-mono text-slate-300">{mass} kg</span></div>
          <input type="range" min={1} max={10} step={1} value={mass} onChange={(e) => setMass(Number(e.target.value))} className="fl-range w-full" />
        </div>
      </div>
    </div>
  );
};

const ProbabilityLab: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [prevalence, setPrevalence] = useState<number>(1.0);
  const [accuracy, setAccuracy] = useState<number>(99.0);

  const trueSick = (prevalence / 100) * 1000;
  const trueHealthy = 1000 - trueSick;
  const truePos = trueSick * (accuracy / 100);
  const falsePos = trueHealthy * ((100 - accuracy) / 100);
  const posterior = (truePos / (truePos + falsePos)) * 100;
  const tpDots = Math.round((posterior / 100) * 40);
  const fpDots = 40 - tpDots;

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <div className="space-y-4">
        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-slate-400">How rare is the condition? (Base Rate)</span>
            <span className="font-mono font-semibold text-sky-400">{prevalence.toFixed(1)}%</span>
          </div>
          <input type="range" min={0.1} max={15} step={0.1} value={prevalence} onChange={(e) => setPrevalence(Number(e.target.value))} className="fl-range w-full" />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-slate-400">Test Accuracy</span>
            <span className="font-mono font-semibold text-sky-400">{accuracy.toFixed(1)}%</span>
          </div>
          <input type="range" min={85} max={99.9} step={0.1} value={accuracy} onChange={(e) => setAccuracy(Number(e.target.value))} className="fl-range w-full" />
        </div>
      </div>

      <div className={`rounded-xl border p-4 ${isDark ? 'border-slate-800 bg-canvas' : 'border-slate-200 bg-slate-50'}`}>
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-slate-400">Real Chance Positive = Sick</span>
          <span className="font-mono text-2xl font-bold text-sky-400">{posterior.toFixed(1)}%</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs">
          <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400">True Pos: {truePos.toFixed(1)}</div>
          <div className="rounded-lg bg-rose-500/10 p-2 text-rose-400">False Alarms: {falsePos.toFixed(1)}</div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Array.from({ length: tpDots }).map((_, i) => <span key={`t-${i}`} className="h-3 w-3 rounded-sm bg-emerald-400" />)}
          {Array.from({ length: fpDots }).map((_, i) => <span key={`f-${i}`} className="h-3 w-3 rounded-sm bg-rose-500/80" />)}
        </div>
      </div>
    </div>
  );
};

export const CounterexampleSimulators: React.FC<CounterexampleSimulatorsProps> = ({
  simulatorId,
  focusPrompt,
  isDark,
}) => {
  return (
    <div
      className={`rounded-2xl border p-6 ${
        isDark ? 'border-slate-800 bg-surface' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="mb-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-sky-400">
          Interactive Visual Lab
        </div>
        <h3 className="mt-1 text-base font-semibold">See it for yourself</h3>
        <p className={`mt-0.5 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          {focusPrompt}
        </p>
      </div>

      {simulatorId === 'calculus-tangent' && <CalculusLab isDark={isDark} />}
      {simulatorId === 'cs-callstack' && <CallStackLab isDark={isDark} />}
      {simulatorId === 'physics-inertia' && <PhysicsLab isDark={isDark} />}
      {simulatorId === 'probability-bayes' && <ProbabilityLab isDark={isDark} />}
    </div>
  );
};
