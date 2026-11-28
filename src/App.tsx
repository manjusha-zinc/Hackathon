import { useRef, useState } from 'react'
import './App.css'

const tabs = [
  { id: 'chat', label: 'Data & Chat', icon: '◫' },
  { id: 'graph', label: 'Knowledge Graph', icon: '◎' },
  { id: 'workflow', label: 'LangGraph Workflow', icon: '⌘' },
  { id: 'telemetry', label: 'Telemetry', icon: '▥' },
  { id: 'benchmark', label: 'Benchmark', icon: '↗' },
]

const graphNodes = [
  { id: 'CBDT', x: 49, y: 38, size: 28, type: 'authority' },
  { id: 'S. 194C', x: 28, y: 24, size: 20, type: 'statute' },
  { id: 'TDS', x: 69, y: 21, size: 23, type: 'concept' },
  { id: 'GST', x: 76, y: 52, size: 21, type: 'concept' },
  { id: 'ISD', x: 64, y: 73, size: 18, type: 'statute' },
  { id: 'Vendor', x: 31, y: 69, size: 19, type: 'entity' },
  { id: 'Circular 10', x: 16, y: 45, size: 16, type: 'document' },
]

function App() {
  const [activeTab, setActiveTab] = useState('chat')
  const [practice, setPractice] = useState('Tax & Regulatory')
  const [engine, setEngine] = useState('Graph RAG')
  const [query, setQuery] = useState('')
  const [messages, setMessages] = useState([
    { role: 'user', text: 'How does the 57th GST Council ruling affect ISD credit allocation for shared services?', time: '10:42' },
    { role: 'assistant', text: 'The 57th GST Council clarification expands ISD scope for shared services and requires allocation using a common formula. Key implications include cross-charge treatment, service attribution, and documentation consistency.', time: '10:42', sources: ['GST Council 57th Meeting — Action Item 14', 'Section 20, CGST Act, 2017', 'Circular 199/11/2023-GST'] },
  ])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const sendQuery = async () => {
    if (!query.trim()) return
    const submittedQuery = query
    setMessages((current) => [...current, { role: 'user', text: submittedQuery, time: 'Now' }])
    setQuery('')

    try {
      const response = await fetch('http://localhost:8000/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: submittedQuery, practice_area: practice, engine }),
      })
      if (!response.ok) throw new Error('Backend unavailable')
      const data = await response.json()
      setMessages((current) => [...current, {
        role: 'assistant',
        text: data.answer,
        time: 'Now',
        sources: (data.sources || []).map((source: { title: string }) => source.title),
      }])
    } catch {
      setMessages((current) => [...current, {
        role: 'assistant',
        text: 'The RAG API is starting or unavailable. The local demonstration remains active; start the FastAPI backend on port 8000 to enable document-grounded responses.',
        time: 'Now',
        sources: [],
      }])
    }
  }

  const uploadFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const form = new FormData()
    Array.from(files).forEach((file) => form.append('files', file))
    form.append('practice_area', practice)
    try {
      await fetch('http://localhost:8000/api/ingest', { method: 'POST', body: form })
      setMessages((current) => [...current, {
        role: 'assistant',
        text: `${files.length} document${files.length > 1 ? 's' : ''} uploaded and prepared for the ${practice} corpus.`,
        time: 'Now',
        sources: Array.from(files).map((file) => file.name),
      }])
    } catch {
      setMessages((current) => [...current, {
        role: 'assistant',
        text: 'Document upload could not reach the RAG API.',
        time: 'Now',
        sources: [],
      }])
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">PwC</div>
          <div>
            <strong>AI Advisory</strong>
            <span>Architecture Suite</span>
          </div>
        </div>

        <nav>
          <p className="nav-label">WORKSPACE</p>
          {tabs.map((tab) => (
            <button key={tab.id} className={`nav-item ${activeTab === tab.id ? 'active' : ''}`} onClick={() => setActiveTab(tab.id)}>
              <span className="nav-icon">{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.id === 'chat' && <b className="nav-live">LIVE</b>}
            </button>
          ))}
        </nav>

        <div className="system-status">
          <div className="status-heading"><span className="status-dot" /> System operational</div>
          <div className="status-row"><span>Neo4j Graph</span><strong>Connected</strong></div>
          <div className="status-row"><span>Qdrant HNSW</span><strong>Connected</strong></div>
          <div className="status-row"><span>Corpus nodes</span><strong>24.8k</strong></div>
        </div>

        <div className="profile">
          <div className="avatar">AK</div>
          <div><strong>Ananya Kapoor</strong><span>Partner — Advisory</span></div>
          <button aria-label="More options">•••</button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <div className="eyebrow">PwC INDIA · ADVISORY PRACTICE</div>
            <h1>{tabs.find((tab) => tab.id === activeTab)?.label}</h1>
          </div>
          <div className="top-actions">
            <button className="icon-button" aria-label="Notifications">♢<span className="notification-dot" /></button>
            <button className="export-button">Export Report <span>↗</span></button>
          </div>
        </header>

        {activeTab === 'chat' && (
          <section className="chat-layout">
            <div className="chat-column">
              <div className="control-strip">
                <label>Practice area
                  <select value={practice} onChange={(e) => setPractice(e.target.value)}>
                    <option>Tax & Regulatory</option><option>Risk Advisory & GRC</option><option>Deal Advisory & Corporate Finance</option>
                  </select>
                </label>
                <label>RAG engine
                  <select value={engine} onChange={(e) => setEngine(e.target.value)}>
                    <option>Standard RAG</option><option>Multi-HyDE RAG</option><option>Graph RAG</option>
                  </select>
                </label>
                <div className="engine-badge"><span /> {engine} ACTIVE</div>
              </div>

              <div className="messages">
                {messages.map((message, index) => (
                  <div className={`message ${message.role}`} key={index}>
                    {message.role === 'assistant' && <div className="assistant-avatar">P</div>}
                    <div className="message-body">
                      {message.role === 'assistant' && <div className="message-author">PwC Advisory AI <span>CONFIDENTIAL</span></div>}
                      <p>{message.text}</p>
                      {'sources' in message && message.sources && (
                        <div className="sources">
                          <span>VERIFIED SOURCES</span>
                          {message.sources.map((source) => <button key={source}>{source}</button>)}
                        </div>
                      )}
                      <time>{message.time}</time>
                    </div>
                  </div>
                ))}
              </div>

              <div className="composer">
                <button className="attach" aria-label="Attach" onClick={() => fileInputRef.current?.click()}>＋</button>
                <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendQuery()} placeholder="Ask a compliance or advisory question…" />
                <button className="send" onClick={sendQuery}>↑</button>
              </div>
            </div>

            <aside className="context-panel">
              <div className="panel-title"><span>Retrieval Context</span><b>6 sources</b></div>
              <div className="retrieval-score"><span>Retrieval confidence</span><strong>94%</strong></div>
              <div className="score-track"><i /></div>
              <div className="source-list">
                {[
                  ['01', 'CGST Act 2017', 'Section 20', '98%'],
                  ['02', 'GST Council Minutes', '57th Meeting', '96%'],
                  ['03', 'CBIC Circular', '199/11/2023-GST', '91%'],
                  ['04', 'Entity Graph', 'ISD → allocates → Vendor', '88%'],
                ].map(([num, title, detail, score]) => (
                  <button className="source-card" key={num}><span className="source-num">{num}</span><div><strong>{title}</strong><small>{detail}</small></div><b>{score}</b></button>
                ))}
              </div>
              <button className="upload-zone" onClick={() => fileInputRef.current?.click()}><span>＋</span><strong>Upload documents</strong><small>PDF, DOCX or JSON · 25 MB max</small></button>
              <input ref={fileInputRef} type="file" accept=".pdf,.docx,.json,.txt" multiple hidden onChange={(event) => uploadFiles(event.target.files)} />
            </aside>
          </section>
        )}

        {activeTab === 'graph' && <KnowledgeGraph />}
        {activeTab === 'workflow' && <Workflow />}
        {activeTab === 'telemetry' && <Telemetry />}
        {activeTab === 'benchmark' && <Benchmark />}
      </main>
    </div>
  )
}

function KnowledgeGraph() {
  const [selected, setSelected] = useState('CBDT')
  return (
    <section className="graph-layout">
      <div className="graph-toolbar">
        <div><span className="toolbar-label">Knowledge domain</span><strong>{selected}</strong></div>
        <div className="legend"><span><i className="authority" /> Authority</span><span><i className="statute" /> Statute</span><span><i className="entity" /> Entity</span></div>
        <button className="compact-button">⌗ Recenter</button>
      </div>
      <div className="graph-canvas">
        <div className="orb"><div className="orb-ring r1" /><div className="orb-ring r2" /><div className="orb-ring r3" /></div>
        {graphNodes.map((node) => (
          <button key={node.id} onClick={() => setSelected(node.id)} className={`graph-node ${node.type} ${selected === node.id ? 'selected' : ''}`} style={{ left: `${node.x}%`, top: `${node.y}%`, width: node.size, height: node.size }}><span>{node.id}</span></button>
        ))}
        <svg className="graph-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1="49" y1="38" x2="28" y2="24" /><line x1="49" y1="38" x2="69" y2="21" /><line x1="49" y1="38" x2="76" y2="52" /><line x1="49" y1="38" x2="64" y2="73" /><line x1="49" y1="38" x2="31" y2="69" /><line x1="28" y1="24" x2="16" y2="45" /><line x1="31" y1="69" x2="16" y2="45" /><line x1="64" y1="73" x2="76" y2="52" />
        </svg>
      </div>
      <aside className="graph-details">
        <span className="panel-kicker">SELECTED NODE</span><h2>{selected}</h2><p>Central regulatory authority and statutory source. 18 linked entities across 4 documents.</p>
        <div className="detail-stat"><span>Outgoing relations</span><strong>12</strong></div><div className="detail-stat"><span>Graph centrality</span><strong>0.87</strong></div><div className="detail-stat"><span>Last indexed</span><strong>2 min ago</strong></div>
        <button className="primary-button">Explore subgraph <span>→</span></button>
      </aside>
    </section>
  )
}

function Workflow() {
  const [enabled, setEnabled] = useState([true, true, true, true, true, true])
  const nodes = ['Query Expansion', 'Vector Search', 'Graph Traversal', 'RRF Fusion', 'Rerank', 'Synthesis']
  const toggle = (index: number) => setEnabled((current) => current.map((value, i) => i === index ? !value : value))
  return (
    <section className="workflow-layout">
      <div className="workflow-canvas">
        <div className="workflow-heading"><div><span className="panel-kicker">LANGGRAPH · LIVE DAG</span><h2>Hybrid retrieval pipeline</h2></div><div className="run-status"><span /> Running</div></div>
        <div className="workflow-flow">
          {nodes.map((node, index) => (
            <div className="workflow-step" key={node}><button onClick={() => toggle(index)} className={`workflow-node ${enabled[index] ? 'enabled' : 'disabled'}`}><span className="step-num">0{index + 1}</span><div><strong>{node}</strong><small>{['Semantic rewrite', 'Qdrant HNSW', 'Neo4j k=2', 'BM25 + dense', 'Cross encoder', 'Cited response'][index]}</small></div><i>{enabled[index] ? '✓' : '—'}</i></button>{index < nodes.length - 1 && <div className="workflow-arrow">→</div>}</div>
          ))}
        </div>
        <div className="pipeline-log"><span>State log</span><code>graph_search.complete → entities=12 · hops=2 · latency=183ms</code></div>
      </div>
      <aside className="workflow-side"><span className="panel-kicker">ACTIVE STATE</span><h2>Graph RAG</h2>{[['Practice area', 'Tax & Regulatory'], ['Retrieval mode', 'Hybrid'], ['Traversal depth', '2 hops'], ['Fusion constant', 'α 60'], ['Status', '6 / 6 nodes']].map(([a,b]) => <div className="detail-stat" key={a}><span>{a}</span><strong>{b}</strong></div>)}</aside>
    </section>
  )
}

function Telemetry() {
  return (
    <section className="telemetry-layout">
      <div className="telemetry-main">
        <div className="section-heading"><div><span className="panel-kicker">SYSTEM CONTROLS</span><h2>Hyperparameters</h2></div><button className="compact-button">Reset to defaults</button></div>
        <div className="parameter-grid">
          {[
            ['Chunk size', '600', 'tokens', 600, 1000], ['Chunk overlap', '60', 'tokens', 60, 120], ['Multi-HyDE count', '3', 'passages', 3, 6], ['Graph hop radius', '2', 'hops', 2, 4], ['RRF constant α', '60', 'constant', 60, 100]
          ].map(([name, value, unit, current, max]) => (
            <div className="parameter-card" key={String(name)}><div><span>{name}</span><strong>{value}<small>{unit}</small></strong></div><div className="range"><i style={{ width: `${Number(current) / Number(max) * 100}%` }} /></div></div>
          ))}
        </div>
      </div>
      <div className="kpi-section">
        <div className="section-heading"><div><span className="panel-kicker">LIVE PERFORMANCE</span><h2>Core KPIs</h2></div><span className="live-pill">● LIVE</span></div>
        <div className="kpi-grid">
          <div className="kpi-card"><span>Retrieval context recall</span><strong>92.4<small>%</small></strong><div className="sparkline"><i /><i /><i /><i /><i /><i /><i /></div></div>
          <div className="kpi-card"><span>Faithfulness score</span><strong>0.96<small>/1.0</small></strong><div className="sparkline"><i /><i /><i /><i /><i /><i /><i /></div></div>
          <div className="kpi-card"><span>Entity resolution accuracy</span><strong>89.7<small>%</small></strong><div className="sparkline"><i /><i /><i /><i /><i /><i /><i /></div></div>
          <div className="kpi-card"><span>End-to-end latency</span><strong>850<small>ms</small></strong><div className="sparkline blue"><i /><i /><i /><i /><i /><i /><i /></div></div>
        </div>
      </div>
    </section>
  )
}

function Benchmark() {
  const rows = [
    ['Simple keyword queries', 'High precision · Low latency', 'Moderate · HyDE overhead', 'Moderate · Graph overhead'],
    ['Multi-hop relational queries', 'Poor · Misses indirect links', 'Moderate · Semantic expansion', 'Superior · k-hop traversal'],
    ['Domain vocabulary mismatch', 'Poor · Exact vector distance', 'Superior · Synthetic terms', 'High · Entity resolution'],
    ['Average latency', '~450 ms', '~1,200 ms', '~850 ms'],
    ['Hallucination risk', 'Moderate', 'Moderate', 'Lowest'],
    ['Best enterprise use case', 'Single-document SOP lookup', 'Vague regulatory inquiries', 'Complex Tax / M&A diligence'],
  ]
  return (
    <section className="benchmark-layout">
      <div className="benchmark-heading"><div><span className="panel-kicker">COMPARATIVE ANALYSIS</span><h2>Architecture performance benchmark</h2></div><div className="benchmark-filters"><button className="selected">All engines</button><button>Last 30 days</button></div></div>
      <div className="benchmark-summary">
        {[['Standard RAG','450 ms','92%','0.82'],['Multi-HyDE RAG','1.2 sec','89%','0.88'],['Graph RAG','850 ms','96%','0.96']].map((item, i) => <div className={`summary-card ${i === 2 ? 'winner' : ''}`} key={item[0]}><div><span>{i === 2 ? '★ RECOMMENDED' : 'VECTOR BASELINE'}</span><h3>{item[0]}</h3></div><div><small>Latency</small><strong>{item[1]}</strong></div><div><small>Recall</small><strong>{item[2]}</strong></div><div><small>Faithfulness</small><strong>{item[3]}</strong></div></div>)}</div>
      <div className="comparison-table"><div className="table-row table-head"><strong>Evaluation metric</strong><strong>Standard vector RAG</strong><strong>Multi-Hypothesis HyDE</strong><strong>Graph RAG · LangGraph</strong></div>{rows.map((row) => <div className="table-row" key={row[0]}><strong>{row[0]}</strong>{row.slice(1).map((cell, i) => <span className={i === 2 ? 'best-cell' : ''} key={cell}>{i === 2 && <b>BEST</b>} {cell}</span>)}</div>)}</div>
    </section>
  )
}

export default App
