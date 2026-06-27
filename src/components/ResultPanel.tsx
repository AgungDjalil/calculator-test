import { PanelPropertiesType } from '../models/PanelPropertiesType';

interface ResultPanelProps {
  result: PanelPropertiesType | null;
}

function formatEI(value: number): string {
  if (value >= 1e12) return `${(value / 1e12).toFixed(6)} × 10¹²`;
  if (value >= 1e9) return `${(value / 1e9).toFixed(6)} × 10⁹`;
  return value.toFixed(2);
}

export function ResultPanel({ result }: ResultPanelProps) {
  if (!result) return null;

  const showShearAnalogy = result.selectedMethod === 'Shear Analogy';
  const showGamma = result.selectedMethod === 'Gamma';

  return (
    <div>
      <div className="card mb-3">
        <div className="card-body">
          <h5 className="card-title">Bending Stiffness (EI)eff</h5>
          <h3 className="text-primary mb-0">
            {formatEI(result.effectiveBendingStiffness)} N-mm²/m
          </h3>
        </div>
      </div>

      {showShearAnalogy && (
        <div className="card mb-3">
          <div className="card-body">
            <h5 className="card-title">Shear Analogy Method — Section Properties</h5>
            <div className="table-responsive">
              <table className="table table-sm table-bordered">
                <thead className="table-light">
                  <tr>
                    <th>Layer</th>
                    <th>tᵢ (mm)</th>
                    <th>yᵢ (mm)</th>
                    <th>θᵢ (°)</th>
                    <th>Eᵢ,XX (MPa)</th>
                    <th>hᵢ (mm)</th>
                    <th>Gᵢ (MPa)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.sectionProperties.map((sp, i) => (
                    <tr key={i}>
                      <td>{sp.label}</td>
                      <td>{sp.thickness}</td>
                      <td>{sp.centroidY.toFixed(1)}</td>
                      <td>{sp.orientation}</td>
                      <td>{sp.modulusE}</td>
                      <td>{sp.distanceH.toFixed(1)}</td>
                      <td>{sp.shearModulusG}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {showShearAnalogy && (
        <div className="card mb-3">
          <div className="card-body">
            <h5 className="card-title">Shear Analogy Method — Bending Stiffness</h5>
            <div className="table-responsive">
              <table className="table table-sm table-bordered">
                <thead className="table-light">
                  <tr>
                    <th>Layer</th>
                    <th>b·tᵢ³/12 (mm⁴)</th>
                    <th>b·tᵢ·hᵢ² (mm⁴)</th>
                    <th>Eᵢ,XX (MPa)</th>
                    <th>Eᵢ·Iᵢ (N-mm²/m)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.shearAnalogyStiffness.map((s, i) => (
                    <tr key={i}>
                      <td>{s.label}</td>
                      <td>{s.localInertia.toFixed(1)}</td>
                      <td>{s.steinerTerm.toFixed(2)}</td>
                      <td>{s.modulusE}</td>
                      <td>{s.eiEffective.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="table-light fw-semibold">
                  <tr>
                    <td colSpan={4}>Σ Eᵢ·Iᵢ (XX-direction)</td>
                    <td>{result.shearAnalogyEIeff.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {showGamma && (
        <div className="card mb-3">
          <div className="card-body">
            <h5 className="card-title">Gamma Method — Effective Layers</h5>
            <div className="table-responsive">
              <table className="table table-sm table-bordered">
                <thead className="table-light">
                  <tr>
                    <th></th>
                    <th>Eᵢ,XX (MPa)</th>
                    <th>dᵢ (mm)</th>
                    <th>b/dᵢ,ᵢ₊₁</th>
                    <th>Aᵢ (mm²)</th>
                    <th>GR,ᵢ,ᵢ₊₁ (MPa)</th>
                    <th>gᵢ</th>
                    <th>aᵢ (mm)</th>
                    <th>b·tᵢ³/12 (mm⁴)</th>
                    <th>b·tᵢ·aᵢ² (mm⁴)</th>
                    <th>EI (N-mm²/m)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.gammaEffectiveLayers.map((g, i) => (
                    <tr key={i}>
                      <td>{g.label}</td>
                      <td>{g.modulusE}</td>
                      <td>{g.thickness}</td>
                      <td>{g.ratioBD}</td>
                      <td>{g.area}</td>
                      <td>{g.shearModulusGR}</td>
                      <td>{typeof g.gammaFactor === 'number' ? g.gammaFactor.toFixed(6) : g.gammaFactor}</td>
                      <td>{typeof g.distanceA === 'number' ? g.distanceA.toFixed(6) : g.distanceA}</td>
                      <td>{typeof g.localInertia === 'number' ? g.localInertia.toFixed(2) : g.localInertia}</td>
                      <td>{typeof g.steinerTerm === 'number' ? g.steinerTerm.toFixed(2) : g.steinerTerm}</td>
                      <td>{typeof g.eiEffective === 'number' ? g.eiEffective.toFixed(2) : g.eiEffective}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="table-light fw-semibold">
                  <tr>
                    <td colSpan={10}>Σ EI (Gamma)</td>
                    <td>{result.gammaEIeff.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
