# CLT Panel Properties Calculator — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development or executing-plans to implement task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert Excel calculator to TypeScript/React web app with OOP architecture, preserving every formula cell-by-cell.

**Architecture:** Model interfaces → Validator (guards) → Services (formula translation) → React Components (UI). Two parallel calculation services (ShearAnalogyCalculator, GammaCalculator) called by PanelProperties orchestrator. Results displayed based on selected method.

**Tech Stack:** Vite 5 + React 18 + TypeScript 5 + Bootstrap 5 (CSS only).

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/vite-env.d.ts`
- Create: `src/main.tsx`

- [ ] **Step 1: Create package.json**
- [ ] **Step 2: Create tsconfig.json**
- [ ] **Step 3: Create vite.config.ts**
- [ ] **Step 4: Create index.html**
- [ ] **Step 5: Create src/main.tsx & src/vite-env.d.ts**
- [ ] **Step 6: npm install**
- [ ] **Step 7: Verify with tsc --noEmit**

---

### Task 2: Models — CLTLayerType, CLTLayupType, PanelPropertiesType

**Files:**
- Create: `src/models/CLTLayerType.ts`
- Create: `src/models/CLTLayupType.ts`
- Create: `src/models/PanelPropertiesType.ts`

- [ ] **Step 1: Create CLTLayerType.ts** — interface with grade, thickness, orientation
- [ ] **Step 2: Create CLTLayupType.ts** — analyticalMethod union, layers array, length, effectiveWidth
- [ ] **Step 3: Create PanelPropertiesType.ts** — all output fields: sectionProperties[], shearAnalogyStiffness[], shearAnalogyEIeff, gammaEffectiveLayers[], gammaEIeff, selectedMethod, effectiveBendingStiffness

---

### Task 3: Constants & Utils

**Files:**
- Create: `src/utils/constants.ts`

- [ ] **Step 1: Define GradeTable map** — hardcoded from P8:T9
- [ ] **Step 2: Define EXTERNAL_REF constants** — CH53=0, CH89=0, CJ25=0, CG_COLUMNS="", Units labels
- [ ] **Step 3: Define max layers per method** — GAMMA_MAX=5, SA_MAX=9, GAMMA_MIN=3, SA_MIN=3

---

### Task 4: Validator — LayupValidator

**Files:**
- Create: `src/validators/LayupValidator.ts`

- [ ] **Step 1: Implement validate(layup): string[]**
  - Gamma: 3 or 5 layers only
  - Shear Analogy: 3, 5, 7, or 9 layers
  - SA: symmetric layup check (palindromic orientations)
  - All layers: thickness > 0, valid grade
  - At least 1 layer

---

### Task 5: Service — Section Properties (shared helper)

Since both calculators need section properties, extract as static method or shared module.

**Files:**
- Create: `src/services/SectionProperties.ts`

- [ ] **Step 1: compute(layup): SectionProperty[]** — translates AA40:AF46 for all 7 slots
  - t[i] = (totalLayers >= i+1) ? layers[i].thickness : 0
  - y[i] = cumulative sum from bottom + t[i]/2
  - theta[i] from layer orientation
  - E_xx[i] = VLOOKUP logic (0° → E, 90° → 0)
  - h[i] = ABS(y[i] - CH53/CH89) → CH53=0, CH89=0 → h[i] = y[i]
  - G[i] = VLOOKUP for G or G_90 based on orientation

---

### Task 6: Service — ShearAnalogyCalculator

**Files:**
- Create: `src/services/ShearAnalogyCalculator.ts`

- [ ] **Step 1: calc(layup, sectionProps): ShearAnalogyResult**
  - AA52..AF58: localInertia = beff * t³/12, steinerTerm = t * beff * h², EI = (local+steiner)*E
  - AF59: SUM(EI[0..6]) — since AA15 is 0 (empty cell), always take SUM branch
  - Return total EIeff + per-layer values

---

### Task 7: Service — GammaCalculator

**Files:**
- Create: `src/services/GammaCalculator.ts`

- [ ] **Step 1: calc(layup, sectionProps): GammaResult**
  - Setup: effectiveLayers = totalLayers, beff, Lref = length * 1000
  - Per-row (5 rows): map section properties to d1/d1,2/d2/d2,3/d3
  - AD: bi/di,i+1 ratio per row's formula
  - AE: area = beff * di or "-"
  - AF: rolling shear modulus
  - AH: gamma factor g = 1/(1+PI²*E*d/(b/d*GR*Lref²)) or 1 or "-"
  - a2 (AJ76): weighted centroid with gamma reduction (compute first!)
  - a1 (AJ74): (t1/2+t2+t3/2) - a2
  - a3 (AJ78): (t3/2+t4+t5/2) + a2
  - AK: beff*di³/12
  - AL: beff*di*ai²
  - AM: (AK + g*AL) * E
  - AM79: SUM(AM[0..4], treating "-" as 0)
  - **Critical**: Compute a2 BEFORE a1 and a3 (Excel forward-reference)

---

### Task 8: Service — PanelProperties Orchestrator

**Files:**
- Create: `src/services/PanelProperties.ts`

- [ ] **Step 1: calculate(layup): PanelPropertiesType**
  - Run validator, throw if errors
  - Compute section properties
  - Compute Shear Analogy (always)
  - Compute Gamma (always)
  - Package into PanelPropertiesType
  - Set effectiveBendingStiffness based on selectedMethod

---

### Task 9: UI Components — InputForm, LayerEditor, ResultPanel

**Files:**
- Create: `src/components/LayerEditor.tsx`
- Create: `src/components/InputForm.tsx`
- Create: `src/components/ResultPanel.tsx`
- Create: `src/App.tsx`
- Create: `src/index.css`

- [ ] **Step 1: LayerEditor** — list of layer rows, each with thickness/orientation/grade inputs, add/remove buttons, respects method layer limits
- [ ] **Step 2: InputForm** — grade dropdown, length input, beff input, method radio, LayerEditor, Calculate button, error display
- [ ] **Step 3: ResultPanel** — table display of active method's output (Gamma or SA), shows per-layer + total
- [ ] **Step 4: App.tsx** — state management, call PanelProperties on Calculate, pass to ResultPanel

---

### Task 10: Verification

- [ ] **Step 1: Run `npm run test`** — all tests pass
- [ ] **Step 2: Run `npx tsc --noEmit`** — no type errors
- [ ] **Step 3: Manual test with sample input** — MGP10, 5 layers×35mm, 5m → SA=2,122,312,500,000 Gamma=389,055,847,694.8154
