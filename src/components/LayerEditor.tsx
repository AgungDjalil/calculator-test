import { CLTLayerType } from '../models/CLTLayerType';
import { GRADE_NAMES } from '../utils/constants';

interface LayerEditorProps {
  layers: CLTLayerType[];
  onChange: (layers: CLTLayerType[]) => void;
  maxLayers: number;
}

export function LayerEditor({ layers, onChange, maxLayers }: LayerEditorProps) {
  const updateLayer = (index: number, field: keyof CLTLayerType, value: string | number) => {
    const updated = layers.map((layer, i) => {
      if (i !== index) return layer;
      return { ...layer, [field]: field === 'grade' ? value : Number(value) };
    });
    onChange(updated);
  };

  const addLayer = () => {
    if (layers.length >= maxLayers) return;
    const lastGrade = layers.length > 0 ? layers[layers.length - 1].grade : 'MGP10';
    onChange([...layers, { grade: lastGrade, thickness: 35, orientation: 0 }]);
  };

  const removeLayer = (index: number) => {
    if (layers.length <= 1) return;
    onChange(layers.filter((_, i) => i !== index));
  };

  return (
    <div className="mb-3">
      <label className="form-label fw-semibold">Layers</label>
      {layers.map((layer, i) => (
        <div key={i} className="row g-2 mb-2 align-items-center">
          <div className="col-1">
            <span className="badge bg-secondary">{i + 1}</span>
          </div>
          <div className="col-4">
            <select
              className="form-select form-select-sm"
              value={layer.grade}
              onChange={(e) => updateLayer(i, 'grade', e.target.value)}
            >
              {GRADE_NAMES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div className="col-3">
            <input
              type="number"
              className="form-control form-control-sm"
              value={layer.thickness}
              min={1}
              onChange={(e) => updateLayer(i, 'thickness', e.target.value)}
            />
          </div>
          <div className="col-3">
            <select
              className="form-select form-select-sm"
              value={layer.orientation}
              onChange={(e) => updateLayer(i, 'orientation', e.target.value)}
            >
              <option value={0}>0°</option>
              <option value={90}>90°</option>
            </select>
          </div>
          <div className="col-1">
            {layers.length > 1 && (
              <button
                className="btn btn-outline-danger btn-sm"
                onClick={() => removeLayer(i)}
              >
                ×
              </button>
            )}
          </div>
        </div>
      ))}
      {layers.length < maxLayers && (
        <button className="btn btn-outline-primary btn-sm mt-1" onClick={addLayer}>
          + Add Layer
        </button>
      )}
    </div>
  );
}
