# CLT Panel Properties Calculator — Technical Documentation

> **Source workbook:** `floor-panel-properties(2).xlsx` (single sheet: "Panel Properties")
> **Engineering standards:** proHolz Volume 1, Sections 4.1.3 (Shear Analogy) and 4.2 (Gamma Method)

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Data Flow](#2-data-flow)
3. [Class Relationships](#3-class-relationships)
4. [Calculation Flow](#4-calculation-flow)
5. [Inputs and Constants](#5-inputs-and-constants)
6. [Section Properties (Level 1)](#6-section-properties-level-1)
7. [Shear Analogy Method (Level 2-3)](#7-shear-analogy-method-level-2-3)
8. [Gamma Method (Level 4-5)](#8-gamma-method-level-4-5)
9. [Formula Dependency Chain](#9-formula-dependency-chain)
10. [Validation Rules](#10-validation-rules)
11. [Service Responsibilities](#11-service-responsibilities)
12. [Workbook-Specific Behaviors](#12-workbook-specific-behaviors)
13. [Testing and Verification](#13-testing-and-verification)

---

## 1. Architecture Overview

```mermaid
graph TB
    subgraph "Layer 1: Models"
        CLT["CLTLayerType"]
        CL["CLTLayupType\n(AnalyticalMethod, layers[])"]
        PPT["PanelPropertiesType\n(all output fields)"]
    end

    subgraph "Layer 2: Validation"
        LV["LayupValidator"]
    end

    subgraph "Layer 3: Services"
        SP["SectionProperties\n(shared calc)"]
        SAC["ShearAnalogyCalculator"]
        GC["GammaCalculator"]
        PO["PanelProperties\n(orchestrator)"]
    end

    subgraph "Layer 4: UI"
        APP["App.tsx"]
        IF["InputForm"]
        LE["LayerEditor"]
        RP["ResultPanel"]
    end

    PO --> LV
    PO --> SP
    PO --> SAC
    PO --> GC
    APP --> PO
    APP --> IF
    IF --> LE
    APP --> RP
```

### Directory Structure

```
src/
 ├── models/
 │    ├── CLTLayerType.ts           — Single CLT layer (grade, thickness, orientation)
 │    ├── CLTLayupType.ts           — Complete layup (method, length, beff, layers[])
 │    └── PanelPropertiesType.ts    — All output interfaces
 ├── services/
 │    ├── SectionProperties.ts      — Shared: computes AA40:AF46 per layer
 │    ├── ShearAnalogyCalculator.ts — Shear Analogy: Z52:AF58 → AF59
 │    ├── GammaCalculator.ts        — Gamma Method: Z74:AM78 → AM79
 │    └── PanelProperties.ts        — Orchestrator: validate → compute → package
 ├── validators/
 │    └── LayupValidator.ts         — Input validation rules
 ├── components/
 │    ├── InputForm.tsx             — User input form
 │    ├── LayerEditor.tsx           — Dynamic layer list
 │    └── ResultPanel.tsx           — Output display
 └── utils/
      └── constants.ts              — Grade table, external refs, units
```

### Responsibility Summary

| Class | Responsibility |
|-------|---------------|
| `CLTLayerType` | Defines the shape of a single layer: grade, thickness, orientation |
| `CLTLayupType` | Groups layers with a chosen analytical method |
| `PanelPropertiesType` | Typed container for every calculated output value |
| `LayupValidator` | Guards input integrity before calculation runs |
| `SectionProperties` | Computes shared section properties (tᵢ, yᵢ, Eᵢ, hᵢ, Gᵢ) |
| `ShearAnalogyCalculator` | Implements Shear Analogy formulas per proHolz §4.1.3 |
| `GammaCalculator` | Implements Gamma Method formulas per proHolz §4.2 |
| `PanelProperties` | Orchestrates the full calculation pipeline |
| `InputForm` | Collects user input with state management |
| `LayerEditor` | Dynamic add/remove of layers with validation-aware max |
| `ResultPanel` | Conditionally renders SA or Gamma output tables |

---

## 2. Data Flow

```mermaid
flowchart LR
    U[User Input] --> V[LayupValidator]
    V -->|errors| E[Error Display]
    V -->|valid| SP[SectionProperties.compute]
    SP --> SA[ShearAnalogyCalculator.calc]
    SP --> GM[GammaCalculator.calc]
    SA --> PO[PanelProperties\npackage result]
    GM --> PO
    PO --> RP[ResultPanel]
    PO -->|selectedMethod| COND{Which method?}
    COND -->|Shear Analogy| SA_TABLE[Shear Analogy Table]
    COND -->|Gamma| G_TABLE[Gamma Table]
```

### Flow Steps

1. **User** fills out the input form (grade, length, beff, layers, method)
2. **LayupValidator** checks the input against business rules (§10)
3. If valid, **SectionProperties** computes shared section properties for all 7 layer slots
4. **ShearAnalogyCalculator** runs (always — both methods are computed)
5. **GammaCalculator** runs (always — both methods are computed)
6. **PanelProperties** selects the active result based on the user's method choice
7. **ResultPanel** renders only the active method's output table

---

## 3. Class Relationships

```mermaid
classDiagram
    class CLTLayerType {
        +string grade
        +number thickness
        +number orientation
    }

    class CLTLayupType {
        +AnalyticalMethod analyticalMethod
        +number length
        +number effectiveWidth
        +CLTLayerType[] layers
    }

    class PanelPropertiesType {
        +string grade
        +number totalLayers
        +number length
        +number beff
        +AnalyticalMethod selectedMethod
        +SectionProperty[] sectionProperties
        +ShearAnalogyStiffness[] shearAnalogyStiffness
        +number shearAnalogyEIeff
        +GammaEffectiveLayer[] gammaEffectiveLayers
        +number gammaEIeff
        +number effectiveBendingStiffness
    }

    class LayupValidator {
        +validate(CLTLayupType) string[]
        -checkSymmetric(number[]) boolean
    }

    class SectionProperties {
        +compute(CLTLayupType) SectionProperty[]
    }

    class ShearAnalogyCalculator {
        +calc(CLTLayupType, SectionProperty[]) ShearAnalogyResult
    }

    class GammaCalculator {
        +calc(CLTLayupType, SectionProperty[]) GammaResult
        -getLayerLabel() string
        -calcRatioBD() number|string
        -calcArea() number|string
        -calcShearModulusGR() number|string
        -calcGammaFactor() number|string
        -calcA2() number
        -calcA1() number|string
        -calcA3() number|string
    }

    class PanelProperties {
        -LayupValidator validator
        +calculate(CLTLayupType) PanelPropertiesType
    }

    PanelProperties --> LayupValidator
    PanelProperties --> SectionProperties
    PanelProperties --> ShearAnalogyCalculator
    PanelProperties --> GammaCalculator
```

---

## 4. Calculation Flow

```mermaid
flowchart TD
    START([Start]) --> INPUT[Collect user input]
    INPUT --> VALIDATE[LayupValidator.validate]
    VALIDATE -->|fails| ERROR[Return errors]
    VALIDATE -->|passes| SP[SectionProperties.compute]

    SP --> SP_DETAIL["For each of 7 slots T1-T7:\nt_i = thickness (or 0)\ny_i = cumulative sum + t_i/2\nE_i = VLOOKUP from grade table\nh_i = |y_i - CH_ref|\nG_i = VLOOKUP G or G_90"]

    SP_DETAIL --> SA[ShearAnalogyCalculator.calc]

    SA --> SA_DETAIL["For each layer i:\nAA = beff * t_i^3 / 12\nAC = t_i * beff * h_i^2\nAE = E_i\nAF = (AA + AC) * AE\n\nTotal = SUM(AF52..AF58)"]

    SA_DETAIL --> GM[GammaCalculator.calc]

    GM --> GM_DETAIL["Setup: Lref = length*1000\n\nFor 5 rows T1-T5:\n• Map section properties\n• Compute b/d ratio (AD)\n• Compute area (AE)\n• Compute GR (AF)\n• Compute gamma factor gi (AH)\n\nCompute a2 (AJ76) ← FIRST\nCompute a1 (AJ74) = geometry - a2\nCompute a3 (AJ78) = geometry + a2\n\nAK = beff * t^3 / 12\nAL = beff * t * a^2\nAM = (AK + gi*AL) * E\n\nTotal = SUM(AM74..AM78)"]

    GM_DETAIL --> PACKAGE[Package PanelPropertiesType]
    PACKAGE --> SELECT{Selected method?}
    SELECT -->|SA| SA_RESULT[effectiveBendingStiffness = shearAnalogyEIeff]
    SELECT -->|Gamma| G_RESULT[effectiveBendingStiffness = gammaEIeff]
    SA_RESULT --> DONE([Return result])
    G_RESULT --> DONE
```

---

## 5. Inputs and Constants

### 5.1 User Inputs

These are the primary inputs collected from the user interface. They map directly to cells in the Excel workbook:

| Input | Symbol | Excel Cell | Description | Default |
|-------|--------|------------|-------------|---------|
| Grade | — | B9 | Timber grade (e.g., MGP10, MGP12) | MGP10 |
| Total layers | n | D9 | Number of CLT layers | 5 |
| Thickness per layer | tᵢ | F9 | Thickness of each layer (mm) | 35 |
| Length | L | H9 | Panel length (m) | 5 |
| Effective width | b<sub>eff</sub> | D18 | Effective width for bending calculation (mm) | 1000 |
| Analytical method | — | P16/P17 | Shear Analogy or Gamma | Shear Analogy |

### 5.2 Grade Table (Excel P8:T9)

Hardcoded in `src/utils/constants.ts`. This table stores the engineering properties for each timber grade.

```typescript
const GRADE_TABLE: Record<string, { E: number; E_90: number; G: number; G_90: number }> = {
  MGP10: { E: 1100, E_90: 110, G: 687.5, G_90: 62.5 },
  MGP12: { E: 1100, E_90: 110, G: 687.5, G_90: 62.5 },
};
```

| Variable | Meaning | Unit |
|----------|---------|------|
| E | Modulus of elasticity parallel to grain | MPa |
| E_90 | Modulus of elasticity perpendicular to grain | MPa |
| G | Shear modulus parallel to grain | MPa |
| G_90 | Rolling shear modulus (perpendicular to grain) | MPa |

### 5.3 Broken External References

The Excel workbook references cells that do not exist or are empty within the workbook. These are evaluated according to Excel's rules:

| Reference | Resolves To | Context | Rationale |
|-----------|-------------|---------|-----------|
| CH53 | `0` | Used in `ABS(AB40 - CH53)` for hᵢ calculation | Empty cell → 0 in arithmetic context |
| CH89 | `0` | Used in `ABS(AB42 - CH89)` for hᵢ calculation | Empty cell → 0 in arithmetic context |
| CJ25 | `0` | Used in AC46 orientation | Empty cell → 0 |
| CG74..CG78 | `""` | Used in `OR(CG="-",...)` guard | Empty cell → `""` ≠ `"-"`, guard passes |
| AA15 | `0` | Used in `IF(AA15=1,...)` branch selector | Empty cell → 0, never takes first branch |
| AA71..AA74 | Various | Referenced by gamma formulas but short-circuited | Not reached due to `-` guards |
| `[1]Units Converter` | `"mm"`, `"MPa"` etc. | Display-only unit labels | Not calculation values |

### 5.4 Method Constraints

```typescript
const METHOD_CONSTRAINTS = {
  Gamma: { min: 3, max: 5 },
  'Shear Analogy': { min: 3, max: 9 },
};
```

| Method | Min Layers | Max Layers |
|--------|-----------|------------|
| Gamma | 3 | 5 |
| Shear Analogy | 3 | 9 |

These constraints come from the engineering methods:
- **Gamma method** uses the gamma coupling factor (g) approach, which is defined for 3 or 5-layer CLT panels in proHolz Vol1 Section 4.2.
- **Shear Analogy** models the CLT as a mechanical analog with shear connections between layers. It supports 3, 5, 7, and 9 layers per proHolz Vol1 Section 4.1.3.

---

## 6. Section Properties (Level 1)

**Excel range:** Z40:AF46 (rows 40-46, columns Z-AF)
**TypeScript:** `SectionProperties.compute()` in `src/services/SectionProperties.ts`

These are shared intermediate calculations used by both the Shear Analogy and Gamma methods. They compute the geometric and material properties of each layer position (T1 through T7).

### 6.1 Thickness tᵢ (Excel cell AA40:AA46)

**Purpose:** Determine the thickness of each layer slot. Layer slots beyond the actual layer count are set to zero.

**Excel formula:** `=IF(D9>=i, F9, 0)`

**TypeScript equivalent:**
```typescript
t[i] = i < layers.length ? layers[i].thickness : 0;
```

**Variables:**
| Variable | Source | Description |
|----------|--------|-------------|
| tᵢ | AA(40+i) | Thickness of layer i (mm). 0 if layer doesn't exist. |
| i | — | Layer index (0-based, T1=0..T7=6) |
| D9 | User input | Total layer count |
| F9 | User input | Thickness per layer |

**Used by:** Subsequent section properties and all downstream calculations.

### 6.2 Centroid Position yᵢ (Excel AB40:AB46)

**Purpose:** Compute the distance from the bottom of the CLT cross-section to the centroid of each layer.

**Excel formula:** `=IF(OR(AA=0, AA=""), 0, SUM(AA:AA46) + AA/2)`

**TypeScript equivalent:**
```typescript
centroidY = sum(t[i]..t[6]) + t[i] / 2;
```

The formula sums all thicknesses from the current layer position to the bottom (including the current layer), then subtracts half the current layer's thickness to find the centroid. This effectively measures from the bottom of the cross-section.

**Variables:**
| Variable | Source | Description |
|----------|--------|-------------|
| yᵢ | AB(40+i) | Distance from bottom of section to layer centroid (mm) |
| SUM(AA:AA46) | — | Cumulative thickness from layer i through all lower layers |

**Example (5×35mm):**
```
T1 (top):    y = 35+35+35+35+35 + 35/2 = 192.5 mm
T2:          y = 35+35+35+35   + 35/2 = 157.5 mm
T3:          y = 35+35+35      + 35/2 = 122.5 mm
T4:          y = 35+35         + 35/2 =  87.5 mm
T5 (bottom): y = 35            + 35/2 =  52.5 mm
```

**Used by:** Distance hᵢ calculation (AE column).

### 6.3 Orientation θᵢ (Excel AC40:AC46)

**Purpose:** Store the layer orientation (0° or 90°) to determine which modulus values apply.

**Excel:** Direct cell value from user input.

**TypeScript equivalent:**
```typescript
orientation = layers[i].orientation;
```

**Used by:** Modulus Eᵢ and shear modulus Gᵢ lookups.

### 6.4 Modulus of Elasticity Eᵢ,XX (Excel AD40:AD46)

**Purpose:** Determine the effective modulus of elasticity in the XX (bending) direction. Only layers oriented at 0° (parallel to grain) contribute. Layers at 90° have E = 0 in the XX direction.

**Excel formula:** `=IF(AND(AC=0, AA>0), VLOOKUP($B$9, $P$8:$Q$9, 2, FALSE), 0)`

**TypeScript equivalent:**
```typescript
let modulusE = 0;
if (orientation === 0 && thickness > 0) {
  const gradeData = GRADE_TABLE[layers[i].grade];
  if (gradeData) modulusE = gradeData.E;
}
```

**Variables:**
| Variable | Source | Description |
|----------|--------|-------------|
| Eᵢ,XX | AD(40+i) | Modulus of elasticity in XX direction (MPa) |
| AC | AC(40+i) | Layer orientation |
| VLOOKUP | P8:Q9 | Grade table lookup for E value |

**Important:** The `VLOOKUP` references `$P$8:$Q$9` (columns P-Q only). For the AF column (Gᵢ), the lookup range is `P8:T9` (columns P-T, 5 columns wide). These are separate lookup ranges in the original Excel.

**Used by:** Shear Analogy stiffness (AE column = AD), Gamma effective layer E values.

### 6.5 Distance hᵢ (Excel AE40:AE46)

**Purpose:** Compute the distance from the section's reference axis to each layer's centroid. With the reference axis at the bottom of the section (CH53=CH89=0), hᵢ equals yᵢ.

**Excel formula:** `=ROUND(IF(AA=0, 0, ABS(AB-$CH53)), 3)`
For T1-T2: references `$CH53`; for T3-T7: references `$CH$89`.

**TypeScript equivalent:**
```typescript
const ref = i <= 1 ? EXTERNAL_REF.CH53 : EXTERNAL_REF.CH89;
distanceH = Math.abs(centroidY - ref);
distanceH = parseFloat(distanceH.toFixed(3));
```

**Variables:**
| Variable | Source | Description |
|----------|--------|-------------|
| hᵢ | AE(40+i) | Distance from reference axis to layer centroid (mm) |
| CH53 | Empty cell → 0 | Reference axis for T1-T2 |
| CH89 | Empty cell → 0 | Reference axis for T3-T7 |

**See §12.1** for documentation of the CH53/CH89 split.

**Used by:** Shear Analogy Steiner term (AC column), Gamma method effective layer positions.

### 6.6 Shear Modulus Gᵢ (Excel AF40:AF46)

**Purpose:** Determine the shear modulus for each layer. For 0° layers, use G (parallel to grain). For 90° layers, use G_90 (rolling shear).

**Excel formula:** `=IF(AND(AA>0), IF(AC=0, VLOOKUP($B$9, P8:T9, 4, FALSE), VLOOKUP($B$9, P8:T9, 5, FALSE)), 0)`

**TypeScript equivalent:**
```typescript
let shearModulusG = 0;
if (thickness > 0) {
  shearModulusG = orientation === 0 ? gradeData.G : gradeData.G_90;
}
```

**Variables:**
| Variable | Source | Description |
|----------|--------|-------------|
| Gᵢ | AF(40+i) | Shear modulus of layer i (MPa) |
| VLOOKUP col 4 | P8:T9 column S | G value (687.5 for MGP10) |
| VLOOKUP col 5 | P8:T9 column T | G_90 value (62.5 for MGP10) |

**Used by:** Gamma method rolling shear modulus GR (AF column in Gamma section).

---

## 7. Shear Analogy Method (Level 2-3)

**Excel range:** Z52:AF59 (rows 52-59)
**TypeScript:** `ShearAnalogyCalculator.calc()` in `src/services/ShearAnalogyCalculator.ts`

**Engineering standard:** proHolz Volume 1, Section 4.1.3

The Shear Analogy method models the CLT panel as a laminate beam where each layer contributes to the total bending stiffness through:
1. **Local bending stiffness** — each layer's own bending resistance about its own centroid
2. **Steiner (parallel axis) contribution** — each layer's stiffness about the global neutral axis

### 7.1 Local Bending Inertia (Excel AA52:AA58)

**Purpose:** Compute `b_eff * tᵢ³ / 12` — the local bending moment of inertia per unit width for each layer.

**Excel formula:** `=D18 * AA(40+i)^3 / 12`

**TypeScript equivalent:**
```typescript
const localInertia = (beff * Math.pow(sp.thickness, 3)) / 12;
```

**Variables:**
| Variable | Source | Description |
|----------|--------|-------------|
| b_eff·tᵢ³/12 | AA(52+i) | Local bending inertia per unit width (mm⁴) |
| b_eff = D18 | User input | Effective width (1000 mm) |
| tᵢ = AA(40+i) | Section property | Layer thickness (mm) |

### 7.2 Steiner Term (Excel AC52:AC58)

**Purpose:** Compute `tᵢ * b_eff * hᵢ²` — the parallel axis (Steiner) contribution to bending stiffness from the distance between the layer centroid and the reference axis.

**Excel formula:** `=AA(40+i) * D18 * AE(40+i)^2`

**TypeScript equivalent:**
```typescript
const steinerTerm = sp.thickness * beff * Math.pow(sp.distanceH, 2);
```

**Variables:**
| Variable | Source | Description |
|----------|--------|-------------|
| tᵢ·b_eff·hᵢ² | AC(52+i) | Steiner term per unit width (mm⁴) |
| hᵢ = AE(40+i) | Section property | Distance to reference axis (mm) |

### 7.3 Effective Bending Stiffness per Layer (Excel AF52:AF58)

**Purpose:** Compute the total effective bending stiffness contribution of each layer as `(localInertia + steinerTerm) * Eᵢ`.

**Excel formula:** `=(AA(52+i) + AC(52+i)) * AE(52+i)`

Where `AE(52+i) = AD(40+i)` (the modulus of elasticity from section properties).

**TypeScript equivalent:**
```typescript
const eiEffective = (localInertia + steinerTerm) * sp.modulusE;
```

**Variables:**
| Variable | Source | Description | Unit |
|----------|--------|-------------|------|
| Eᵢ·Iᵢ | AF(52+i) | Effective bending stiffness per layer | N-mm²/m |

### 7.4 Total Shear Analogy Stiffness (Excel AF59, H53)

**Purpose:** Sum the effective bending stiffness contributions of all layers to obtain the total EI_eff for the CLT panel.

**Excel formula:** `=IF(AA15=1, ..., SUM(AF48:AF58))`

Since AA15 is an empty cell (evaluates to 0), the condition `AA15=1` is FALSE, and the formula takes the `SUM(AF48:AF58)` branch. Cells AF48-AF51 are empty (0), so effectively this is `SUM(AF52:AF58)`.

**TypeScript equivalent:**
```typescript
let totalEIeff = 0;
for (const s of stiffness) {
  totalEIeff += s.eiEffective;
}
```

**Final output cell:** H53 = J49 = AF59

**Variables:**
| Variable | Source | Description | Unit |
|----------|--------|-------------|------|
| ΣEᵢIᵢ | AF59 = H53 | Total effective bending stiffness (Shear Analogy) | N-mm²/m |

### 7.5 Per-Layer Display (Excel B44:B48, C44:J48)

Rows 44-48 in columns C-J provide a simplified display of the same shear analogy calculations, referencing the detailed Z52:AF58 values:

| Display Cell | References | Description |
|-------------|------------|-------------|
| C44:C48 | AA52:AA56 | Local inertia per layer |
| F44:F48 | AC52:AC56 | Steiner term per layer |
| H44:H48 | AE52:AE56 | Modulus of elasticity per layer |
| J44:J48 | AF52:AF56 | Effective stiffness per layer |

---

## 8. Gamma Method (Level 4-5)

**Excel range:** Z67:AM79 (rows 67-79)
**TypeScript:** `GammaCalculator.calc()` in `src/services/GammaCalculator.ts`

**Engineering standard:** proHolz Volume 1, Section 4.2

The Gamma method introduces a coupling factor γ (gamma) that accounts for the partial composite action between layers due to shear deformability of the intermediate layers (cross layers). Unlike the Shear Analogy method which assumes full composite action, the Gamma method reduces the Steiner contribution by the gamma factor.

### 8.1 Setup (Excel Z67:Z70)

**Purpose:** Compute the reference length and store the effective layer count.

**Excel formulas:**
```
AA69 = D9                          (effective layer count = total layers)
AE69 = D18                         (effective width = beff)
AA70 = H9 * 1000                   (reference length Lref in mm)
```

**TypeScript equivalent:**
```typescript
const totalLayers = layup.layers.length;
const beff = layup.effectiveWidth;
const Lref = layup.length * 1000;
```

**Variables:**
| Variable | Source | Description | Unit |
|----------|--------|-------------|------|
| Lref | AA70 | Reference length (length in meters × 1000) | mm |

**Purpose of Lref:** The gamma factor formula uses Lref² in the denominator. Lref represents the span length or a reference length for the shear deformation calculation. It controls how much the gamma factor reduces the Steiner contribution — longer spans → smaller gamma reduction → more composite action.

### 8.2 Effective Layer Mapping (Excel Z74:AM78)

The Gamma method organizes the calculation into 5 rows (T1-T5) regardless of whether the actual panel has 3 or 5 layers. Each row maps to a section property slot:

| Row | Label | Maps to Section | AB Label | Type | Active for 3L | Active for 5L |
|-----|-------|-----------------|----------|------|---------------|---------------|
| 0 | T1 | i=0 (longitudinal) | d1 | Effective layer | Yes | Yes |
| 1 | T2 | i=1 (transverse) | d1,2 | Interface | Yes | Yes |
| 2 | T3 | i=2 (longitudinal) | d2 | Effective layer | Yes | Yes |
| 3 | T4 | i=3 (transverse) | d2,3 | Interface | No | Yes |
| 4 | T5 | i=4 (longitudinal) | d3 | Effective layer | No | Yes |

### 8.3 Per-Row Intermediate Values

#### 8.3.1 Modulus E (Excel AA74:AA78)

**Purpose:** Each row's modulus of elasticity comes directly from the section properties.

**Excel:** `AA(74+i) = AD(40+i)`

**TypeScript equivalent:**
```typescript
modulusE = sectionProps[i].modulusE;
```

#### 8.3.2 Layer Label (Excel AB74:AB78)

**Purpose:** Identify whether the row is an effective layer (d1, d2, d3) or an interface (d1,2, d2,3).

**TypeScript equivalent:**
```typescript
const labels = ['d1', 'd1,2', 'd2', 'd2,3', 'd3'];
```

#### 8.3.3 Thickness dᵢ (Excel AC74:AC78)

**Purpose:** Each row's thickness comes from the section properties.

**Excel:** `AC(74+i) = AA(40+i)`

#### 8.3.4 Ratio b/dᵢ,ᵢ₊₁ (Excel AD74:AD78)

**Purpose:** Compute the width-to-thickness ratio for the gamma factor formula. This ratio relates the effective width of the connection between adjacent layers to the layer thickness.

**Excel formulas:**
```
AD74 (d1):  = beff / AC75   (beff / thickness of T2)
AD76 (d2):  = beff / AC76   (beff / thickness of T3)
AD78 (d3):  = beff / AC77   (beff / thickness of T4)
AD75, AD77: "-" (interface rows)
```

**TypeScript equivalent:**
```typescript
if (index === 0) return beff / rows[1].thickness;
if (index === 2) return beff / rows[2].thickness;
if (index === 4) return beff / rows[3].thickness;
```

**Variables:**
| Variable | Source | Description |
|----------|--------|-------------|
| b/dᵢ,ᵢ₊₁ | AD(74+i) | Width-to-thickness ratio for layer-to-layer connection |
| AC75 | row 1 thickness | Thickness of T2 (the cross layer between d1 and d2) |

#### 8.3.5 Cross-Sectional Area Aᵢ (Excel AE74:AE78)

**Purpose:** Compute `beff * dᵢ` for effective layers. Interface rows return "-".

**Excel formula:** `=IF(AND(AD<>"-", AA<>"-"), beff * AC, "-")`

**TypeScript equivalent:**
```typescript
if (index === 1 || index === 3) return '-';
if (thickness === 0) return '-';
return beff * thickness;
```

#### 8.3.6 Rolling Shear Modulus GR (Excel AF74:AF78)

**Purpose:** Determine the rolling shear modulus between adjacent effective layers. This captures the shear deformability of the cross layers.

**Excel formulas (preserved exactly):**
```
AF74 (d1):  = IF(AB="d1", AF41, ...)  → AF41 = 62.5 (G of T2, transverse)
AF76 (d2):  = IF(AB="d2", AF42, ...)  → AF42 = 687.5 (G of T3, longitudinal)
AF78 (d3):  = IF(AB="d3", AF43, ...)  → AF43 = 62.5 (G of T4, transverse)
```

**TypeScript equivalent:**
```typescript
// AF74 (d1) → AF41 = G of T2 (sectionProps[1])
if (index === 0) return sectionProps[1]?.shearModulusG ?? 0;
// AF76 (d2) → AF42 = G of T3 (sectionProps[2])
if (index === 2) return sectionProps[2]?.shearModulusG ?? 0;
// AF78 (d3) → AF43 = G of T4 (sectionProps[3])
if (index === 4) return sectionProps[3]?.shearModulusG ?? 0;
```

**See §12.3** for documentation of why d2 maps to AF42 (not AF40).

### 8.4 Gamma Factor gᵢ (Excel AH74:AH78)

**Purpose:** The gamma factor accounts for the partial composite action between longitudinal layers due to shear deformation in the cross layers. A gamma factor of 1 represents full composite action; lower values represent reduced composite action.

**Excel formula:**
```
= IF(OR(CG="-", AG="-"), "-",
    IF(AB="d2", 1,
       1 / (1 + π² · E · d / ((b/d) · GR · Lref²))))
```

**TypeScript equivalent:**
```typescript
const refLength = index === 4 ? rows[0].modulusE : Lref;
const numerator = Math.PI * Math.PI * modulusE * thickness;
const denominator = ratioBD * shearModulusGR * Math.pow(refLength, 2);
const gamma = 1 / (1 + numerator / denominator);
```

**Variables:**
| Variable | Excel | Description |
|----------|-------|-------------|
| π² | `PI()^2` | π squared (~9.8696) |
| E | AA(74+i) | Modulus of elasticity (MPa) |
| d | AC(74+i) | Layer thickness (mm) |
| b/d | AD(74+i) | Width-to-thickness ratio |
| GR | AF(74+i) | Rolling shear modulus (MPa) |
| Lref² | AA70² or AA74² | Reference length squared (mm²) |

**Gamma factor values for the 5-layer MGP10 sample:**
| Row | Label | Gamma Factor | Value |
|-----|-------|-------------|-------|
| d1 | g1 | Full formula | 0.9999914885256103 |
| d1,2 | — | "-" (interface) | — |
| d2 | g2 | = 1 (middle layer) | 1 |
| d2,3 | — | "-" (interface) | — |
| d3 | g3 | Full formula | 0.9998241725150491 |

**Why does g2 = 1?** The middle effective layer (d2) in the Gamma method always has a gamma factor of 1 because it is located at the neutral axis of the composite section. At the neutral axis, there is no Steiner contribution to reduce — the layer is already at the centroid.

**Why do interfaces have "-"?** The interface rows (d1,2 and d2,3) represent the shear connections between layers rather than physical layers themselves. Their gamma factor is "-" because they don't contribute bending stiffness directly; they only affect the degree of composite action between the adjacent effective layers.

**See §12.4** for documentation of the Lref² behavior for d3.

### 8.5 Distance aᵢ (Excel AJ74:AJ78)

**Purpose:** The `aᵢ` values represent the distance from the neutral axis of the composite section to the centroid of each effective layer. These are the Gamma-method equivalents of the `hᵢ` values in the Shear Analogy method, but reduced by the gamma factor.

#### 8.5.1 a₂ (Excel AJ76) — COMPUTE FIRST

**Purpose:** a₂ is the weighted centroid position of the composite section, accounting for gamma-reduced stiffness. This must be computed before a₁ and a₃ because they depend on it.

**Excel formula (5-layer case):**
```
= (g1·E1·beff·t1·(t1/2 + t2 + t3/2) - g3·E3·beff·t3·(t3/2 + t4 + t5/2))
  / (g1·E1·beff·t1 + g2·E2·beff·t2 + g3·E3·beff·t3)
```

**TypeScript equivalent:**
```typescript
const numerator =
  g1 * E1 * beff * t1 * (t1 / 2 + t1_full + t2 / 2) -
  g3 * E3 * beff * t3 * (t2 / 2 + t2_full + t3 / 2);
const denominator =
  g1 * E1 * beff * t1 +
  g2 * E2 * beff * t2 +
  g3 * E3 * beff * t3;
```

**Variables:**
| Variable | Description |
|----------|-------------|
| g1, g2, g3 | Gamma factors for d1, d2, d3 |
| E1, E2, E3 | Modulus of elasticity for d1, d2, d3 |
| t1, t2, t3 | Thickness of d1, d2, d3 |
| t1_full, t2_full | Thickness of the interface layers between effective layers |

**For the 3-layer case,** the numerator simplifies to:
```
g1·E1·beff·t1·(t1/2 + t2 + t3/2)   (no d3 term)
denominator = g1·E1·beff·t1 + g2·E2·beff·t2
```

#### 8.5.2 a₁ (Excel AJ74)

**Purpose:** a₁ is the distance from the neutral axis to the centroid of d1 (the top effective layer).

**Excel formula:** `= (AC74/2 + AC75 + AC76/2) - AJ76`

**TypeScript equivalent:**
```typescript
a1 = t1 / 2 + t2 + t3 / 2 - a2;
```

#### 8.5.3 a₃ (Excel AJ78)

**Purpose:** a₃ is the distance from the neutral axis to the centroid of d3 (the bottom effective layer). Only valid for 5-layer panels.

**Excel formula:** `= (AC76/2 + AC77 + AC78/2) + AJ76`

**TypeScript equivalent:**
```typescript
a3 = t3 / 2 + t4 + t5 / 2 + a2;
```

### 8.6 Local Inertia AK (Excel AK74:AK78)

**Purpose:** Same as the Shear Analogy local inertia — `b_eff · dᵢ³ / 12`.

**Excel formula:** `= b_eff · AC(74+i)³ / 12`

**TypeScript equivalent:**
```typescript
const localInertia = beff * Math.pow(row.thickness, 3) / 12;
```

### 8.7 Steiner Term AL (Excel AL74:AL78)

**Purpose:** Same as the Shear Analogy Steiner term — `b_eff · dᵢ · aᵢ²`.

**Excel formula:** `= b_eff · AC · AJ²`

**TypeScript equivalent:**
```typescript
const steinerTerm = beff * row.thickness * Math.pow(a, 2);
```

### 8.8 Effective Stiffness AM (Excel AM74:AM78)

**Purpose:** Compute the gamma-reduced effective bending stiffness for each effective layer.

**Excel formula:** `= (AK + gᵢ · AL) · Eᵢ`

The key difference from the Shear Analogy method is the gamma factor `gᵢ` multiplying the Steiner term. When gᵢ < 1, the Steiner contribution is reduced, reflecting partial composite action.

**TypeScript equivalent:**
```typescript
eiEffective = (localInertia + gammaFactor * steinerTerm) * row.modulusE;
```

**Variables:**
| Variable | Description | Unit |
|----------|-------------|------|
| AK | Local bending inertia | mm⁴ |
| gᵢ | Gamma factor (0 to 1) | — |
| AL | Steiner term | mm⁴ |
| Eᵢ | Modulus of elasticity | MPa |
| AM | Effective bending stiffness (Gamma method) | N-mm²/m |

### 8.9 Total Gamma Stiffness (Excel AM79, H81)

**Purpose:** Sum the effective stiffness of all Gamma rows to obtain the total EI_eff.

**Excel formula:** `= IF(AA69=1, ..., IF(COUNTIF(AM74:AM78,"-") >= 11, "-", SUM(AM74:AM78)))`

The COUNTIF check is a guard from the original workbook. Since there are only 5 cells in the range (AM74-AM78), the condition `>= 11` never triggers for any realistic case.

**TypeScript equivalent:**
```typescript
let totalEIeff = 0;
for (const layer of effectiveLayers) {
  if (layer.eiEffective !== '-') {
    totalEIeff += layer.eiEffective;
  }
}
```

**Final output cell:** H81 = AM79

**Interface rows (d1,2, d2,3)** contribute 0 to the total because their `eiEffective` is "-".

---

## 9. Formula Dependency Chain

The following diagram shows the exact dependency order of formulas in the Excel workbook. TypeScript must evaluate in this same order.

```mermaid
flowchart TD
    subgraph Inputs
        D9["D9: Total Layers"]
        F9["F9: Thickness Each Layer"]
        B9["B9: Grade"]
        H9["H9: Length (m)"]
        D18["D18: beff"]
    end

    subgraph Level1["Level 1: Section Properties (Z40:AF46)"]
        AA["AA40:AA46\nthickness t_i"]
        AB["AB40:AB46\ncentroid y_i"]
        AC["AC40:AC46\norientation θ_i"]
        AD["AD40:AD46\nmodulus E_i,XX"]
        AE["AE40:AE46\ndistance h_i"]
        AF["AF40:AF46\nshear modulus G_i"]
    end

    subgraph Level2["Level 2: Shear Analogy Stiffness (Z52:AF58)"]
        AA52["AA52:AA58\nlocal inertia\nb_eff·t³/12"]
        AC52["AC52:AC58\nSteiner term\nt·b_eff·h²"]
        AE52["AE52:AE58\nmodulus E_i"]
        AF52["AF52:AF58\nEI_i = (AA+AC)*AE"]
    end

    subgraph Level3["Level 3: Shear Analogy Total"]
        AF59["AF59 = SUM(AF52:AF58)"]
        H53["H53 = AF59"]
    end

    subgraph Level4["Level 4: Gamma Setup"]
        AA69["AA69 = D9\nEff. Layers"]
        AE69["AE69 = D18\nbeff"]
        AA70["AA70 = H9*1000\nLref"]
    end

    subgraph Level5["Level 5: Gamma Row Calculation (Z74:AM78)"]
        direction TB
        R1["AA74:AA78\nE_i"]
        R2["AD74:AD78\nb/d ratio"]
        R3["AF74:AF78\nGR modulus"]
        R4["AH74:AH78\ngamma factor g_i"]
        R5["AJ76: a2\nCOMPUTE FIRST"]
        R6["AJ74: a1\n= geometry - a2"]
        R7["AJ78: a3\n= geometry + a2"]
        R8["AK74:AK78\nb·t³/12"]
        R9["AL74:AL78\nb·t·a²"]
        R10["AM74:AM78\n(AK+g·AL)·E"]
    end

    subgraph Level6["Level 6: Gamma Total"]
        AM79["AM79 = SUM(AM74:AM78)"]
        H81["H81 = AM79"]
    end

    D9 --> AA
    F9 --> AA
    AA --> AB
    AA --> AD
    B9 --> AD
    AC --> AD
    AB --> AE
    CH53 --> AE
    B9 --> AF
    AC --> AF

    AA --> AA52
    D18 --> AA52
    D18 --> AC52
    AE --> AC52
    AA --> AC52
    AD --> AE52
    AA52 --> AF52
    AC52 --> AF52
    AE52 --> AF52
    AF52 --> AF59
    AF59 --> H53

    D9 --> AA69
    D18 --> AE69
    H9 --> AA70
    AD --> R1
    AC --o R2
    R1 --> R4
    R2 --> R4
    R3 --> R4
    AA70 --> R4
    AF --> R3
    R4 --> R5
    R5 --> R6
    R5 --> R7
    R6 --> R8
    R6 --> R9
    AE69 --> R8
    AE69 --> R9
    R8 --> R10
    R9 --> R10
    R4 --> R10
    R1 --> R10
    R10 --> AM79
    AM79 --> H81
```

### Critical Dependency Notes

1. **a₂ must be computed before a₁ and a₃** — Excel cell AJ74 references AJ76 (a cell below it), creating a forward reference. TypeScript must compute AJ76 first.

2. **Gamma factors for d1 and d3 don't need a₁, a₂, a₃** — The gamma factors (AH74 and AH78) depend only on E, d, b/d, GR, and Lref, not on the a values. This means they can be computed in parallel with or before the a values.

3. **Both methods always compute** — `PanelProperties.calculate()` runs both Shear Analogy and Gamma calculations regardless of the selected method, then selects which result to display.

---

## 10. Validation Rules

### 10.1 Rule Summary

| Rule | Reason | Method |
|------|--------|--------|
| Gamma: 3 or 5 layers | Engineering constraint — proHolz §4.2 defines gamma coupling for these configurations | Early return in GammaCalculator |
| Shear Analogy: 3/5/7/9 layers | Engineering constraint — proHolz §4.1.3 defines Shear Analogy for these configurations | `METHOD_CONSTRAINTS` check |
| Shear Analogy: symmetric layup | Physical requirement — asymmetry would cause coupling between bending and torsion | Palindrome check on orientations |
| All numeric inputs > 0 | Physical impossibility of zero/negative dimensions | Range checks |
| Valid grade selected | Grade table lookup would fail | `GRADE_NAMES.includes()` |
| Orientation = 0 or 90 | CLT layers are only oriented longitudinally or transversely | `[0, 90].includes()` |
| At least 1 layer | No meaningful calculation without layers | Length check |

### 10.2 Validation Flow

```mermaid
flowchart TD
    START([validate called]) --> LEN{layers.length < 1?}
    LEN -->|yes| ERR1[Return: Add at least one layer]
    LEN -->|no| CONSTRAINT{layers.length within\nmethod constraints?}
    CONSTRAINT -->|no| ERR2[Return: method supports X-Y layers]
    CONSTRAINT -->|yes| GRADE{Each layer has\nvalid grade?}
    GRADE -->|no| ERR3[Return: select valid grade]
    GRADE -->|yes| THICK{Each layer has\nthickness > 0?}
    THICK -->|no| ERR4[Return: thickness positive]
    THICK -->|yes| ORIENT{Each layer:\norientation 0 or 90?}
    ORIENT -->|no| ERR5[Return: orientation 0 or 90]
    ORIENT -->|yes| SYM{Shear Analogy AND\nsymmetric layup?}
    SYM -->|no| ERR6[Return: requires symmetric]
    SYM -->|yes| LENGTH{length > 0?}
    LENGTH -->|no| ERR7[Return: length positive]
    LENGTH -->|yes| BEFF{beff > 0?}
    BEFF -->|no| ERR8[Return: beff positive]
    BEFF -->|yes| OK[Return: empty array (valid)]
```

### 10.3 Symmetry Check

```typescript
private checkSymmetric(orientations: number[]): boolean {
  const len = orientations.length;
  for (let i = 0; i < len; i++) {
    if (orientations[i] !== orientations[len - 1 - i]) {
      return false;
    }
  }
  return true;
}
```

This checks that the layer orientations form a palindrome. For example:
- `[0, 90, 0, 90, 0]` → symmetric ✓
- `[0, 90, 0]` → symmetric ✓
- `[0, 90, 0, 90, 90]` → NOT symmetric ✗

The Shear Analogy method requires symmetry because the analogy assumes the panel's bending behavior is decoupled from its in-plane shear behavior, which is only valid for symmetric layups.

---

## 11. Service Responsibilities

### 11.1 `SectionProperties` (shared service)

**File:** `src/services/SectionProperties.ts`

**Responsibility:** Compute the intermediate section properties (tᵢ, yᵢ, Eᵢ, hᵢ, Gᵢ) for all 7 layer slots. These values are the foundation for both the Shear Analogy and Gamma calculations.

**Why a separate service?** Both the Shear Analogy and Gamma methods need the same section properties computed from the same inputs. Extracting this into a shared service follows the DRY principle and ensures consistency.

**Input:** `CLTLayupType`
**Output:** `SectionProperty[]` (array of 7)

### 11.2 `ShearAnalogyCalculator`

**File:** `src/services/ShearAnalogyCalculator.ts`

**Responsibility:** Implement the Shear Analogy method formulas (Excel Z52:AF59). Compute local inertia, Steiner term, effective stiffness per layer, and total EI_eff.

**Why a separate service?** The Shear Analogy method is a distinct calculation path defined in proHolz §4.1.3. Keeping it isolated makes the code more testable and allows the Gamma method to be developed independently.

**Input:** `CLTLayupType`, `SectionProperty[]`
**Output:** `ShearAnalogyResult` (per-layer stiffness + total)

### 11.3 `GammaCalculator`

**File:** `src/services/GammaCalculator.ts`

**Responsibility:** Implement the Gamma method formulas (Excel Z67:AM79). Compute gamma factors, effective layer distances, gamma-reduced stiffness, and total EI_eff.

**Why a separate service?** The Gamma method (proHolz §4.2) is fundamentally different from the Shear Analogy method and has a more complex dependency chain. Isolating it prevents cross-contamination between the two calculation approaches.

**Input:** `CLTLayupType`, `SectionProperty[]`
**Output:** `GammaResult` (per-row values + total)

### 11.4 `PanelProperties` (orchestrator)

**File:** `src/services/PanelProperties.ts`

**Responsibility:** Orchestrate the full calculation pipeline. Validate input, compute shared section properties, run both calculation methods, and package the results.

**Why an orchestrator?** The single-calculator pattern (one class that coordinates multiple services) follows the Facade pattern. The UI only needs to call one method — `calculate(layup)` — and receives a complete result object. The internal complexity of coordinating validators, shared services, and multiple calculators is hidden from the consumer.

**Input:** `CLTLayupType`
**Output:** `PanelPropertiesType`

### 11.5 Service Interaction Diagram

```mermaid
sequenceDiagram
    participant UI as InputForm
    participant PO as PanelProperties
    participant LV as LayupValidator
    participant SP as SectionProperties
    participant SAC as ShearAnalogyCalculator
    participant GC as GammaCalculator

    UI->>PO: calculate(layup)
    PO->>LV: validate(layup)
    LV-->>PO: errors[]
    alt errors.length > 0
        PO-->>UI: throw Error
    else valid
        PO->>SP: compute(layup)
        SP-->>PO: sectionProps[]
        PO->>SAC: calc(layup, sectionProps)
        SAC-->>PO: shearAnalogyResult
        PO->>GC: calc(layup, sectionProps)
        GC-->>PO: gammaResult
        PO-->>UI: PanelPropertiesType
    end
```

---

## 12. Workbook-Specific Behaviors

This section documents behaviors in the original Excel workbook that may appear unusual or contain potential issues. These are preserved exactly in the TypeScript implementation to maintain output consistency.

### 12.1 Split Reference Axis (CH53 vs CH89)

**Behavior:** The Excel formulas for hᵢ (AE column) use two different reference cells:
- T1-T2: `$CH53` (relative row reference, absolute column CH)
- T3-T7: `$CH$89` (absolute reference to CH89)

**Impact:** Both CH53 and CH89 are empty cells, so they both evaluate to 0. The split has no practical effect on the calculated values.

**Preserved because:** The workbook is the single source of truth. The split may be intentional for cases where the reference axis changes for different layer positions.

### 12.2 AF59 — Conditional Branch That Never Triggers (AA15)

**Behavior:** `AF59 = IF(AA15=1, beamFormula, SUM(AF48:AF58))`

AA15 is an empty cell in the workbook. Since an empty cell in Excel evaluates to 0 in arithmetic contexts, the condition `AA15=1` is always FALSE.

**Impact:** The first branch (beamFormula) is never taken. Only `SUM(AF48:AF58)` is used.

**The beamFormula branch:** `(((MAX(AA3:AA13))^3)*$CK$33*MAX(AD3:AD13)/12)`
This appears to be an alternate formula for a single-layer beam (total thickness cubed × elastic modulus / 12). It may have been intended for a future use case.

**Preserved because:** Changing the formula would alter the workbook's behavior if AA15 were ever populated.

### 12.3 Gamma Method Rolling Shear Modulus Mapping (AF74:AF78)

**Behavior:** The rolling shear modulus references for the Gamma method effective layers do not follow the most intuitive mapping:

| Effective Layer | Excel Reference | Points To | Value |
|----------------|----------------|-----------|-------|
| d1 (T1) | AF41 | G of T2 (transverse) | G_90 = 62.5 |
| d2 (T3) | AF42 | G of T3 (longitudinal) | G = 687.5 |
| d3 (T5) | AF43 | G of T4 (transverse) | G_90 = 62.5 |

The mapping is correct because:
- d1 is the top effective longitudinal layer. The rolling shear between d1 and d2 is resisted by the transverse layer between them (T2). AF41 = G_90 of T2 = 62.5 MPa.
- d2 is the middle effective layer (which may be transverse). Its rolling shear is associated with the adjacent longitudinal layer. AF42 = G of T3 = 687.5 MPa.
- d3 is the bottom effective longitudinal layer. The rolling shear between d2 and d3 is resisted by the transverse layer between them (T4). AF43 = G_90 of T4 = 62.5 MPa.

### 12.4 Gamma Factor Lref² Anomaly (AH78 vs AH74)

**Behavior:** The gamma factor formula for d1 (AH74) uses `AA70` as the reference length (Lref = 5000 mm for a 5m panel):

```
AH74: 1 / (1 + π² · 1100 · 35 / (28.571 · 62.5 · **AA70²**))
     = 1 / (1 + 379980.56 / (28.571 · 62.5 · 25000000))
     = 0.9999914885
```

But the gamma factor formula for d3 (AH78) uses `AA74` instead of `AA70`:

```
AH78: 1 / (1 + π² · 1100 · 35 / (28.571 · 62.5 · **AA74²**))
```

Where AA74 = AD40 = 1100 (E-modulus of T1), NOT the reference length (5000).

```
     = 1 / (1 + 379980.56 / (28.571 · 62.5 · 1210000))
     = 0.9998241725
```

**Impact:** The gamma factor for d3 is about 0.99982 instead of ~0.99999 (which it would be if AA70 were used). This difference of ~0.00017 affects the total Gamma EI_eff by approximately 0.02%.

**Preserved because:** The workbook is the single source of truth. This is almost certainly a copy-paste artifact from filling the formula down from AH74 to AH78 without fixing the reference. The TypeScript code documents this explicitly:

```typescript
// NOTE: Original Excel uses AA70 (5000 = Lref) for d1,
// but AA74 (1100 = E of T1) for d3. Preserved exactly.
const refLength = index === 4 ? rows[0].modulusE : Lref;
```

### 12.5 External Unit Converter References

**Behavior:** Several cells reference `'[1]Units Converter'!$J$7`, `'[2]Units Converter'!$J$12`, etc. These are broken external references to a separate workbook that is not included.

**Impact:** These cells contain only display labels (units like "mm", "MPa", "mm⁴", "N-mm²/m"). They do not affect calculation values.

**Resolution:** Hardcoded as constants in `src/utils/constants.ts`:
```typescript
export const UNITS = {
  MM: 'mm',
  MPA: 'MPa',
  MM4: 'mm⁴',
  NMM2_PER_M: 'N-mm²/m',
  MM2: 'mm²',
};
```

---

## 13. Testing and Verification

### 13.1 Test Structure

```
src/
 ├── validators/__tests__/
 │    └── LayupValidator.test.ts         — 6 tests
 └── services/__tests__/
      ├── PanelProperties.test.ts        — 8 tests (general verification)
      └── ExactVerification.test.ts     — 6 tests (exact Excel match)
```

### 13.2 Expected Outputs

Using the sample input: **MGP10, 5 layers × 35mm, 5m length, beff = 1000mm**

| Output | Expected Value | Cell | Tolerance |
|--------|---------------|------|-----------|
| Shear Analogy EI_eff | 2,122,312,500,000.0002 | H53 | Exact |
| Gamma EI_eff | 389,055,847,694.8154 | H81 | Exact |
| g1 (AH74) | 0.9999914885256103 | AH74 | Exact |
| g3 (AH78) | 0.9998241725150491 | AH78 | Exact |
| a1 (AJ74) | 69.99609571984993 | AJ74 | Exact |
| a2 (AJ76) | 0.003904280150065157 | AJ76 | Exact |
| a3 (AJ78) | 70.00390428015007 | AJ78 | Exact |
| AM74 | 192,557,559,339.6629 | AM74 | Exact |
| AM76 | 3,930,208,920.2043676 | AM76 | Exact |
| AM78 | 192,568,079,434.94815 | AM78 | Exact |

### 13.3 Running Tests

```bash
npm test                 # All tests
npm run test:watch       # Watch mode
npx vitest run --reporter=verbose  # Verbose output
```

### 13.4 Verification Methodology

1. **Cell-by-cell translation:** Each Excel formula is read from the workbook and translated to TypeScript without simplification.
2. **Exact match tests:** Tests compare TypeScript output directly against Excel-computed values using exact IEEE 754 floating-point comparison.
3. **Dependency chain preservation:** Tests verify that intermediate values (gamma factors, a-distances, per-layer stiffness) match Excel at every step, not just the final totals.
