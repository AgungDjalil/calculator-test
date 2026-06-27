import { CLTLayupType } from '../models/CLTLayupType';
import { SectionProperty } from '../models/PanelPropertiesType';
import { GRADE_TABLE, EXTERNAL_REF } from '../utils/constants';

/**
 * Computes shared section properties for all 7 layer slots (T1-T7).
 *
 * Translates Excel range Z40:AF46.
 * See docs/technical-documentation.md §6 for full formula documentation.
 *
 * Excel cell references:
 *   AA(40+i) = IF(D9>=i, F9, 0)           → thickness t_i       (§6.1)
 *   AB(40+i) = SUM(AA:AA46)+AA/2           → centroid y_i        (§6.2)
 *   AD(40+i) = VLOOKUP(grade, E)           → modulus E_i,XX      (§6.4)
 *   AE(40+i) = ROUND(ABS(AB-CH53/89), 3)   → distance h_i        (§6.5)
 *   AF(40+i) = VLOOKUP(grade, G or G_90)   → shear modulus G_i   (§6.6)
 */
export class SectionProperties {
  static MAX_SLOTS = 7;

  static compute(layup: CLTLayupType): SectionProperty[] {
    const result: SectionProperty[] = [];
    const { layers } = layup;

    const t = new Array<number>(this.MAX_SLOTS).fill(0);
    const theta = new Array<number>(this.MAX_SLOTS).fill(0);

    for (let i = 0; i < this.MAX_SLOTS; i++) {
      t[i] = i < layers.length ? layers[i].thickness : 0;
      theta[i] = i < layers.length ? layers[i].orientation : 0;
    }

    for (let i = 0; i < this.MAX_SLOTS; i++) {
      const hasLayer = i < layers.length;

      const label = `T${i + 1}`;
      const thickness = hasLayer ? layers[i].thickness : 0;

      let centroidY = 0;
      if (thickness !== 0) {
        let sumBelow = 0;
        for (let j = i; j < this.MAX_SLOTS; j++) {
          sumBelow += t[j];
        }
        centroidY = sumBelow + thickness / 2;
      }

      const orientation = hasLayer ? layers[i].orientation : 0;

      let modulusE = 0;
      if (orientation === 0 && thickness > 0) {
        const grade = layers[i].grade;
        const gradeData = GRADE_TABLE[grade];
        if (gradeData) {
          modulusE = gradeData.E;
        }
      }

      let distanceH = 0;
      if (thickness !== 0) {
        const ref = i <= 1 ? EXTERNAL_REF.CH53 : EXTERNAL_REF.CH89;
        distanceH = Math.abs(centroidY - ref);
        distanceH = parseFloat(distanceH.toFixed(3));
      }

      let shearModulusG = 0;
      if (thickness > 0 && hasLayer) {
        const gradeData = GRADE_TABLE[layers[i].grade];
        if (gradeData) {
          shearModulusG = orientation === 0 ? gradeData.G : gradeData.G_90;
        }
      }

      result.push({
        label,
        thickness,
        centroidY,
        orientation,
        modulusE,
        distanceH,
        shearModulusG,
      });
    }

    return result;
  }
}
