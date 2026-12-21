import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {
  Shield, ScanLine, MessageSquareText, AlertTriangle, CheckCircle2, Clock3,
  BarChart3, ChevronRight, ArrowUpRight, Trash2, RefreshCw, ShieldAlert,
  Info, Link2, Gift, KeyRound, Banknote, Megaphone, Smartphone, Layers3
} from 'lucide-react';
import './styles.css';

const EXAMPLES = [
  {name:'Suspicious reward', type:'warning', text:'Congratulations! You have won a cash prize. Call now to claim your FREE reward before the offer expires today.'},
  {name:'Account alert', type:'warning', text:'URGENT: Your account has been suspended. Verify your identity and enter your verification code at https://example.invalid immediately.'},
  {name:'Everyday message', type:'normal', text:'Hey, are we still meeting at the library after class? I can bring the notes.'}
];
const ICONS = {urgency:Clock3, reward:Gift, payment:Banknote, credentials:KeyRound, link:Link2, impersonation:Smartphone};
const pct = n => `${(n*100).toFixed(1)}%`;
const format = n => new Intl.NumberFormat('en-US').format(n);

async function api(path, options) {
  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error('Cannot reach the Flask backend. Check that it is running.');
  }
  let data;
  try {data = await response.json();} catch {throw new Error('The API returned an unexpected response.');}
  if (!response.ok) throw new Error(data.error || 'The request failed.');
  return data;
}

function Metric({label, value, note, icon:Icon}) {
  return <article className="metric"><div className="metric-top"><span>{label}</span><div className="metric-icon"><Icon size={17}/></div></div><strong>{value}</strong><small>{note}</small></article>;
}

function App() {
  const [message, setMessage] = useState('');
  const [result, setResult] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [connectionError, setConnectionError] = useState('');
  const [connecting, setConnecting] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);
  const [history, setHistory] = useState([]);
  const count = useRef(0);
  const editor = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    setConnecting(true);
    setConnectionError('');
    api('/api/metrics', {signal:controller.signal})
      .then(data => {setMetrics(data); setConnecting(false);})
      .catch(e => {if (!controller.signal.aborted) {setConnectionError(e.message);setConnecting(false);}});
    return () => controller.abort();
  },[attempt]);

  function updateMessage(value) {
    setMessage(value.slice(0,2000));
    setError('');
    setStale(Boolean(result));
  }
  function reset() {
    setMessage('');setResult(null);setStale(false);setError('');editor.current?.focus();
  }
  async function scan(event) {
    event.preventDefault();
    if (!message.trim()) {setError('Please enter a message first.');return;}
    setPending(true);
    setError('');
    try {
      const data = await api('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message})});
      setResult(data);setStale(false);
      const record = {id:++count.current, label:data.label, score:data.spam_score, flags:data.indicators.length, time:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})};
      setHistory(old => [record,...old].slice(0,8));
    } catch(e) {setError(e.message);}
    finally {setPending(false);}
  }
  const spam = result?.label === 'spam';
  return (
    <div className="site">
      <header className="topbar">
        <div className="topbar-inner">
          <a href="#scanner" className="logo" aria-label="SpamShield AI home"><span className="logo-box"><Shield size={24} strokeWidth={2.3}/></span><span>SpamShield<span className="logo-ai"> AI</span></span></a>
          <nav aria-label="Main navigation"><a href="#scanner" className="nav-link">Scanner</a><a href="#performance" className="nav-link">Model performance</a></nav>
          <span className={`status ${metrics && !connectionError ? 'connected' : ''}`}><i/>{connecting ? 'Connecting' : metrics && !connectionError ? 'Model online' : 'Model offline'}</span>
        </div>
      </header>
      <main id="scanner">
        <section className="hero">
          <div className="hero-text"><div className="hero-kicker"><ScanLine size={16}/> MESSAGE RISK ANALYSIS</div><h1>Think before<br className="hero-break"/> you click<span>.</span></h1><p>Analyze suspicious messages for spam patterns and common warning signs using a trained machine learning model.</p></div>
          <div className="hero-side"><div className="hero-symbol"><Shield size={90} strokeWidth={1.1}/><div className="scan-mark"><ScanLine size={30}/></div></div><div className="hero-meta"><span><i/> NLP CLASSIFIER</span><strong>TF-IDF + Logistic Regression</strong><small>No third-party prediction API</small></div></div>
        </section>
        {connectionError && <div className="connection-error" role="alert"><AlertTriangle size={18}/><span>{connectionError}</span><button onClick={()=>setAttempt(n=>n+1)}><RefreshCw size={14}/> Retry</button></div>}
        <section className="metrics" aria-label="Machine learning evaluation">
          <Metric label="Test accuracy" value={metrics ? pct(metrics.accuracy) : '—'} note="Correct classifications" icon={Shield}/>
          <Metric label="Spam precision" value={metrics ? pct(metrics.precision) : '—'} note="Correct spam alerts" icon={ScanLine}/>
          <Metric label="Spam recall" value={metrics ? pct(metrics.recall) : '—'} note="Spam detected in test set" icon={AlertTriangle}/>
          <Metric label="Unique samples" value={metrics ? format(metrics.unique_records) : '—'} note="After deduplication" icon={Layers3}/>
        </section>
        <section className="workbench" aria-label="Message scanner">
          <article className="panel compose">
            <div className="panel-heading"><span className="panel-icon"><MessageSquareText size={22}/></span><div><h2>Scan a message</h2><p>Paste text from an SMS or message.</p></div></div>
            <form onSubmit={scan}>
              <div className="input-head"><label htmlFor="message">Message content</label><button type="button" className="text-btn" onClick={reset} disabled={pending || (!message && !result)}><Trash2 size={13}/> Clear</button></div>
              <textarea id="message" ref={editor} value={message} onChange={e=>updateMessage(e.target.value)} maxLength={2000} disabled={pending} placeholder="Paste the message you want to check…" rows={7}/>
              <div className="under-input"><span><Shield size={13}/> Avoid entering sensitive information</span><span>{message.length}/2000</span></div>
              <div className="examples"><span>Try an example</span><div>{EXAMPLES.map(ex=><button key={ex.name} type="button" disabled={pending} onClick={()=>updateMessage(ex.text)} className={message===ex.text?'selected':''}>{ex.type==='normal'?<CheckCircle2 size={13}/>:<AlertTriangle size={13}/>} {ex.name}</button>)}</div></div>
              {error && <div className="input-error" role="alert">{error}</div>}
              <button className="scan-button" type="submit" disabled={pending || !message.trim()}><ScanLine size={20}/>{pending?'Analyzing…':'Analyze message'}<ChevronRight size={20}/></button>
            </form>
          </article>
          <article className="panel result" aria-live="polite">
            <div className="panel-heading"><span className="panel-icon"><ShieldAlert size={22}/></span><div><h2>Analysis result</h2><p>Estimated likelihood and warning signs.</p></div></div>
            {!result ? <div className="empty"><div className="empty-symbol"><ScanLine size={50} strokeWidth={1.5}/></div><h3>No scan yet</h3><p>Enter a message and analyze it to see the model's prediction and detected indicators.</p></div> : <>
              {stale && <div className="stale"><Info size={15}/> Message changed. Scan again to update this result.</div>}
              <div className={`verdict ${spam?'risky':'lower'}`}><div className="verdict-head"><span className="verdict-icon">{spam?<AlertTriangle size={27}/>:<Info size={27}/>}</span><div><span className="verdict-kicker">MODEL PREDICTION</span><h3>{spam?'Likely spam':'Lower spam likelihood'}</h3><p>{spam?'Pause and verify before taking action.':'This result does not prove the message is safe.'}</p></div></div><div className="score-label"><span>Estimated spam score</span><strong>{pct(result.spam_score)}</strong></div><div className="score-track" role="meter" aria-label="Estimated spam score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(result.spam_score*100)}><div style={{width:`${result.spam_score*100}%`}}/></div><div className="score-scale"><span>Lower</span><span>Higher</span></div></div>
              <div className="indicators"><div className="indicators-title"><h3>Warning indicators</h3><span>{result.indicators.length} detected</span></div>{result.indicators.length ? <ul>{result.indicators.map(cue=>{const Icon = ICONS[cue.id] || Megaphone;return <li key={cue.id}><span className="cue-icon"><Icon size={18}/></span><div><strong>{cue.title}</strong><p>{cue.advice}</p></div></li>})}</ul>:<p className="no-flags"><Info size={15}/> No rule-based indicators found. Unknown scam tactics may still be present.</p>}</div>
            </>}
            <div className="disclaimer"><Info size={17}/><p>This tool estimates historical SMS spam patterns, not verified fraud or sender identity. Message text is processed by the app backend. Never rely on a score alone when deciding whether to click, pay, or share information.</p></div>
          </article>
        </section>
        <section className="secondary-grid" id="performance">
          <article className="panel performance">
            <div className="panel-heading"><span className="panel-icon"><BarChart3 size={22}/></span><div><h2>Model performance</h2><p>Held-out test set · no training rows reused.</p></div></div>
            {metrics ? <><div className="small-metrics"><div><span>Spam F1 score</span><strong>{pct(metrics.f1)}</strong></div><div><span>ROC-AUC</span><strong>{metrics.roc_auc.toFixed(3)}</strong></div><div><span>Test samples</span><strong>{format(metrics.test_samples)}</strong></div></div><table className="matrix"><caption>Confusion matrix — actual rows, predicted columns</caption><thead><tr><th scope="col">Actual / Predicted</th><th scope="col">Regular</th><th scope="col">Spam</th></tr></thead><tbody>{metrics.confusion_matrix.map((row, i)=><tr key={i}><th scope="row">{i===0?'Regular':'Spam'}</th>{row.map((num,j)=><td key={j} className={i===j?'correct':'incorrect'}>{num}</td>)}</tr>)}</tbody></table><p className="data-source">Data: <a href={metrics.source} target="_blank" rel="noreferrer">UCI SMS Spam Collection <ArrowUpRight size={12}/></a>. Stratified 80/20 split.</p></>:<p className="muted">Connect to the backend to view model metrics.</p>}
          </article>
          <article className="panel session">
            <div className="panel-heading"><span className="panel-icon"><Clock3 size={22}/></span><div><h2>Session history</h2><p>Last 8 scans; no message text is retained.</p></div>{history.length>0&&<button className="text-btn history-clear" onClick={()=>setHistory([])}><Trash2 size={14}/> Clear</button>}</div>
            {!history.length ? <div className="history-empty"><Clock3 size={26}/><strong>No recent scans</strong><span>Your analysis summaries will appear here.</span></div>:<ul className="history-list">{history.map(row=><li key={row.id}><span className={`history-symbol ${row.label==='spam'?'risky':'lower'}`}>{row.label==='spam'?<AlertTriangle size={17}/>:<Info size={17}/>}</span><div><strong>{row.label==='spam'?'Likely spam':'Lower spam likelihood'}</strong><small>{row.time} · {row.flags} indicator{row.flags===1?'':'s'}</small></div><strong>{pct(row.score)}</strong></li>)}</ul>}
          </article>
        </section>
        <section className="how"><div className="panel-heading"><span className="panel-icon"><Layers3 size={22}/></span><div><h2>How the model works</h2><p>Three steps from plain text to a classification.</p></div></div><div className="steps"><div><span>01</span><h3>Text preprocessing</h3><p>Normalize and learn numerical word and character features using TF-IDF.</p></div><ChevronRight className="step-arrow"/><div><span>02</span><h3>Model prediction</h3><p>Logistic regression estimates whether the message resembles labeled spam.</p></div><ChevronRight className="step-arrow"/><div><span>03</span><h3>Risk review</h3><p>Show the estimated score alongside independent warning cues.</p></div></div></section>
      </main>
      <footer><span>SpamShield AI</span><span>Educational project · React · Flask · scikit-learn</span></footer>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<App/>);
