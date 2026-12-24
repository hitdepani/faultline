# FaultLine — Cognitive Misconception & Prerequisite Diagnostic Engine

> **ConstructEd 2026 Submission** · *"Build beyond the right answer to construct a new educational future."*
> **Thematic Tracks:** Understand & Diagnose · Explain & Explore · Support & Empower

FaultLine exposes the **Passing-Grade Paradox** (the Illusion of Competence): students routinely earn high exam grades using memorized shortcuts while harboring broken prerequisite foundations.

Instead of stopping at "correct" or "incorrect," FaultLine evaluates **answer accuracy + reasoning soundness + confidence calibration**, back-propagates flawed explanations to their exact root-cause prerequisite on a live Bayesian skill graph, and heals gaps through interactive counterexample labs and isomorphic transfer checks.

---

## Key Features

- **5-Step Judge Guided Walkthrough:** Built-in interactive tour guiding reviewers through the educational problem, a live trap question (with 1-click *Simulate Fragile Student* mode), the root-cause skill map, the custom reasoning stress-tester, and psychometric telemetry.
- **Two-Tier Diagnostic Probes (4 STEM Domains · 12 Probes · 28 Prerequisite Nodes):**
  - Calculus & Analysis, Computer Science & Algorithms, Classical Mechanics, and Probability & Inference.
  - Supports both structured reasoning models and freeform student explanations (100% offline deterministic classifier, with optional BYOK Gemini 2.0 Flash upgrade).
- **Normal Quiz vs. FaultLine Live Toggle:** On every diagnosis, toggle between what a traditional auto-grader displays (`✓ Correct +10 pts`) and what FaultLine uncovers (`⚠ Fragile Mastery — Root Gap Traced`).
- **Domain-Agnostic Custom Reasoning Stress-Tester (`Analyze Any Problem`):** Paste *any* question, final answer, and explanation (or test built-in AP Biology, Linear Algebra, and Microeconomics presets) to run a Reasoning Integrity Audit and generate tailored Socratic stress-test probes.
- **Interactive Prerequisite DAG & Bayesian Knowledge Tracing (BKT):** Real-time posterior mastery updates, root-cause back-propagation, downstream fragility cascades, and transfer-verified node healing.
- **4 Interactive Counterexample Labs:** Secant-slope zoom microscope, recursive call-stack visualizer, frictionless inertia puck lab, and Bayesian base-rate frequency explorer.
- **Psychometric Dashboard & Study Repair Plan Export:** Tracks Surface Accuracy vs. True Verified Mastery, Illusion of Competence Gap, Brier Score, Expected Calibration Error (ECE), JSON telemetry export, and 1-click **Download Study Repair Plan (`.md`)**.

---

## Local Development & Testing

```bash
npm install
npm test        # Runs 7 diagnostic engine unit assertions
npm run dev     # Starts local Vite dev server
npm run build   # Type-checks and builds production bundle into dist/
```

## Deployment

Pre-configured for zero-config static deployment on **Netlify** (`netlify.toml`, Node 20) and **Render** (`render.yaml`).

## AI Disclosure

AI coding and ideation assistants were used during prototyping, UI architecture refinement, and test scaffolding. All core diagnostic logic (Bayesian Knowledge Tracing, prerequisite back-propagation, Brier/ECE calibration, and reasoning heuristic classification) is implemented deterministically in TypeScript and verified with automated unit tests.
