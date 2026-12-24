# FaultLine — Build Beyond the Right Answer

**Tagline:** Exposing fragile mastery behind correct answers, tracing root-cause prerequisite fractures, and repairing understanding through interactive counterexamples.

**Tracks:** App/Software Development · Understand & Diagnose · Explain & Explore · Support & Empower  
**GitHub Repository:** https://github.com/hitdepani/faultline  
**Live Prototype:** *(Add your live Netlify URL from `faultlinelive` once auto-deploy finishes)*

---

## 1. The Educational Problem & Inspiration

Across secondary and early university STEM education, we face the **Passing-Grade Paradox**: student GPAs have remained steady or climbed over the last decade, yet college readiness and transfer performance in Calculus, Computer Science, Physics, and Statistics continue to decline.

Why? Because almost every digital homework platform, LMS quiz, and AI homework helper grades **only the final answer**. When a student selects *"No, `f(x) = |x - 2|` is not differentiable at `x = 2`"* because they wrongly believe *"absolute value graphs have a hole and are discontinuous there,"* a traditional quiz awards **100% credit** and advances them to the next unit.

Cognitive science calls this the **Illusion of Competence** (*fragile mastery*). A student looks proficient on paper while carrying silent prerequisite fractures that collapse the moment they encounter a novel transfer problem.

**FaultLine** was built directly around ConstructEd 2026's mission: *build beyond the right answer.*

---

## 2. What FaultLine Does

FaultLine replaces right/wrong quizzing with a four-stage cognitive diagnostic loop, wrapped in a calm, editorial light-mode interface designed for focus and clarity:

1. **Two-Tier Diagnostic Probes + Confidence Calibration**  
   Across **4 STEM domains** (Calculus & Analysis, Computer Science & Algorithms, Classical Mechanics, Probability & Inference), **28 prerequisite DAG nodes**, and **12 curated trap probes**, students submit:
   - Their final answer (what traditional exams grade)
   - Their reasoning (*"Why?"* — via structured misconception models or freeform natural language)
   - Their self-reported confidence (`10%–100%`)

2. **Normal Quiz vs. FaultLine Live Comparison**  
   After every attempt, learners and judges can toggle between **"What a Normal Quiz Shows"** (`✓ Correct! +10 pts`) and **"What FaultLine Reveals"** (misconception code, root-cause prerequisite node, Brier calibration penalty, and cognitive explanation). Every probe also includes a 1-click **"Demo: Simulate Fragile Student"** button so reviewers can observe fragile mastery in seconds.

3. **Bayesian Knowledge Tracing (BKT) & Root-Cause Back-Propagation**  
   When a student's reasoning fails—even behind a correct surface answer—FaultLine's deterministic BKT engine updates posterior mastery probabilities, **back-propagates fault probability to the exact upstream root-cause prerequisite** on an interactive SVG Skill Map, and flags downstream dependent concepts as fragile.

4. **Interactive Counterexample Labs & Isomorphic Transfer Repair**  
   Instead of dumping textbook paragraphs or spoiling answers, FaultLine offers a 3-level **Socratic Guidance Ladder** and **4 interactive visual counterexample labs** (Secant-Slope Zoom Microscope, Recursive Call-Stack Stepper, Frictionless Inertia Puck Lab, and Bayesian Base-Rate Explorer). A fractured concept node only heals on the Skill Map once the learner passes an **isomorphic transfer check**—a structurally identical problem in a fresh context.

5. **Domain-Agnostic Custom Reasoning Stress-Tester (`Analyze Any Problem`)**  
   To prove FaultLine generalizes beyond its 4 built-in STEM domains, any student or judge can paste *any* question, answer, and explanation (or click preloaded samples in **AP Biology**, **Linear Algebra**, and **Microeconomics**) to run a live **Reasoning Integrity Audit**. FaultLine scores shortcut/memorization risk (`0–100`), flags surface heuristics vs. causal mechanisms, and generates 3 tailored Socratic stress-test probes.

6. **Psychometric Telemetry & Personalized Study Repair Plan**  
   The Results dashboard quantifies the **Illusion of Competence Gap** (`Traditional Exam Score − True Verified Mastery`), **Brier Score**, **Expected Calibration Error (ECE)**, and **Transfer Recovery Rate**. Learners can export full session telemetry as `.json` or download a ready-to-use **Personalized Study Repair Plan (`.md`)** listing every detected misconception, root prerequisite, and core conceptual invariant.

---

## 3. How to Test FaultLine in 60 Seconds (Judge Walkthrough)

We built an interactive **5-Step Judge Walkthrough** bar directly into the top of the app:
1. **The Problem:** Toggle the hero's *Traditional LMS Quiz vs. FaultLine Diagnosis* card to see the Passing-Grade Paradox live.
2. **Try a Trap Question:** Click **Demo: Simulate Fragile Student** on the Calculus Sharp Corner probe to trigger *Fragile Mastery* (`M-CALC-02`), then toggle *Normal Quiz vs. FaultLine* and manipulate the Secant Zoom Lab.
3. **Inspect Skill Map:** Open the Prerequisite DAG to see how one flawed justification back-propagated to *Secant Slopes & Limit Definition*.
4. **Test Any Question:** Open **Analyze Any Problem** and run the AP Biology or Linear Algebra reasoning audit (or type your own).
5. **Impact & Study Plan:** Open **Results** to inspect the Illusion of Competence Gap and download your `.md` Study Repair Plan.

---

## 4. Architecture & Technical Implementation

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, custom interactive SVG DAG & physics/math simulations.
- **Offline-First Deterministic Engine (`src/engine/diagnosticEngine.ts`):**
  - Bayesian Knowledge Tracing (BKT) posterior updates (`pSlip = 0.08`, `pGuess = 0.15`)
  - Prerequisite graph fault back-propagation and downstream fragility cascading
  - Weighted keyword + token-overlap freeform misconception classifier
  - Brier Score & 3-bin Expected Calibration Error (ECE)
  - Automated unit test suite (`src/engine/diagnosticEngine.test.ts` — 7/7 assertions passing)
- **Optional BYOK Live AI Upgrade:** Works 100% offline with zero API keys required. Users who optionally enter a Google AI Studio key (stored in browser memory only) unlock live **Gemini 2.0 Flash** freeform reasoning evaluation and custom Socratic probe generation, with automatic fallback to the deterministic engine.

---

## 5. Evaluation Plan & Future Roadmap

- **Classroom Pilot Protocol:** A/B test two cohorts of introductory Calculus and CS1 students—Control (standard answer-only homework) vs. Treatment (FaultLine two-tier probes + counterexample repair)—measuring delayed transfer exam scores (+7 days), Illusion of Competence Gap reduction, and Brier calibration improvement.
- **Next Milestones:**
  - Teacher cohort heatmap showing class-wide root prerequisite fractures before midterm exams.
  - LMS LTI 1.3 integration (Canvas, Moodle, Google Classroom) so instructors can embed FaultLine probes directly into existing assignments.
  - Community-contributed JSON prerequisite graphs for AP Chemistry, Organic Chemistry, and Introductory Macroeconomics.

---

## 6. AI Usage Disclosure

In accordance with ConstructEd 2026 guidelines, AI coding assistants were used during ideation, TypeScript scaffolding, UI/UX editorial refactoring, and test generation. All diagnostic algorithms, Bayesian update math, misconception taxonomies, and interactive counterexample simulations were reviewed, tested (`npm test`), and verified end-to-end.
