import { CLTLayupType } from '../models/CLTLayupType';
import { SectionProperty, GammaEffectiveLayer } from '../models/PanelPropertiesType';

export interface GammaResult {
  effectiveLayers: GammaEffectiveLayer[];
  totalEIeff: number;
}

/**
 * Implements the Gamma method (proHolz Vol1 §4.2).
 *
 * Translates Excel range Z67:AM79.
 * See docs/technical-documentation.md §8 for full formula documentation.
 *
 * Gamma method only valid for 3 or 5 layers (§8.2).
 * Maps 5 rows (T1-T5) to effective layers and interfaces:
 *   T1  → d1   (effective longitudinal layer 1)
 *   T2  → d1,2 (interface / transverse layer between d1 and d2)
 *   T3  → d2   (effective transverse/middle layer)
 *   T4  → d2,3 (interface / transverse layer between d2 and d3)
 *   T5  → d3   (effective longitudinal layer 3)
 *
 * Critical dependency order (Excel evaluates forward references):
 *   1. a2 (AJ76) computed first — no dependency on a1 or a3 (§8.5.1)
 *   2. a1 (AJ74) = (t1/2 + t2 + t3/2) - a2                   (§8.5.2)
 *   3. a3 (AJ78) = (t3/2 + t4 + t5/2) + a2                   (§8.5.3)
 *
 * Per proHolz Vol1 Section 4.2.
 */
export class GammaCalculator {
  static calc(layup: CLTLayupType, sectionProps: SectionProperty[]): GammaResult {
    const { effectiveWidth: beff } = layup;
    const totalLayers = layup.layers.length;
    const Lref = layup.length * 1000;
    const MAX_GAMMA_ROWS = 5;

    // Map section property indices to gamma rows based on effective layer count
    // For 5-layer: T1→idx0, T2→idx1, T3→idx2, T4→idx3, T5→idx4
    // For 3-layer: T1→idx0, T2→idx1, T3→idx2 (only first 3 rows used)
    const rows: Array<{
      label: string;
      sectionIndex: number;
      modulusE: number;
      thickness: number;
    }> = [];

    for (let i = 0; i < MAX_GAMMA_ROWS; i++) {
      const sp = sectionProps[i];
      const label = sp.label;
      rows.push({
        label,
        sectionIndex: i,
        modulusE: sp.modulusE,
        thickness: sp.thickness,
      });
    }

    const buildRow = (index: number): GammaEffectiveLayer => {
      const r = rows[index];
      const sp = sectionProps[r.sectionIndex];

      const layerLabel = this.getLayerLabel(index, totalLayers);
      const ratioBD = this.calcRatioBD(index, totalLayers, beff, rows);
      const area = this.calcArea(index, beff, sp.thickness);
      const shearModulusGR = this.calcShearModulusGR(index, sectionProps, totalLayers);
      const gammaFactor = this.calcGammaFactor(
        index,
        totalLayers,
        r.modulusE,
        r.thickness,
        ratioBD,
        shearModulusGR,
        Lref,
        beff,
        rows
      );

      return {
        label: r.label,
        modulusE: r.modulusE,
        layerLabel,
        thickness: r.thickness,
        ratioBD,
        area,
        shearModulusGR,
        gammaFactor,
        distanceA: '-',
        localInertia: '-',
        steinerTerm: '-',
        eiEffective: '-',
      };
    };

    // Step 1: Build all intermediate rows (without a-distance)
    const intermediate = [
      buildRow(0),
      buildRow(1),
      buildRow(2),
      buildRow(3),
      buildRow(4),
    ];

    // Step 2: Compute a2 (AJ76) — weighted centroid with gamma reduction
    const a2 = this.calcA2(intermediate, beff, totalLayers);

    // Step 3: Compute a1 (AJ74) and a3 (AJ78)
    const t1 = rows[0].thickness;
    const t2 = rows[1].thickness;
    const t3 = rows[2].thickness;
    const t4 = rows[3].thickness;
    const t5 = rows[4].thickness;

    const a1 = this.calcA1(a2, t1, t2, t3, totalLayers);
    const a3 = this.calcA3(a2, t3, t4, t5, totalLayers);

    // Step 4: Compute AK, AL, AM per row
    const effectiveLayers: GammaEffectiveLayer[] = [];

    for (let i = 0; i < MAX_GAMMA_ROWS; i++) {
      const row = intermediate[i];
      const a = this.getDistanceAForRow(i, a1, a2, a3);

      const kDash = row.gammaFactor;
      const localInertia = a === '-' ? '-' : beff * Math.pow(row.thickness, 3) / 12;
      const steinerTerm = a === '-' ? '-' : beff * row.thickness * Math.pow(a, 2);

      let eiEffective: number | '-' = '-';
      if (a !== '-' && localInertia !== '-' && steinerTerm !== '-' && kDash !== '-' && typeof kDash === 'number') {
        eiEffective = (localInertia + kDash * steinerTerm) * row.modulusE;
      }

      effectiveLayers.push({
        ...row,
        distanceA: a,
        localInertia,
        steinerTerm,
        eiEffective,
      });
    }

    // Step 5: Sum AM74..AM78 (treating "-" as 0)
    let totalEIeff = 0;
    for (const layer of effectiveLayers) {
      if (layer.eiEffective !== '-') {
        totalEIeff += layer.eiEffective;
      }
    }

    return { effectiveLayers, totalEIeff };
  }

  /**
   * Excel AB column: layer label per row.
   * d1, d1,2, d2, d2,3, d3
   */
  private static getLayerLabel(index: number, totalLayers: number): string {
    const labels = ['d1', 'd1,2', 'd2', 'd2,3', 'd3'];
    if (index >= labels.length) return '-';
    if (totalLayers === 3 && index > 2) return '-';
    return labels[index];
  }

  /**
   * Excel AD column: bi/di,i+1 ratio.
   *
   * Cell formulas:
   *   AD74 (d1):  = beff / AC75  (beff / thickness of T2)
   *   AD76 (d2):  = beff / AC76  (beff / thickness of T3)
   *   AD78 (d3):  = beff / AC77  (beff / thickness of T4)
   *   AD75, AD77: "-" (interface rows)
   */
  private static calcRatioBD(
    index: number,
    totalLayers: number,
    beff: number,
    rows: { thickness: number }[]
  ): number | '-' {
    if (totalLayers === 3 && index > 2) return '-';
    if (index === 0) return beff / rows[1].thickness || '-';
    if (index === 2) return beff / rows[2].thickness || '-';
    if (index === 4) return beff / rows[3].thickness || '-';
    return '-';
  }

  /**
   * Excel AE column: cross-sectional area.
   * AE = beff * thickness for effective layers, "-" for interfaces.
   *
   * Cell formula: AE = IF(AND(AD<>"-", AA<>"-"), beff * AC, "-")
   */
  private static calcArea(index: number, beff: number, thickness: number): number | '-' {
    if (index === 1 || index === 3) return '-';
    if (thickness === 0) return '-';
    return beff * thickness;
  }

  /**
   * Excel AF column: rolling shear modulus GR,i,i+1.
   *
   * Cell formulas:
   *   AF74 (d1):  = AF41  (G of T2 — cross layer rolling shear)
   *   AF76 (d2):  = AF42  (G of T3 — longitudinal)
   *   AF78 (d3):  = AF43  (G of T4 — cross layer rolling shear)
   *
   * These preserve the exact cell references from the workbook.
   */
  private static calcShearModulusGR(
    index: number,
    sectionProps: SectionProperty[],
    totalLayers: number
  ): number | '-' {
    if (totalLayers === 3 && index > 2) return '-';

    if (index === 1 || index === 3) return '-';
    // AF74 (d1) → AF41 = G of T2 (sectionProps[1])
    if (index === 0) return sectionProps[1]?.shearModulusG ?? 0;
    // AF76 (d2) → AF42 = G of T3 (sectionProps[2])
    if (index === 2) return sectionProps[2]?.shearModulusG ?? 0;
    // AF78 (d3) → AF43 = G of T4 (sectionProps[3])
    if (index === 4) return sectionProps[3]?.shearModulusG ?? 0;
    return '-';
  }

  /**
   * Excel AH column: gamma factor gi.
   *
   * Cell formula:
   *   = IF(OR(CG="-", AG="-"), "-", IF(AB="d2", 1,
   *       1 / (1 + PI()^2 * E * d / (b/d * GR * Lref^2))))
   *
   * CG references are empty cells → evaluates to ""
   * AG labels are set to "g1", "g2", "g3" for effective layers → not "-"
   * For interfaces (d1,2, d2,3): AG = "-" → gamma = "-"
   * For d2 (middle layer): gamma = 1
   *
   * NOTE: The original Excel references AA70 (Lref) for AH74 (d1),
   * but AA74 (E of T1) for AH78 (d3). This is preserved exactly
   * to match workbook output. The AA74 reference is likely a
   * copy-paste artifact.
   */
  private static calcGammaFactor(
    index: number,
    totalLayers: number,
    modulusE: number,
    thickness: number,
    ratioBD: number | '-',
    shearModulusGR: number | '-',
    Lref: number,
    _beff: number,
    rows: { modulusE: number }[]
  ): number | '-' {
    if (totalLayers === 3 && index > 2) return '-';

    // Interface rows: return "-"
    if (index === 1 || index === 3) return '-';

    // d2 (middle effective layer): gamma = 1
    if (index === 2) return 1;

    if (ratioBD === '-' || shearModulusGR === '-') return '-';
    if (modulusE === 0 || thickness === 0) return '-';

    // NOTE: See docs/technical-documentation.md §12.4.
    // Original Excel uses AA70 (5000 = Lref) for d1 (AH74),
    // but AA74 (1100 = E of T1) for d3 (AH78). This is a
    // copy-paste artifact preserved exactly to match workbook.
    const refLength = index === 4 ? rows[0].modulusE : Lref;
    // When refLength is 0 (no longitudinal layer), gamma becomes 0
    if (refLength === 0) return 0;

    const numerator = Math.PI * Math.PI * modulusE * thickness;
    const denominator = (ratioBD as number) * (shearModulusGR as number) * Math.pow(refLength, 2);
    const gamma = 1 / (1 + numerator / denominator);
    return gamma;
  }

  /**
   * a₂ — Weighted centroid position with gamma reduction.
   *
   * See docs/technical-documentation.md §8.5.1 for full documentation.
   *
   * Excel AJ76 cell formula (5-layer case):
   *   = (g1·E1·b·t1·(t1/2 + t2 + t3/2) - g3·E3·b·t3·(t3/2 + t4 + t5/2))
   *     / (g1·E1·b·t1 + g2·E2·b·t2 + g3·E3·b·t3)
   *
   * The numerator is the first moment of area (weighted by gamma·E).
   * The denominator is the total axial stiffness (weighted by gamma·E).
   * The result a₂ locates the neutral axis of the composite section,
   * accounting for partial composite action via gamma factors.
   *
   * CRITICAL: Must be computed BEFORE a₁ and a₃ (Excel forward reference).
   *
   * g1 = gamma factor for d1 (index 0)
   * g2 = gamma factor for d2 (index 2)
   * g3 = gamma factor for d3 (index 4)
   */
  private static calcA2(
    rows: GammaEffectiveLayer[],
    beff: number,
    totalLayers: number
  ): number {
    const g1 = typeof rows[0].gammaFactor === 'number' ? rows[0].gammaFactor : 0;
    const g2 = typeof rows[2].gammaFactor === 'number' ? rows[2].gammaFactor : 0;
    const g3 = typeof rows[4].gammaFactor === 'number' ? rows[4].gammaFactor : 0;

    const E1 = rows[0].modulusE;
    const E2 = rows[2].modulusE;
    const E3 = rows[4].modulusE;

    const t1 = rows[0].thickness;
    const t2 = rows[2].thickness;
    const t3 = rows[4].thickness;

    const t1_full = rows[1].thickness;
    const t2_full = rows[3].thickness;

    if (totalLayers === 5) {
      const numerator =
        g1 * E1 * beff * t1 * (t1 / 2 + t1_full + t2 / 2) -
        g3 * E3 * beff * t3 * (t2 / 2 + t2_full + t3 / 2);
      const denominator =
        g1 * E1 * beff * t1 +
        g2 * E2 * beff * t2 +
        g3 * E3 * beff * t3;

      if (denominator === 0) return 0;
      return numerator / denominator;
    }

    // 3-layer case
    const numerator3 = g1 * E1 * beff * t1 * (t1 / 2 + t1_full + t2 / 2);
    const denominator3 = g1 * E1 * beff * t1 + g2 * E2 * beff * t2;
    if (denominator3 === 0) return 0;
    return numerator3 / denominator3;
  }

  /**
   * Excel AJ74: a1 = (t1/2 + t2 + t3/2) - a2
   */
  private static calcA1(
    a2: number,
    t1: number,
    t2: number,
    t3: number,
    totalLayers: number
  ): number | '-' {
    if (totalLayers > 5) return '-';
    return t1 / 2 + t2 + t3 / 2 - a2;
  }

  /**
   * Excel AJ78: a3 = (t3/2 + t4 + t5/2) + a2
   * Only for 5 layers. For 3 layers, returns "-".
   */
  private static calcA3(
    a2: number,
    t3: number,
    t4: number,
    t5: number,
    totalLayers: number
  ): number | '-' {
    if (totalLayers === 3 || totalLayers > 5) return '-';
    return t3 / 2 + t4 + t5 / 2 + a2;
  }

  private static getDistanceAForRow(
    index: number,
    a1: number | '-',
    a2: number,
    a3: number | '-'
  ): number | '-' {
    if (index === 1 || index === 3) return '-';
    if (index === 0) return a1;
    if (index === 2) return a2;
    if (index === 4) return a3;
    return '-';
  }
}
