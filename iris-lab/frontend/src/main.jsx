import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const colors = {Setosa: '#6d75d1', Versicolor: '#278a81', Virginica: '#b46885'};
const featureIcons = ['↔', '↕', '↔', '↕'];
const percent = value => `${(value * 100).toFixed(1)}%`;
const orderedFeatures = [
  {key: 'sepal_length', label: 'Sepal length', min: 4, max: 8, step: 0.1},
  {key: 'sepal_width', label: 'Sepal width', min: 2, max: 4.5, step: 0.1},
  {key: 'petal_length', label: 'Petal length', min: 1, max: 7, step: 0.1},
  {key: 'petal_width', label: 'Petal width', min: 0.1, max: 2.5, step: 0.1},
];
const sampleValues = [
  {name: 'Setosa', values: [5.1, 3.5, 1.4, 0.2]},
  {name: 'Versicolor', values: [6, 2.7, 4.5, 1.5]},
  {name: 'Virginica', values: [6.5, 3, 5.8, 2.2]},
];

function valuesFor(sample) {
  return Object.fromEntries(orderedFeatures.map((feature, i) => [feature.key, sample.values[i]]));
}

async function api(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

function App() {
  const [values, setValues] = useState(valuesFor(sampleValues[0]));
  const [model, setModel] = useState(null);
  const [modelError, setModelError] = useState('');
  const [result, setResult] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [isStale, setIsStale] = useState(false);
  const [history, setHistory] = useState([]);
  const nextId = useRef(1);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setModelError('');
    api('/api/model', {signal: controller.signal})
      .then(setModel)
      .catch(err => { if (err.name !== 'AbortError') setModelError('Could not connect to Flask. Start the backend and retry.'); });
    return () => controller.abort();
  }, [retry]);

  const features = model?.features ?? orderedFeatures;
  const samples = model?.samples ?? sampleValues;
  const activeSample = samples.find(sample => features.every((f, i) => values[f.key] === sample.values[i]))?.name;

  function changeValues(next) {
    setValues(next);
    setError('');
    setIsStale(Boolean(result));
  }

  async function classify(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const prediction = await api('/api/predict', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(values)
      });
      setResult(prediction);
      setIsStale(false);
      const id = nextId.current++;
      setHistory(old => [{...prediction, id, input: {...values}}, ...old].slice(0, 5));
    } catch (err) {
      setError(err.message || 'Unable to classify. Please check that Flask is running.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><span className="brand-mark" aria-hidden="true">✳</span><span>Iris<span className="brand-light">Lab</span></span></div>
        <div className="connection"><span className={`status-dot ${model ? 'online' : ''}`}></span>{model ? 'Model connected' : 'Model offline'}</div>
      </header>
      <main>
        <section className="intro">
          <div><p className="eyebrow">BOTANICAL MACHINE LEARNING</p><h1>Identify an iris.</h1><p className="intro-copy">Explore how four flower measurements become a species prediction using a trained classification model.</p></div>
          <div className="model-tag"><span className="tag-label">ALGORITHM</span><strong>{model?.model ?? 'Logistic regression'}</strong><span>Standardized features · 3 classes</span></div>
        </section>
        {modelError && <div className="alert" role="alert">{modelError} <button onClick={() => setRetry(n => n + 1)}>Retry connection</button></div>}
        <section className="stats" aria-label="Model evaluation">
          <article><span>Test accuracy</span><strong>{model ? percent(model.accuracy) : '—'}</strong><small>Held-out test set</small></article>
          <article><span>Macro F1 score</span><strong>{model ? percent(model.macro_f1) : '—'}</strong><small>Across all species</small></article>
          <article><span>Samples</span><strong>{model?.total_samples ?? '—'}</strong><small>{model ? `${model.training_samples} train / ${model.test_samples} test` : 'Iris dataset'}</small></article>
        </section>
        <div className="workspace">
          <section className="panel measurements">
            <div className="section-head"><div><h2>Flower measurements</h2><p>Set the four measurements in centimeters.</p></div><span className="unit">cm</span></div>
            <div className="examples"><span>Try an example</span><div className="example-buttons">{samples.map(sample => <button type="button" key={sample.name} aria-pressed={activeSample === sample.name} className={activeSample === sample.name ? 'active' : ''} disabled={pending} onClick={() => changeValues(valuesFor(sample))}>{sample.name}</button>)}</div></div>
            <form onSubmit={classify}>
              {features.map((feature, index) => {
                const fill = (values[feature.key] - feature.min) / (feature.max - feature.min) * 100;
                return <div className="feature" key={feature.key}>
                  <div className="feature-label"><label htmlFor={feature.key}><span className="measure-icon" aria-hidden="true">{featureIcons[index]}</span>{feature.label}</label><output htmlFor={feature.key}>{Number(values[feature.key]).toFixed(1)} <small>cm</small></output></div>
                  <input type="range" id={feature.key} min={feature.min} max={feature.max} step={feature.step} value={values[feature.key]} disabled={pending} onChange={e => changeValues({...values, [feature.key]: Number(e.target.value)})} style={{'--fill': `${fill}%`}} />
                  <div className="range-labels"><span>{feature.min.toFixed(1)}</span><span>{feature.max.toFixed(1)}</span></div>
                </div>;
              })}
              {error && <p className="error" role="alert">{error}</p>}
              <button className="primary" disabled={pending} type="submit">{pending ? 'Classifying…' : 'Predict species'}<span aria-hidden="true"> ↗</span></button>
            </form>
          </section>
          <section className="panel prediction" aria-live="polite">
            <div className="section-head"><div><h2>Prediction</h2><p>Model output and class probabilities</p></div><span className="live-tag">{result && !isStale ? 'COMPLETE' : 'READY'}</span></div>
            {result ? <>
              {isStale && <p className="stale">Measurements changed. Classify again to update this result.</p>}
              <div className="result-highlight" style={{'--species-color': colors[result.species]}}>
                <span className="result-flower" aria-hidden="true">✿</span>
                <div><span>PREDICTED SPECIES</span><h3>Iris {result.species.toLowerCase()}</h3><p>{percent(result.confidence)} model probability</p></div>
              </div>
              <div className="probabilities">
                <h3>Class probabilities</h3>
                {result.probabilities.map(item => <div className="probability" key={item.species}><div><span><i style={{background: colors[item.species]}}></i>{item.species}</span><strong>{percent(item.probability)}</strong></div><div className="track"><div style={{width: `${100 * item.probability}%`, background: colors[item.species]}}></div></div></div>)}
              </div>
            </> : <div className="empty"><span className="empty-icon" aria-hidden="true">✳</span><h3>Awaiting a prediction</h3><p>Choose an example or adjust the measurements and select Predict species.</p></div>}
            <p className="note">Probabilities reflect the model's estimates and are not a guarantee of correct identification.</p>
          </section>
        </div>
        <section className="bottom-grid">
          <article className="panel evaluation">
            <div className="section-head"><div><h2>Evaluation</h2><p>Confusion matrix on the held-out test data.</p></div></div>
            {model ? <div className="matrix-wrap"><table className="matrix"><caption>Rows: actual species · columns: predicted species</caption><thead><tr><th scope="col">Actual / Pred.</th>{model.species.map(s => <th scope="col" key={s}>{s}</th>)}</tr></thead><tbody>{model.confusion_matrix.map((row, i) => <tr key={model.species[i]}><th scope="row">{model.species[i]}</th>{row.map((number, j) => <td className={i === j ? 'diagonal' : ''} key={j}>{number}</td>)}</tr>)}</tbody></table></div> : <p>Evaluation will appear when connected.</p>}
          </article>
          <article className="panel history">
            <div className="section-head"><div><h2>Recent predictions</h2><p>Last five results from this session.</p></div>{history.length > 0 && <button className="clear" onClick={() => setHistory([])}>Clear</button>}</div>
            {history.length ? <ul>{history.map(entry => <li key={entry.id}><span className="history-dot" style={{background: colors[entry.species]}}/><div><strong>{entry.species}</strong><small>{features.map(f => Number(entry.input[f.key]).toFixed(1)).join(' / ')} cm</small></div><span>{percent(entry.confidence)}</span></li>)}</ul> : <div className="history-empty">Your predictions will appear here.</div>}
          </article>
        </section>
      </main>
      <footer><strong>IrisLab</strong><span>React · Flask · scikit-learn · Educational ML project</span></footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
