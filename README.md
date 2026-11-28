# PwC India AI Advisory Architecture Suite

A responsive React and FastAPI demonstration of a domain-grounded RAG architecture for Tax, Risk/GRC, and Deal Advisory.

## Features

- Five-tab enterprise workspace
- PDF, DOCX, JSON, and text ingestion
- Standard RAG, HyDE-style, and graph-oriented retrieval modes
- Document-grounded chat responses with citations
- Interactive knowledge graph and LangGraph-style workflow canvas
- Hyperparameter telemetry and comparative benchmark views
- In-memory corpus and NetworkX graph for lightweight local operation

## Run locally

Install frontend dependencies:

```bash
npm install
npm run dev
```

Create the Python 3.12 backend environment:

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
.venv/bin/uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```

Frontend: http://localhost:5173

API: http://localhost:8000

API documentation: http://localhost:8000/docs

## Key API endpoints

- `GET /api/health`
- `POST /api/ingest`
- `POST /api/query`
- `GET /api/graph`
- `GET /api/telemetry`
- `GET /api/benchmark`

The included backend is intentionally lightweight and uses local in-memory retrieval. Neo4j, Qdrant, OpenAI, LangChain, and LangGraph integrations can be configured as optional production services.

## Build

```bash
npm run build
```
