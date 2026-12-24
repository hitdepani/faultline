import React, { useEffect, useState } from 'react';
import { Activity, Play, RotateCcw, SkipBack, SkipForward, Sliders } from 'lucide-react';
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
  const leftSlope = Number(((evalFn(2 - hStep) - f2) / -hStep).toFixed(3));
  const rightSlope = Number(((evalFn(2 + hStep) - f2) / hStep).toFixed(3));
  const converges = Math.abs(leftSlope - rightSlope) < 0.12 && curve !== 'hole';

  const W = 520;
  const H = 220;
  const spanX = 4 / zoom;
  const spanY = 3.2 / zoom;
  const mapX = (x: number) => ((x - (2 - spanX)) / (2 * spanX)) * W;
  const mapY = (y: number) => H - ((y - (f2 - spanY * 0.45)) / (spanY * 1.5)) * H;

  const pts: string[] = [];
  const samples = 120;
  for (let i = 0; i <= samples; i++) {
    const x = 2 - spanX + (i / samples) * (2 * spanX);
    const y = evalFn(x);
    pts.push(`${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {[
            { id: 'corner', label: 'f(x) = |x-2| + 1.5 (Corner)' },
            { id: 'smooth', label: 'f(x) = 0.45(x-2)² + 1.5' },
            { id: 'hole', label: 'Removable Hole at x=2' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setCurve(item.id as 'corner' | 'smooth' | 'hole')}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                curve === item.id
                  ? 'border-ice-400/50 bg-ice-400/15 text-ice-400'
                  : isDark
                  ? 'border-navy-700 bg-navy-900 text-slate-400 hover:text-slate-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span
          className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium ${
            converges
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {curve === 'hole'
            ? 'LIMIT = 2.5 · f(2) = 4.2 (DISCONTINUOUS)'
            : converges
            ? 'LOCALLY LINEAR · DIFFERENTIABLE'
            : 'LEFT ≠ RIGHT SLOPE · NOT DIFFERENTIABLE'}
        </span>
      </div>

      <div
        className={`overflow-hidden rounded-lg border ${
          isDark ? 'border-navy-700 bg-navy-950' : 'border-slate-200 bg-slate-50'
        }`}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="h-52 w-full">
          <line
            x1={mapX(2)}
            y1={0}
            x2={mapX(2)}
            y2={H}
            stroke={isDark ? '#1E2E4D' : '#CBD5E1'}
            strokeDasharray="4 4"
          />
          <line
            x1={0}
            y1={mapY(f2)}
            x2={W}
            y2={mapY(f2)}
            stroke={isDark ? '#1E2E4D' : '#CBD5E1'}
            strokeDasharray="4 4"
          />
          <polyline fill="none" stroke="#38BDF8" strokeWidth="2.5" points={pts.join(' ')} />
          <line
            x1={mapX(2 - hStep)}
            y1={mapY(evalFn(2 - hStep))}
            x2={mapX(2)}
            y2={mapY(f2)}
            stroke="#F43F5E"
            strokeWidth="2"
          />
          <circle cx={mapX(2 - hStep)} cy={mapY(evalFn(2 - hStep))} r={4.5} fill="#F43F5E" />
          <line
            x1={mapX(2)}
            y1={mapY(f2)}
            x2={mapX(2 + hStep)}
            y2={mapY(evalFn(2 + hStep))}
            stroke="#10B981"
            strokeWidth="2"
          />
          <circle cx={mapX(2 + hStep)} cy={mapY(evalFn(2 + hStep))} r={4.5} fill="#10B981" />

          {curve === 'hole' ? (
            <>
              <circle
                cx={mapX(2)}
                cy={mapY(f2)}
                r={5.5}
                fill={isDark ? '#060B16' : '#FFFFFF'}
                stroke="#38BDF8"
                strokeWidth="2.2"
              />
              <circle cx={mapX(2)} cy={mapY(3.3)} r={5} fill="#F59E0B" />
              <text
                x={mapX(2) + 10}
                y={mapY(3.3) + 4}
                fill="#F59E0B"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                f(2) = 4.2 (isolated dot)
              </text>
            </>
          ) : (
            <circle cx={mapX(2)} cy={mapY(f2)} r={5} fill="#F8FAFC" stroke="#38BDF8" strokeWidth="2" />
          )}
        </svg>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div
          className={`rounded-lg border p-3 ${
            isDark ? 'border-navy-700 bg-navy-900/80' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="mb-1.5 flex justify-between text-xs">
            <span className="text-slate-400">Step size h → 0</span>
            <span className="font-mono font-semibold text-ice-400">h = {hStep.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1.8}
            step={0.05}
            value={hStep}
            onChange={(e) => setHStep(Number(e.target.value))}
            className="fl-slider w-full bg-navy-700"
          />
          <div className="mt-2.5 flex justify-between text-xs">
            <span className="text-slate-400">Microscope Zoom</span>
            <span className="font-mono font-semibold text-ice-400">{zoom}×</span>
          </div>
          <input
            type="range"
            min={1}
            max={12}
            step={1}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="fl-slider mt-1 w-full bg-navy-700"
          />
        </div>

        <div
          className={`grid grid-cols-2 gap-2.5 rounded-lg border p-3 font-mono ${
            isDark ? 'border-navy-700 bg-navy-900/80' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="rounded-md border border-rose-500/25 bg-rose-500/10 p-2.5">
            <div className="text-[10px] text-rose-300">LEFT SECANT (2 - h)</div>
            <div className="mt-1 text-lg font-bold text-rose-400">{leftSlope}</div>
          </div>
          <div className="rounded-md border border-emerald-500/25 bg-emerald-500/10 p-2.5">
            <div className="text-[10px] text-emerald-300">RIGHT SECANT (2 + h)</div>
            <div className="mt-1 text-lg font-bold text-emerald-400">{rightSlope}</div>
          </div>
          <div className="col-span-2 text-[11px] text-slate-400">
            {curve === 'corner'
              ? 'Notice: Even at 12× zoom and h = 0.05, the V-corner never flattens — slopes stay locked at -1 and +1.'
              : curve === 'smooth'
              ? 'Notice: As h → 0 and zoom increases, both secants converge to 0 and the curve flattens into a straight line.'
              : 'Notice: Punctured left/right neighborhoods converge to 2.5 regardless of where the isolated f(2) dot sits.'}
          </div>
        </div>
      </div>
    </div>
  );
};

interface StackStep {
  desc: string;
  activeLine: number;
  frames: { fn: string; n: number; phase: string }[];
  output: number[];
}

const CALL_STACK_STEPS: StackStep[] = [
  {
    desc: 'Invoke trace(3). Push frame #1 onto the call stack.',
    activeLine: 1,
    frames: [{ fn: 'trace(3)', n: 3, phase: 'Entering' }],
    output: [],
  },
  {
    desc: 'trace(3) suspends BEFORE console.log(3) and invokes trace(2).',
    activeLine: 3,
    frames: [
      { fn: 'trace(3)', n: 3, phase: 'Suspended at line 3' },
      { fn: 'trace(2)', n: 2, phase: 'Entering' },
    ],
    output: [],
  },
  {
    desc: 'trace(2) suspends BEFORE console.log(2) and invokes trace(1).',
    activeLine: 3,
    frames: [
      { fn: 'trace(3)', n: 3, phase: 'Suspended at line 3' },
      { fn: 'trace(2)', n: 2, phase: 'Suspended at line 3' },
      { fn: 'trace(1)', n: 1, phase: 'Entering' },
    ],
    output: [],
  },
  {
    desc: 'trace(1) invokes trace(0). Base case (n === 0) hits return and pops ONLY trace(0).',
    activeLine: 2,
    frames: [
      { fn: 'trace(3)', n: 3, phase: 'Suspended at line 3' },
      { fn: 'trace(2)', n: 2, phase: 'Suspended at line 3' },
      { fn: 'trace(1)', n: 1, phase: 'Suspended at line 3' },
      { fn: 'trace(0)', n: 0, phase: 'Base case → return' },
    ],
    output: [],
  },
  {
    desc: 'Control resumes in trace(1) at line 4 → prints 1, then pops frame #3.',
    activeLine: 4,
    frames: [
      { fn: 'trace(3)', n: 3, phase: 'Suspended at line 3' },
      { fn: 'trace(2)', n: 2, phase: 'Suspended at line 3' },
      { fn: 'trace(1)', n: 1, phase: 'Executing console.log(1)' },
    ],
    output: [1],
  },
  {
    desc: 'Control resumes in trace(2) at line 4 → prints 2, then pops frame #2.',
    activeLine: 4,
    frames: [
      { fn: 'trace(3)', n: 3, phase: 'Suspended at line 3' },
      { fn: 'trace(2)', n: 2, phase: 'Executing console.log(2)' },
    ],
    output: [1, 2],
  },
  {
    desc: 'Control resumes in trace(3) at line 4 → prints 3, stack unwinds completely!',
    activeLine: 4,
    frames: [{ fn: 'trace(3)', n: 3, phase: 'Executing console.log(3)' }],
    output: [1, 2, 3],
  },
];

const CallStackLab: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const step = CALL_STACK_STEPS[stepIdx];

  const codeLines = [
    'function trace(n) {',
    '  if (n === 0) return;',
    '  trace(n - 1);',
    '  console.log(n);',
    '}',
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
            disabled={stepIdx === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 disabled:opacity-40"
          >
            <SkipBack className="h-3.5 w-3.5" /> Prev
          </button>
          <button
            onClick={() => setStepIdx((s) => Math.min(CALL_STACK_STEPS.length - 1, s + 1))}
            disabled={stepIdx === CALL_STACK_STEPS.length - 1}
            className="inline-flex items-center gap-1 rounded-lg border border-ice-400/40 bg-ice-400/15 px-3 py-1.5 text-xs font-semibold text-ice-400 disabled:opacity-40"
          >
            Next Step <SkipForward className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setStepIdx(0)}
            className="inline-flex items-center gap-1 rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
        <span className="font-mono text-xs text-slate-400">
          Step {stepIdx + 1} / {CALL_STACK_STEPS.length}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div
          className={`rounded-lg border p-3 font-mono text-xs ${
            isDark ? 'border-navy-700 bg-navy-950' : 'border-slate-200 bg-slate-900 text-slate-100'
          }`}
        >
          <div className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">
            Execution Pointer
          </div>
          {codeLines.map((line, i) => {
            const lineNum = i + 1;
            const isActive = step.activeLine === lineNum;
            return (
              <div
                key={lineNum}
                className={`flex items-center gap-2 rounded px-2 py-1 ${
                  isActive ? 'bg-ice-400/20 text-ice-300' : 'text-slate-300'
                }`}
              >
                <span className="w-4 text-right text-[10px] text-slate-500">{lineNum}</span>
                <pre className="m-0">{line}</pre>
              </div>
            );
          })}
          <div className="mt-3 rounded border border-navy-700 bg-navy-900/90 px-2.5 py-2 text-[11px] text-slate-300">
            <span className="text-emerald-400">console.out &gt; </span>
            {step.output.length ? step.output.join(', ') : '(empty — unwinding not started)'}
          </div>
        </div>

        <div
          className={`flex flex-col justify-between rounded-lg border p-3 ${
            isDark ? 'border-navy-700 bg-navy-950' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Live Call Stack (LIFO)
            </span>
            <span className="font-mono text-[10px] text-ice-400">
              Depth: {step.frames.length}
            </span>
          </div>
          <div className="flex flex-col-reverse gap-1.5">
            {step.frames.map((frame, i) => {
              const isTop = i === step.frames.length - 1;
              return (
                <div
                  key={`${frame.fn}-${i}`}
                  className={`flex items-center justify-between rounded-md border px-3 py-2 font-mono text-xs ${
                    isTop
                      ? 'border-ice-400/50 bg-ice-400/15 text-ice-300'
                      : isDark
                      ? 'border-navy-700 bg-navy-900 text-slate-300'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span className="font-semibold">{frame.fn}</span>
                  <span className="text-[10px] opacity-80">{frame.phase}</span>
                </div>
              );
            })}
          </div>
          <p className={`mt-3 text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {step.desc}
          </p>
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

  const netForce = Number(
    (thrust - (velocity !== 0 ? Math.sign(velocity) * friction : 0)).toFixed(1)
  );
  const accel = Number((netForce / mass).toFixed(2));

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setVelocity((v) => {
        const drag = Math.abs(v) > 0.05 ? Math.sign(v) * friction : 0;
        const a = (thrust - drag) / mass;
        const nextV = v + a * 0.08;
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
          <button
            onClick={() => {
              setThrust(0);
              setFriction(0);
              setVelocity(12);
            }}
            className="rounded-lg border border-ice-400/40 bg-ice-400/15 px-3 py-1.5 text-xs font-semibold text-ice-400"
          >
            Cut Thrust (ΣF = 0, v = 12 m/s)
          </button>
          <button
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1 rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-xs text-slate-200"
          >
            <Play className="h-3.5 w-3.5" /> {running ? 'Pause' : 'Resume'}
          </button>
        </div>
        <div className="flex gap-3 font-mono text-xs">
          <span className="text-slate-400">
            ΣF = <strong className="text-ice-400">{netForce} N</strong>
          </span>
          <span className="text-slate-400">
            a = <strong className="text-amber-400">{accel} m/s²</strong>
          </span>
          <span className="text-slate-400">
            v = <strong className="text-emerald-400">{velocity.toFixed(1)} m/s</strong>
          </span>
        </div>
      </div>

      <div className="relative h-28 overflow-hidden rounded-lg border border-navy-700 bg-navy-950">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'linear-gradient(to right, #1D2F54 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 transition-all duration-75"
          style={{ left: `${posX}%` }}
        >
          <div className="relative flex h-10 w-16 -translate-x-1/2 items-center justify-center rounded-lg border border-ice-400/60 bg-navy-800 font-mono text-[10px] font-bold text-ice-300 shadow-accent-glow">
            PROBE
            {thrust > 0 && (
              <span className="absolute -left-5 h-2.5 w-4 rounded-l-full bg-amber-400/90" />
            )}
            {thrust < 0 && (
              <span className="absolute -right-5 h-2.5 w-4 rounded-r-full bg-rose-400/90" />
            )}
          </div>
        </div>
        <div className="absolute bottom-2 left-3 font-mono text-[10px] text-slate-400">
          {Math.abs(netForce) < 0.05 && Math.abs(velocity) > 0.1
            ? 'INERTIA VERIFIED: ΣF = 0 N yet probe glides endlessly at constant velocity.'
            : 'ACCELERATING: Non-zero net force is actively changing velocity.'}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div
          className={`rounded-lg border p-3 ${
            isDark ? 'border-navy-700 bg-navy-900/80' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-slate-400">Engine Thrust</span>
            <span className="font-mono text-ice-400">{thrust} N</span>
          </div>
          <input
            type="range"
            min={-20}
            max={20}
            step={2}
            value={thrust}
            onChange={(e) => setThrust(Number(e.target.value))}
            className="fl-slider w-full bg-navy-700"
          />
        </div>
        <div
          className={`rounded-lg border p-3 ${
            isDark ? 'border-navy-700 bg-navy-900/80' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-slate-400">Surface Friction</span>
            <span className="font-mono text-rose-400">{friction} N</span>
          </div>
          <input
            type="range"
            min={0}
            max={16}
            step={2}
            value={friction}
            onChange={(e) => setFriction(Number(e.target.value))}
            className="fl-slider w-full bg-navy-700"
          />
        </div>
        <div
          className={`rounded-lg border p-3 ${
            isDark ? 'border-navy-700 bg-navy-900/80' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-slate-400">Probe Mass</span>
            <span className="font-mono text-slate-200">{mass} kg</span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={mass}
            onChange={(e) => setMass(Number(e.target.value))}
            className="fl-slider w-full bg-navy-700"
          />
        </div>
      </div>
    </div>
  );
};

const ProbabilityLab: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [prevalence, setPrevalence] = useState<number>(1.0);
  const [accuracy, setAccuracy] = useState<number>(99.0);

  const pop = 1000;
  const trueSick = (prevalence / 100) * pop;
  const trueHealthy = pop - trueSick;
  const truePos = trueSick * (accuracy / 100);
  const falsePos = trueHealthy * ((100 - accuracy) / 100);
  const posterior = (truePos / (truePos + falsePos)) * 100;

  const tpDots = Math.round((posterior / 100) * 50);
  const fpDots = 50 - tpDots;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div
          className={`rounded-lg border p-3 ${
            isDark ? 'border-navy-700 bg-navy-900/80' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-slate-400">Base-Rate Prevalence</span>
            <span className="font-mono font-semibold text-ice-400">{prevalence.toFixed(1)}%</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={15}
            step={0.1}
            value={prevalence}
            onChange={(e) => setPrevalence(Number(e.target.value))}
            className="fl-slider w-full bg-navy-700"
          />
          <div className="mt-3 mb-1 flex justify-between text-xs">
            <span className="text-slate-400">Test Accuracy (Sens. & Spec.)</span>
            <span className="font-mono font-semibold text-ice-400">{accuracy.toFixed(1)}%</span>
          </div>
          <input
            type="range"
            min={85}
            max={99.9}
            step={0.1}
            value={accuracy}
            onChange={(e) => setAccuracy(Number(e.target.value))}
            className="fl-slider w-full bg-navy-700"
          />
        </div>

        <div
          className={`flex flex-col justify-between rounded-lg border p-3 font-mono ${
            isDark ? 'border-navy-700 bg-navy-950' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] text-slate-400">P(Condition | Positive)</span>
            <span className="text-2xl font-bold text-ice-400">{posterior.toFixed(1)}%</span>
          </div>
          <div className="my-2 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded border border-emerald-500/25 bg-emerald-500/10 p-2">
              <div className="text-[10px] text-emerald-300">TRUE POSITIVES</div>
              <div className="font-bold text-emerald-400">{truePos.toFixed(1)} / 1,000</div>
            </div>
            <div className="rounded border border-rose-500/25 bg-rose-500/10 p-2">
              <div className="text-[10px] text-rose-300">FALSE ALARMS</div>
              <div className="font-bold text-rose-400">{falsePos.toFixed(1)} / 1,000</div>
            </div>
          </div>
          <div className="text-[10px] text-slate-400">
            Visual proportion of ALL Positive Tests (50 icons):
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {Array.from({ length: tpDots }).map((_, i) => (
              <span key={`tp-${i}`} className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
            ))}
            {Array.from({ length: fpDots }).map((_, i) => (
              <span key={`fp-${i}`} className="h-2.5 w-2.5 rounded-sm bg-rose-500/80" />
            ))}
          </div>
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
      className={`rounded-xl border p-5 ${
        isDark
          ? 'border-navy-700/80 bg-navy-900/90 shadow-elevated'
          : 'border-slate-200 bg-white shadow-sm'
      }`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
              isDark
                ? 'border-ice-400/25 bg-ice-400/10 text-ice-400'
                : 'border-blue-200 bg-blue-50 text-blue-600'
            }`}
          >
            <Sliders className="h-4 w-4" />
          </div>
          <div>
            <h3
              className={`text-sm font-semibold tracking-tight ${
                isDark ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              Interactive Counterexample Lab
            </h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {focusPrompt}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md border border-ice-400/25 bg-ice-400/10 px-2 py-0.5 font-mono text-[10px] font-medium text-ice-400">
          <Activity className="h-3 w-3" />
          LIVE SIMULATION
        </span>
      </div>

      {simulatorId === 'calculus-tangent' && <CalculusLab isDark={isDark} />}
      {simulatorId === 'cs-callstack' && <CallStackLab isDark={isDark} />}
      {simulatorId === 'physics-inertia' && <PhysicsLab isDark={isDark} />}
      {simulatorId === 'probability-bayes' && <ProbabilityLab isDark={isDark} />}
    </div>
  );
};
