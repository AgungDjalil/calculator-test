import { useState } from 'react';
import { InputForm } from './components/InputForm';
import { ResultPanel } from './components/ResultPanel';
import { PanelProperties } from './services/PanelProperties';
import { CLTLayupType, createDefaultLayup } from './models/CLTLayupType';
import { PanelPropertiesType } from './models/PanelPropertiesType';
import { LayupValidator } from './validators/LayupValidator';

function App() {
  const [result, setResult] = useState<PanelPropertiesType | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [layup, _setLayup] = useState<CLTLayupType>(createDefaultLayup());

  const handleCalculate = (formLayup: CLTLayupType) => {
    const validator = new LayupValidator();
    const validationErrors = validator.validate(formLayup);

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setResult(null);
      return;
    }

    setErrors([]);
    const calculator = new PanelProperties();
    try {
      const calcResult = calculator.calculate(formLayup);
      setResult(calcResult);
    } catch (e) {
      setErrors([(e as Error).message]);
    }
  };

  return (
    <div className="container py-4">
      <h1 className="mb-4">CLT Panel Properties Calculator</h1>
      <div className="row">
        <div className="col-lg-5 mb-4">
          <InputForm
            layup={layup}
            onCalculate={handleCalculate}
            errors={errors}
          />
        </div>
        <div className="col-lg-7">
          <ResultPanel result={result} />
        </div>
      </div>
    </div>
  );
}

export default App;
