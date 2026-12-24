import assert from 'node:assert/strict';
import { DOMAINS } from '../data/domains';
import {
  applyTransferRepair,
  classifyDiagnosticOutcome,
  classifyFreeformReasoning,
  computeBrierScore,
  computeEvaluationMetrics,
  createInitialBeliefMap,
  propagateBeliefUpdate,
} from './diagnosticEngine';
import { ProbeAttempt } from '../types/faultline';

const outcomeFragile = classifyDiagnosticOutcome(true, false, 90);
assert.equal(outcomeFragile, 'fragile_mastery', 'Right answer + wrong reasoning must flag fragile_mastery');

const outcomeHyper = classifyDiagnosticOutcome(false, false, 85);
assert.equal(outcomeHyper, 'high_confidence_misconception');

assert.equal(computeBrierScore(100, true), 0, 'Perfect confident mastery has Brier 0');
assert.equal(computeBrierScore(90, false), 0.81, 'Overconfident misconception yields high Brier penalty');

const calc = DOMAINS.calculus;
const initBeliefs = createInitialBeliefMap(calc);
const fragileAttempt: ProbeAttempt = {
  id: 't1',
  timestamp: new Date().toISOString(),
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
};

const afterFault = propagateBeliefUpdate(calc, initBeliefs, fragileAttempt);
assert.equal(afterFault['calc-diff'].status, 'fragile', 'Target node should be marked fragile');
assert.equal(afterFault['calc-secant'].status, 'fractured', 'Root prerequisite must be marked fractured');
assert.equal(afterFault['calc-secant'].propagatedFrom, 'calc-diff', 'Root node tracks fault origin');

const afterRepair = applyTransferRepair(calc, afterFault, 'calc-diff', 'calc-secant');
assert.equal(afterRepair['calc-diff'].status, 'mastered');
assert.equal(afterRepair['calc-secant'].status, 'mastered');
assert.equal(afterRepair['calc-secant'].repaired, true);

const matched = classifyFreeformReasoning(
  calc.probes[0],
  'The left slope is -1 and the right slope is +1 so the two-sided limit does not exist.'
);
assert.equal(matched.isSound, true, 'Sound freeform explanation should classify as sound');

const metrics = computeEvaluationMetrics([fragileAttempt], afterFault);
assert.equal(metrics.surfaceAccuracy, 100);
assert.equal(metrics.trueMasteryRate, 0);
assert.equal(metrics.illusionOfCompetenceGap, 100);

console.log('✅ All 7 FaultLine diagnostic engine assertions passed.');
