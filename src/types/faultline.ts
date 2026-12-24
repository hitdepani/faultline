export type DomainId = 'calculus' | 'cs' | 'physics' | 'probability';

export type NodeStatus = 'unprobed' | 'mastered' | 'fragile' | 'fractured';

export type DiagnosticOutcome =
  | 'true_mastery'
  | 'fragile_mastery' // Right answer, wrong reasoning (Illusion of Competence!)
  | 'lucky_guess' // Right answer, low confidence or weak reasoning
  | 'high_confidence_misconception' // Wrong answer + high confidence (Hypercorrection zone)
  | 'calibrated_gap'; // Wrong answer + low confidence (Honest gap)

export type SimulatorId =
  | 'calculus-tangent'
  | 'cs-callstack'
  | 'physics-inertia'
  | 'probability-bayes';

export interface ConceptNode {
  id: string;
  label: string;
  shortLabel: string;
  level: 0 | 1 | 2 | 3;
  x: number; // Percentage 0..100 for responsive SVG DAG
  y: number; // Percentage 0..100
  prerequisites: string[];
  summary: string;
  keyInvariant: string;
}

export interface ReasoningModel {
  id: string;
  label: string;
  isSound: boolean;
  misconceptionCode?: string;
  misconceptionName?: string;
  rootCauseNodeId?: string;
  explanation: string;
  keywords: string[];
}

export interface TransferCheck {
  prompt: string;
  options: { id: string; text: string; isCorrect: boolean }[];
  explanation: string;
}

export interface DiagnosticProbe {
  id: string;
  domainId: DomainId;
  targetNodeId: string;
  title: string;
  difficulty: 'Foundational' | 'Intermediate' | 'Transfer';
  surfaceContext: string;
  surfaceQuestion: string;
  surfaceOptions: { id: string; text: string; isCorrect: boolean }[];
  reasoningPrompt: string;
  reasoningModels: ReasoningModel[];
  socraticHints: {
    level: 1 | 2 | 3;
    title: string;
    prompt: string;
  }[];
  simulatorId: SimulatorId;
  simulatorFocus: string;
  transferCheck: TransferCheck;
}

export interface DomainBlueprint {
  id: DomainId;
  name: string;
  shortName: string;
  tagline: string;
  courseContext: string;
  nodes: ConceptNode[];
  probes: DiagnosticProbe[];
}

export interface NodeBeliefState {
  nodeId: string;
  pMastery: number; // Bayesian mastery probability 0.05..0.98
  status: NodeStatus;
  misconceptionCode?: string;
  misconceptionName?: string;
  propagatedFrom?: string;
  repaired?: boolean;
}

export interface ProbeAttempt {
  id: string;
  timestamp: string;
  domainId: DomainId;
  probeId: string;
  targetNodeId: string;
  surfaceCorrect: boolean;
  reasoningSound: boolean;
  confidence: number; // 0..100
  selectedOptionId: string;
  selectedReasoningId: string;
  freeformReasoning?: string;
  outcome: DiagnosticOutcome;
  misconceptionCode?: string;
  misconceptionName?: string;
  rootCauseNodeId?: string;
  hintsUsed: number;
  transferPassed?: boolean;
  brierScore: number;
  analysisSource: 'deterministic_bkt' | 'live_llm';
  aiFeedback?: string;
}

export interface EvaluationMetrics {
  totalProbes: number;
  surfaceAccuracy: number; // Traditional GPA / exam score %
  trueMasteryRate: number; // Actual sound-reasoning mastery %
  illusionOfCompetenceGap: number; // surfaceAccuracy - trueMasteryRate
  brierScore: number; // Lower is better (0.000 = perfect calibration)
  ece: number; // Expected Calibration Error
  rootFracturesDetected: number;
  nodesRepaired: number;
  transferRecoveryRate: number;
}
