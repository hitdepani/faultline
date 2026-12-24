# FaultLine — Prerequisite Root-Cause & Misconception Diagnostic Engine

> **ConstructEd 2026 Submission** · *Build beyond the right answer to construct a new educational future.*

FaultLine diagnoses the **Passing-Grade Paradox (Illusion of Competence)** — exposing broken prerequisite mental models hiding behind correct exam answers. Instead of grading only *whether* a student got the right answer, FaultLine evaluates **how** they reasoned, **how calibrated** their confidence is, **which upstream prerequisite fractured**, and **whether they can transfer repaired understanding to a novel context**.

## Key Capabilities

1. **Two-Tier Confidence-Calibrated Diagnostic Probes** (*Understand & Diagnose*)
   - Evaluates **Surface Answer** (what traditional grading sees), **Mental Model / Freeform Reasoning** (classified via deterministic NLP + optional BYOK Gemini 2.0 Flash), and **Metacognitive Confidence (0–100%)**.
   - Explicitly separates **Verified Mastery**, **Fragile Mastery (Illusion of Competence)**, **High-Confidence Misconceptions (Hypercorrection Zone)**, and **Calibrated Gaps**.
2. **Live Bayesian Prerequisite Knowledge Graph (DAG)** (*Understand & Diagnose*)
   - 4 complete STEM domains (**Calculus & Analysis**, **Computer Science & Algorithms**, **Classical Mechanics**, **Probability & Inference**) spanning **28 interconnected prerequisite nodes** and **12 multi-tier probes**.
   - Runs **Bayesian Knowledge Tracing (BKT)** with **Prerequisite Fault Back-Propagation** to localize the upstream root-cause concept causing downstream failure.
3. **Interactive Counterexample Labs** (*Explain & Explore*)
   - 4 real-time, manipulable simulations (Calculus Secant-to-Tangent Microscope, CS Call-Stack LIFO Frame Visualizer, Deep-Space Inertia & $F=ma$ Simulator, and Natural-Frequency Bayes Lab) that let learners watch their broken mental model fail directly — followed by an **Isomorphic Transfer Check** that heals the node in the DAG.
4. **Socratic Support & Pedagogical Evaluation Dashboard** (*Support & Empower*)
   - Zero-penalty 3-level **Socratic Hint Ladder** (Guiding Question → Structural Analogy → Minimal Counterexample).
   - Live **Illusion of Competence Gap**, **Brier Score**, **Expected Calibration Error (ECE)**, **Calibration Curve**, and **1-click JSON Telemetry Export**.

## Quick Start

```bash
npm install
npm test        # Runs 7 automated Bayesian & diagnostic engine assertions
npm run dev     # Starts local dev server
npm run build   # Builds production bundle into dist/
```

## One-Click Deployment (Netlify or Render)

- **Netlify**: Connect this GitHub repository in Netlify — `netlify.toml` is pre-configured (`npm run build` → `dist`, SPA redirect enabled).
- **Render**: Create a new Static Site / Blueprint from this repository — `render.yaml` is pre-configured (`npm install && npm run build` → `./dist`, SPA rewrite enabled).

## Tech Stack

- **Frontend**: React 18, TypeScript (strict), Vite, Tailwind CSS, Lucide Icons
- **Diagnostic Engine**: Deterministic Bayesian Knowledge Tracing (BKT), Noisy-OR prerequisite back-propagation, Brier & ECE calibration evaluator, plus optional BYOK Gemini 2.0 Flash live reasoning analysis.
- **Design System**: Precision Deep Midnight Navy (`#060B16` / `#0A1122` / `#38BDF8`) with `Plus Jakarta Sans` + `JetBrains Mono` typography and full Dark/Light mode support.
