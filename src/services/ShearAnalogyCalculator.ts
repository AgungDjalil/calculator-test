import { CLTLayupType } from '../models/CLTLayupType';
import { SectionProperty, ShearAnalogyStiffness } from '../models/PanelPropertiesType';

export interface ShearAnalogyResult {
  stiffness: ShearAnalogyStiffness[];
  totalEIeff: number;
}

export class ShearAnalogyCalculator {
  /**
   * Translates Excel range Z52:AF58 for bending stiffness per layer.
   *
   * Cell formulas translated:
   *   AA(52+i) = beff * AA(40+i)^3 / 12       (localInertia)
   *   AC(52+i) = AA(40+i) * beff * AE(40+i)^2 (steinerTerm)
   *   AE(52+i) = AD(40+i)                      (modulusE)
   *   AF(52+i) = (AA+AC) * AE                  (eiEffective)
   *
   * Total: AF59 = IF(AA15=1, ..., SUM(AF48:AF58))
   *   AA15 is an empty cell → evaluates to 0 → SUM(AF52..AF58)
   */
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
