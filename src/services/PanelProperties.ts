import { CLTLayupType } from '../models/CLTLayupType';
import { PanelPropertiesType } from '../models/PanelPropertiesType';
import { LayupValidator } from '../validators/LayupValidator';
import { SectionProperties } from './SectionProperties';
import { ShearAnalogyCalculator } from './ShearAnalogyCalculator';
import { GammaCalculator } from './GammaCalculator';

/**
 * Orchestrates the full CLT panel calculation pipeline.
 *
 * 1. Validates input via LayupValidator
 * 2. Computes shared section properties via SectionProperties
 * 3. Runs both Shear Analogy and Gamma methods (both always compute)
 * 4. Selects the active result based on user's method choice
 *
 * See docs/technical-documentation.md §11.4 for architecture details.
 */
export class PanelProperties {
  private validator = new LayupValidator();

  calculate(layup: CLTLayupType): PanelPropertiesType {
    const errors = this.validator.validate(layup);
    if (errors.length > 0) {
      throw new Error(errors.join('\n'));
    }

    const sectionProperties = SectionProperties.compute(layup);

    const shearAnalogyResult = ShearAnalogyCalculator.calc(layup, sectionProperties);
    const gammaResult = GammaCalculator.calc(layup, sectionProperties);

    const effectiveBendingStiffness =
      layup.analyticalMethod === 'Shear Analogy'
        ? shearAnalogyResult.totalEIeff
        : gammaResult.totalEIeff;

    return {
      grade: layup.layers[0]?.grade ?? '',
      totalLayers: layup.layers.length,
      length: layup.length,
      beff: layup.effectiveWidth,
      selectedMethod: layup.analyticalMethod,
      sectionProperties,
      shearAnalogyStiffness: shearAnalogyResult.stiffness,
      shearAnalogyEIeff: shearAnalogyResult.totalEIeff,
      gammaEffectiveLayers: gammaResult.effectiveLayers,
      gammaEIeff: gammaResult.totalEIeff,
      effectiveBendingStiffness,
    };
  }
}
