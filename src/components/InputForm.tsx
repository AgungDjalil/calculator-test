import { useState } from 'react';
import { CLTLayupType, AnalyticalMethod } from '../models/CLTLayupType';
import { LayerEditor } from './LayerEditor';
import { METHOD_CONSTRAINTS } from '../utils/constants';

interface InputFormProps {
  layup: CLTLayupType;
  onCalculate: (layup: CLTLayupType) => void;
  errors: string[];
}

export function InputForm({ layup, onCalculate, errors }: InputFormProps) {
  const [form, setForm] = useState<CLTLayupType>({ ...layup, layers: [...layup.layers] });

  const updateMethod = (method: AnalyticalMethod) => {
    setForm({ ...form, analyticalMethod: method });
  };

  const updateLayers = (layers: typeof form.layers) => {
    setForm({ ...form, layers });
  };

  const maxLayers = METHOD_CONSTRAINTS[form.analyticalMethod].max;

  return (
    <div className="card">
      <div className="card-body">
        <h5 className="card-title">CLT Layup Input</h5>

        <div className="mb-3">
          <label className="form-label fw-semibold">Analytical Method</label>
          <div>
            <div className="form-check form-check-inline">
              <input
                className="form-check-input"
                type="radio"
                id="method-sa"
                checked={form.analyticalMethod === 'Shear Analogy'}
                onChange={() => updateMethod('Shear Analogy')}
              />
              <label className="form-check-label" htmlFor="method-sa">Shear Analogy</label>
            </div>
            <div className="form-check form-check-inline">
              <input
                className="form-check-input"
                type="radio"
                id="method-gamma"
                checked={form.analyticalMethod === 'Gamma'}
                onChange={() => updateMethod('Gamma')}
              />
              <label className="form-check-label" htmlFor="method-gamma">Gamma</label>
            </div>
          </div>
        </div>

        <div className="row mb-3">
          <div className="col">
            <label className="form-label">Length (m)</label>
            <input
              type="number"
              className="form-control"
              value={form.length}
              min={0.1}
              step={0.1}
              onChange={(e) => setForm({ ...form, length: Number(e.target.value) })}
            />
          </div>
          <div className="col">
            <label className="form-label">beff (mm)</label>
            <input
              type="number"
              className="form-control"
              value={form.effectiveWidth}
              min={1}
              onChange={(e) => setForm({ ...form, effectiveWidth: Number(e.target.value) })}
            />
          </div>
        </div>

        <LayerEditor
          layers={form.layers}
          onChange={updateLayers}
          maxLayers={maxLayers}
        />

        {errors.length > 0 && (
          <div className="alert alert-danger py-2">
            {errors.map((e, i) => (
              <div key={i} className="small">{e}</div>
            ))}
          </div>
        )}

        <button
          className="btn btn-primary w-100 mt-2"
          onClick={() => onCalculate(form)}
        >
          Calculate
        </button>
      </div>
    </div>
  );
}
