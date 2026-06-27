import { CLTLayupType } from '../models/CLTLayupType';
import { GRADE_NAMES, METHOD_CONSTRAINTS } from '../utils/constants';

export class LayupValidator {
  validate(layup: CLTLayupType): string[] {
    const errors: string[] = [];
    const { layers, analyticalMethod } = layup;

    if (layers.length < 1) {
      errors.push('Add at least one layer.');
      return errors;
    }

    const constraint = METHOD_CONSTRAINTS[analyticalMethod];

    if (layers.length < constraint.min || layers.length > constraint.max) {
      errors.push(
        `${analyticalMethod} method supports ${constraint.min} to ${constraint.max} layers. Current: ${layers.length}.`
      );
    }

    if (layers.length <= 0) {
      errors.push('Layer count must be positive.');
    }

    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];

      if (!layer.grade || !GRADE_NAMES.includes(layer.grade)) {
        errors.push(`Layer ${i + 1}: select a valid grade.`);
      }

      if (typeof layer.thickness !== 'number' || layer.thickness <= 0) {
        errors.push(`Layer ${i + 1}: thickness must be a positive number.`);
      }

      if (![0, 90].includes(layer.orientation)) {
        errors.push(`Layer ${i + 1}: orientation must be 0 or 90.`);
      }
    }

    if (analyticalMethod === 'Shear Analogy') {
      const isSymmetric = this.checkSymmetric(layers.map((l) => l.orientation));
      if (!isSymmetric) {
        errors.push('Shear Analogy requires symmetric layup (e.g., 0/90/0/90/0).');
      }
    }

    if (typeof layup.length !== 'number' || layup.length <= 0) {
      errors.push('Length must be a positive number.');
    }

    if (typeof layup.effectiveWidth !== 'number' || layup.effectiveWidth <= 0) {
      errors.push('Effective width (beff) must be a positive number.');
    }

    return errors;
  }

  private checkSymmetric(orientations: number[]): boolean {
    const len = orientations.length;
    for (let i = 0; i < len; i++) {
      if (orientations[i] !== orientations[len - 1 - i]) {
        return false;
      }
    }
    return true;
  }
}
