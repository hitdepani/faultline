import {
  DiagnosticOutcome,
  DiagnosticProbe,
  DomainBlueprint,
  EvaluationMetrics,
  NodeBeliefState,
  NodeStatus,
  ProbeAttempt,
  ReasoningModel,
} from '../types/faultline';

/**
 * Initialize a Bayesian prior belief state for every node in a domain DAG.
 */
export function createInitialBeliefMap(domain: DomainBlueprint): Record<string, NodeBeliefState> {
  const map: Record<string, NodeBeliefState> = {};
  for (const node of domain.nodes) {
    map[node.id] = {
      nodeId: node.id,
      pMastery: 0.5,
      status: 'unprobed',
    };
  }
  return map;
}

/**
 * Classify a learner's freeform natural-language explanation against the probe's
 * structured pedagogical misconception taxonomy using weighted keyword & semantic overlap.
 */
export function classifyFreeformReasoning(
  probe: DiagnosticProbe,
  freeformText: string
): ReasoningModel {
  const normalized = freeformText.toLowerCase().trim();
  if (!normalized) {
    return probe.reasoningModels[0];
  }

  let bestModel = probe.reasoningModels[0];
  let bestScore = -1;

  for (const model of probe.reasoningModels) {
    let score = 0;
    for (const kw of model.keywords) {
      if (normalized.includes(kw.toLowerCase())) {
        score += kw.length > 5 ? 2.5 : 1.5;
      }
    }
    const labelTokens = model.label
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 4);
    for (const token of labelTokens) {
      if (normalized.includes(token)) {
        score += 0.35;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestModel = model;
    }
  }

  return bestModel;
}

/**
 * Determine the pedagogical diagnostic outcome from the 3 signals:
 * 1) Surface answer accuracy
 * 2) Reasoning soundness
 * 3) Self-reported confidence (0..100)
 */
export function classifyDiagnosticOutcome(
  surfaceCorrect: boolean,
  reasoningSound: boolean,
  confidence: number
): DiagnosticOutcome {
  if (surfaceCorrect && reasoningSound) {
    return confidence < 45 ? 'lucky_guess' : 'true_mastery';
  }
  if (surfaceCorrect && !reasoningSound) {
    return 'fragile_mastery';
  }
  if (!surfaceCorrect && confidence >= 65) {
    return 'high_confidence_misconception';
  }
  return 'calibrated_gap';
}

/**
 * Compute Brier Score for metacognitive calibration:
 * (p_confidence - y_true_mastery)^2 where y = 1 iff BOTH surface & reasoning are sound.
 */
export function computeBrierScore(confidencePercent: number, trueMastery: boolean): number {
  const p = Math.max(0, Math.min(1, confidencePercent / 100));
  const y = trueMastery ? 1 : 0;
  return Number(((p - y) ** 2).toFixed(4));
}

/**
 * Bayesian Knowledge Tracing (BKT) + Noisy-OR Prerequisite Back-Propagation.
 */
export function propagateBeliefUpdate(
  domain: DomainBlueprint,
  currentBeliefs: Record<string, NodeBeliefState>,
  attempt: ProbeAttempt
): Record<string, NodeBeliefState> {
  const next: Record<string, NodeBeliefState> = {};
  for (const key of Object.keys(currentBeliefs)) {
    next[key] = { ...currentBeliefs[key] };
  }

  const target = next[attempt.targetNodeId];
  if (!target) return next;

  const isTrueMastery = attempt.surfaceCorrect && attempt.reasoningSound;

  if (isTrueMastery) {
    const prior = target.pMastery;
    const pSlip = 0.08;
    const pGuess = 0.15;
    const num = prior * (1 - pSlip);
    const den = num + (1 - prior) * pGuess;
    const posterior = Math.min(0.96, Math.max(0.84, num / den));

    target.pMastery = Number(posterior.toFixed(2));
    target.status = 'mastered';
    target.misconceptionCode = undefined;
    target.misconceptionName = undefined;

    const targetDef = domain.nodes.find((n) => n.id === attempt.targetNodeId);
    if (targetDef) {
      for (const prereqId of targetDef.prerequisites) {
        const prereq = next[prereqId];
        if (prereq && prereq.status !== 'fractured') {
          prereq.pMastery = Number(Math.min(0.92, prereq.pMastery + 0.18).toFixed(2));
          if (prereq.status === 'unprobed' && prereq.pMastery >= 0.68) {
            prereq.status = 'mastered';
          }
        }
      }
    }
  } else {
    const isFragile = attempt.outcome === 'fragile_mastery';
    target.pMastery = isFragile ? 0.36 : 0.18;
    target.status = isFragile ? 'fragile' : 'fractured';
    target.misconceptionCode = attempt.misconceptionCode;
    target.misconceptionName = attempt.misconceptionName;

    if (attempt.rootCauseNodeId && next[attempt.rootCauseNodeId]) {
      const rootNode = next[attempt.rootCauseNodeId];
      rootNode.pMastery = Math.min(rootNode.pMastery, 0.21);
      rootNode.status = 'fractured';
      rootNode.misconceptionCode = attempt.misconceptionCode;
      rootNode.misconceptionName = attempt.misconceptionName;
      if (attempt.rootCauseNodeId !== attempt.targetNodeId) {
        rootNode.propagatedFrom = attempt.targetNodeId;
      }

      for (const nodeDef of domain.nodes) {
        if (
          nodeDef.prerequisites.includes(attempt.rootCauseNodeId) &&
          nodeDef.id !== attempt.targetNodeId &&
          next[nodeDef.id].status !== 'fractured'
        ) {
          next[nodeDef.id].pMastery = Number(Math.min(next[nodeDef.id].pMastery, 0.42).toFixed(2));
          next[nodeDef.id].status = 'fragile';
          next[nodeDef.id].propagatedFrom = attempt.rootCauseNodeId;
        }
      }
    }
  }

  return next;
}

/**
 * Heal a fractured or fragile node (and its root cause) after passing Transfer Check.
 */
export function applyTransferRepair(
  domain: DomainBlueprint,
  currentBeliefs: Record<string, NodeBeliefState>,
  targetNodeId: string,
  rootCauseNodeId?: string
): Record<string, NodeBeliefState> {
  const next: Record<string, NodeBeliefState> = {};
  for (const key of Object.keys(currentBeliefs)) {
    next[key] = { ...currentBeliefs[key] };
  }

  const healIds = new Set<string>([targetNodeId]);
  if (rootCauseNodeId) healIds.add(rootCauseNodeId);

  for (const id of healIds) {
    if (next[id]) {
      next[id].pMastery = 0.91;
      next[id].status = 'mastered';
      next[id].repaired = true;
      next[id].misconceptionCode = undefined;
      next[id].misconceptionName = undefined;
      next[id].propagatedFrom = undefined;
    }
  }

  for (const nodeDef of domain.nodes) {
    const state = next[nodeDef.id];
    if (state.status === 'fragile' && state.propagatedFrom && healIds.has(state.propagatedFrom)) {
      const stillBrokenPrereq = nodeDef.prerequisites.some(
        (pid) => next[pid]?.status === 'fractured'
      );
      if (!stillBrokenPrereq) {
        state.pMastery = 0.62;
        state.status = 'unprobed';
        state.propagatedFrom = undefined;
      }
    }
  }

  return next;
}

/**
 * Compute aggregate pedagogical evaluation metrics for the Evaluation & Research Dashboard.
 */
export function computeEvaluationMetrics(
  attempts: ProbeAttempt[],
  allBeliefs: Record<string, NodeBeliefState>
): EvaluationMetrics {
  const totalProbes = attempts.length;
  if (totalProbes === 0) {
    return {
      totalProbes: 0,
      surfaceAccuracy: 0,
      trueMasteryRate: 0,
      illusionOfCompetenceGap: 0,
      brierScore: 0,
      ece: 0,
      rootFracturesDetected: 0,
      nodesRepaired: 0,
      transferRecoveryRate: 0,
    };
  }

  const surfaceCorrectCount = attempts.filter((a) => a.surfaceCorrect).length;
  const trueMasteryCount = attempts.filter((a) => a.surfaceCorrect && a.reasoningSound).length;
  const surfaceAccuracy = Math.round((surfaceCorrectCount / totalProbes) * 100);
  const trueMasteryRate = Math.round((trueMasteryCount / totalProbes) * 100);
  const illusionOfCompetenceGap = Math.max(0, surfaceAccuracy - trueMasteryRate);

  const brierScore = Number(
    (attempts.reduce((acc, a) => acc + a.brierScore, 0) / totalProbes).toFixed(3)
  );

  const bins = [
    attempts.filter((a) => a.confidence <= 40),
    attempts.filter((a) => a.confidence > 40 && a.confidence <= 70),
    attempts.filter((a) => a.confidence > 70),
  ];
  let eceSum = 0;
  for (const bin of bins) {
    if (bin.length === 0) continue;
    const avgConf = bin.reduce((s, a) => s + a.confidence / 100, 0) / bin.length;
    const avgAcc =
      bin.filter((a) => a.surfaceCorrect && a.reasoningSound).length / bin.length;
    eceSum += (bin.length / totalProbes) * Math.abs(avgConf - avgAcc);
  }
  const ece = Number(eceSum.toFixed(3));

  const rootFracturesDetected = attempts.filter((a) => !a.reasoningSound).length;
  const transferEligible = attempts.filter((a) => !a.reasoningSound);
  const transferPassedCount = transferEligible.filter((a) => a.transferPassed).length;
  const transferRecoveryRate =
    transferEligible.length > 0
      ? Math.round((transferPassedCount / transferEligible.length) * 100)
      : 0;

  const nodesRepaired = Object.values(allBeliefs).filter((b) => b.repaired).length;

  return {
    totalProbes,
    surfaceAccuracy,
    trueMasteryRate,
    illusionOfCompetenceGap,
    brierScore,
    ece,
    rootFracturesDetected,
    nodesRepaired,
    transferRecoveryRate,
  };
}

/**
 * Optional BYOK Live Gemini API analyzer for freeform student explanations.
 */
export async function analyzeFreeformWithGemini(
  apiKey: string,
  probe: DiagnosticProbe,
  selectedSurfaceText: string,
  freeformReasoning: string
): Promise<{ matchedModelId: string; feedback: string } | null> {
  try {
    const modelSummaries = probe.reasoningModels
      .map(
        (m) =>
          `- id="${m.id}" | sound=${m.isSound} | code=${m.misconceptionCode ?? 'NONE'} | desc="${m.label}"`
      )
      .join('\n');

    const prompt = `You are FaultLine, a cognitive misconception diagnostic engine.
Question: ${probe.surfaceContext} ${probe.surfaceQuestion}
Student's Surface Answer: ${selectedSurfaceText}
Student's Freeform Reasoning: "${freeformReasoning}"

Candidate Diagnostic Models:
${modelSummaries}

Return ONLY valid JSON with two keys:
{
  "matchedModelId": "<closest id from the list above>",
  "feedback": "<2 concise, constructive Socratic sentences addressing the exact reasoning flaw or confirming why their reasoning is sound>"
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
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
        }),
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;
    const parsed = JSON.parse(rawText);
    const valid = probe.reasoningModels.some((m) => m.id === parsed.matchedModelId);
    if (!valid || typeof parsed.feedback !== 'string') return null;
    return { matchedModelId: parsed.matchedModelId, feedback: parsed.feedback };
  } catch {
    return null;
  }
}

export function getStatusLabel(status: NodeStatus): string {
  switch (status) {
    case 'mastered':
      return 'Verified Mastery';
    case 'fragile':
      return 'Fragile Mastery';
    case 'fractured':
      return 'Root Fracture';
    default:
      return 'Unprobed';
  }
}
