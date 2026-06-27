import { CLTLayupType } from '../models/CLTLayupType';
import { SectionProperty, ShearAnalogyStiffness } from '../models/PanelPropertiesType';

export interface ShearAnalogyResult {
  stiffness: ShearAnalogyStiffness[];
  totalEIeff: number;
}

/**
 * Implements the Shear Analogy method (proHolz Vol1 §4.1.3).
 *
 * Translates Excel range Z52:AF59.
 * See docs/technical-documentation.md §7 for full formula documentation.
 *
 * Per-layer stiffness (Z52:AF58):
 *   AA(52+i) = beff * t_i^3 / 12                → local inertia     (§7.1)
 *   AC(52+i) = t_i * beff * h_i^2               → Steiner term      (§7.2)
 *   AE(52+i) = E_i                               → modulus           (§7.3)
 *   AF(52+i) = (AA+AC) * AE                      → EI per layer      (§7.3)
 *
 * Total (AF59): AA15 is empty → SUM(AF52:AF58)   → §7.4, §12.2
 */
export class ShearAnalogyCalculator {
  static calc(layup: CLTLayupType, sectionProps: SectionProperty[]): ShearAnalogyResult {
    const stiffness: ShearAnalogyStiffness[] = [];
    const { effectiveWidth: beff } = layup;

    for (let i = 0; i < sectionProps.length; i++) {
      const sp = sectionProps[i];

      const localInertia = (beff * Math.pow(sp.thickness, 3)) / 12;
      const steinerTerm = sp.thickness * beff * Math.pow(sp.distanceH, 2);
      const eiEffective = (localInertia + steinerTerm) * sp.modulusE;

      stiffness.push({
        label: sp.label,
        localInertia,
        steinerTerm,
        modulusE: sp.modulusE,
        eiEffective,
      });
    }

    let totalEIeff = 0;
    for (const s of stiffness) {
      totalEIeff += s.eiEffective;
    }

    return { stiffness, totalEIeff };
  }
}
