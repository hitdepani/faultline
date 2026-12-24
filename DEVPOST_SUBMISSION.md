# FaultLine — ConstructEd 2026 Devpost Project Write-Up

**Tagline:** *Diagnose the prerequisite fracture behind a passing grade.*  
**Tracks:** App/Software Development · Machine Learning / AI Workflow  
**Thematic Alignment:** Understand & Diagnose · Explain & Explore · Support & Empower

---

## 1. Educational Problem & Significance (30%)

Modern education suffers from the **Passing-Grade Paradox (Illusion of Competence)**: high school and early undergraduate GPAs have climbed steadily while college readiness and conceptual transfer have declined. The root cause is structural — nearly every homework platform, LMS quiz, and AI homework helper evaluates only **surface answer accuracy**.

A student can score 90–100% on calculus, programming, physics, or probability assignments by pattern-matching memorized templates or prompting an LLM for the final step, while silently carrying severe prerequisite fractures:
- Answering *"No, |x - 2| + 3 is not differentiable at x = 2"* because they memorized *"absolute value is never differentiable"* rather than understanding two-sided secant convergence.
- Getting the right output (`1, 2, 3`) for a recursive function by guessing *"it loops backwards"* instead of understanding LIFO call-stack frame isolation.
- Computing $F = m(0) = 0$ on a kinematics exam while intuitively believing a moving object in frictionless space still needs a forward "impetus" force.
- Recalling *"50%"* on the classic 99%-accurate diagnostic test riddle without being able to update posteriors when base-rate prevalence shifts from 1% to 0.1%.

When these students reach upper-division courses or engineering roles, surface shortcuts collapse. **FaultLine** directly attacks this gap by shifting assessment from *"Did you get the right answer?"* to *"Is your underlying mental model sound, calibrated, and transferable?"*

---

## 2. Creativity & Originality (25%)

Instead of building another conversational AI tutor that hands out explanations (which often *deepens* the illusion of competence), FaultLine introduces a **4-stage Diagnostic & Repair Architecture**:

1. **Two-Tier Confidence-Calibrated Probes:** Every probe captures three orthogonal signals — (1) Surface Exam Answer, (2) Reasoning Justification (either structured mental-model selection or free-text natural-language explanation), and (3) Metacognitive Confidence (0–100%). This immediately distinguishes **Verified Mastery** from **Fragile Mastery (right answer, broken model)** and **High-Confidence Misconceptions (Hypercorrection Zone)**.
2. **Bayesian Prerequisite Back-Propagation (Knowledge Graph):** Each domain is modeled as a 7-node Directed Acyclic Graph (DAG) of prerequisite concepts (28 nodes total across Calculus, CS & Algorithms, Classical Mechanics, and Probability). When a misconception is detected on a higher-level node, our Bayesian Knowledge Tracing (BKT) engine traces the fault backwards along prerequisite edges to flag the **upstream root-cause node** and marks dependent downstream nodes as fragile.
3. **Interactive Counterexample Labs (Zero-Lecture Repair):** Rather than lecturing a student who holds a misconception, FaultLine launches a live, manipulable counterexample simulator tailored to that exact fracture — letting learners *watch their mental model break* in real time (e.g., zooming 12× into a sharp corner, stepping through LIFO stack frames, cutting thruster force to 0 N in frictionless space, or sliding base-rate prevalence from 1% to 0.1%).
4. **Isomorphic Transfer Verification:** A fractured node in the DAG is only healed (`P(mastery) → 91%`) once the learner passes a structurally isomorphic transfer problem in an unfamiliar surface context.

---

## 3. Solution & Prototype Quality (25%)

FaultLine is built as a production-ready, zero-backend-friction React 18 + TypeScript + Tailwind CSS application designed for instant deployment on **Netlify** or **Render**:

- **Works 100% Out of the Box (Zero Login / Zero API Key Required):** Our deterministic Bayesian Knowledge Tracing + NLP Misconception Classifier runs locally in the browser so judges and students can test every domain, simulator, and calibration metric immediately — including a **1-click "Load Judge Demo"** button that demonstrates a 100% Exam Score masking a 67% Illusion of Competence Gap.
- **Optional BYOK Live Gemini 2.0 Flash Integration:** Users can optionally supply a Gemini API key in-browser (stored only in volatile tab memory) to evaluate freeform natural-language student explanations with live Socratic feedback.
- **Precision UI/UX Craft:** Engineered in a high-contrast Deep Midnight Navy (`#060B16` / `#0A1122` / `#38BDF8`) design language with `Plus Jakarta Sans` and `JetBrains Mono` typography, strict spatial alignment, a full Dark/Light theme toggle, and zero-penalty 3-level Socratic Hint Ladders (*Support & Empower*).
- **Verified Engine Integrity:** Core Bayesian propagation, Brier score calculation, Illusion of Competence Gap metrics, freeform classification, and transfer-repair logic are backed by automated unit tests (`npm test` — 7/7 assertions passing).

---

## 4. Depth of Evaluation & Planning (20%)

FaultLine treats pedagogical measurement as a first-class product surface via a dedicated **Evaluation & Telemetry Dashboard**:

- **Live Psychometric Metrics:** Tracks **Surface Exam Score**, **True Mastery Rate**, **Illusion of Competence Gap**, **Brier Score**, **Expected Calibration Error (ECE)**, **Root Fractures Detected**, and **Transfer Recovery Rate**, plotted live on a **Metacognitive Calibration Curve** with **1-click JSON telemetry export**.
- **Planned Empirical A/B Pilot Protocol:**
  - *Design:* 4-week randomized crossover study ($N = 120$ first-year STEM undergraduates) comparing standard correctness-only homework feedback (Control) vs. FaultLine Two-Tier DAG + Counterexample Labs (Treatment).
  - *Primary Endpoints:* (1) $\ge 25\%$ improvement on delayed isomorphic transfer exams, (2) $\ge 35\%$ reduction in Illusion of Competence Gap, (3) Brier Score convergence toward $\le 0.15$, and (4) inter-rater agreement between FaultLine's back-propagated root causes and faculty diagnostic rubrics.
  - *Privacy & Pedagogical Guardrails:* Zero student PII stored server-side; all BKT inference runs client-side; Socratic hints carry zero grade penalties so students never suppress uncertainty to protect a grade.
- **Roadmap Beyond ConstructEd 2026:** LTI 1.3 integration for Canvas/Gradescope, instructor cohort heatmaps showing class-wide prerequisite bottlenecks before midterms, and open JSON ontology authoring so educators can contribute custom domain DAGs.

---

## 5. Transparent AI Disclosure

In line with ConstructEd 2026's encouraged disclosure policy: AI coding assistants were used to accelerate TypeScript scaffolding, Tailwind UI refinement, and unit test generation. All pedagogical architecture, misconception taxonomies, Bayesian propagation logic, interactive counterexample simulations, and evaluation protocols were designed, verified, and tested end-to-end by the project author.
