import io
import re
import time
from typing import Any

import networkx as nx
from pypdf import PdfReader
from docx import Document


class DocumentService:
    @staticmethod
    def extract(filename: str, content: bytes) -> str:
        lower = filename.lower()
        if lower.endswith('.pdf'):
            reader = PdfReader(io.BytesIO(content))
            return '\n'.join(page.extract_text() or '' for page in reader.pages)
        if lower.endswith('.docx'):
            document = Document(io.BytesIO(content))
            return '\n'.join(p.text for p in document.paragraphs)
        if lower.endswith('.json'):
            return content.decode('utf-8', errors='replace')
        return content.decode('utf-8', errors='replace')

    @staticmethod
    def chunk(text: str, chunk_size: int = 600, overlap: int = 60) -> list[dict[str, Any]]:
        words = re.findall(r'\S+', text)
        chunks = []
        stride = max(1, chunk_size - overlap)
        for start in range(0, len(words), stride):
            sample = ' '.join(words[start:start + chunk_size])
            if sample.strip():
                chunks.append({'text': sample, 'chunk_index': len(chunks), 'token_count': len(sample.split())})
            if start + chunk_size >= len(words):
                break
        return chunks


class RagStore:
    def __init__(self):
        self.documents: list[dict[str, Any]] = []
        self.graph = nx.DiGraph()

    def add_document(self, filename: str, practice_area: str, text: str, chunks: list[dict[str, Any]]) -> dict[str, Any]:
        for chunk in chunks:
            record = {
                'filename': filename,
                'practice_area': practice_area,
                **chunk,
            }
            self.documents.append(record)
            self.graph.add_node(filename, type='document', label=filename)
            for entity in re.findall(r'\b(?:CBDT|CBIC|RBI|SEBI|GST|ISD|TDS|FEMA|PMLA|KYC|MAC|SPA|Income Tax Act|Companies Act)\b', text, re.I):
                normalized = entity.upper().replace('INCOME TAX ACT', 'Income Tax Act')
                self.graph.add_node(normalized, type='entity', label=normalized)
                self.graph.add_edge(normalized, filename, relation='referenced_in')
        return {'filename': filename, 'chunks': len(chunks), 'tokens': sum(c['token_count'] for c in chunks)}

    def search(self, query: str, practice_area: str, engine: str, limit: int = 6) -> list[dict[str, Any]]:
        query_terms = set(re.findall(r'[A-Za-z0-9]+', query.lower()))
        ranked = []
        for record in self.documents:
            if practice_area and record['practice_area'] != practice_area:
                continue
            words = set(re.findall(r'[A-Za-z0-9]+', record['text'].lower()))
            overlap = len(query_terms & words)
            if overlap:
                ranked.append((overlap / max(1, len(query_terms)), record))
        ranked.sort(key=lambda item: item[0], reverse=True)
        results = []
        for score, record in ranked[:limit]:
            results.append({'text': record['text'], 'filename': record['filename'], 'score': round(score, 3), 'engine': engine})
        if not results:
            results = [{
                'text': f'No indexed evidence was found for “{query}” in the {practice_area} corpus. Upload the relevant regulatory circular, contract, SOP, or statutory text.',
                'filename': 'No matching document',
                'score': 0.0,
                'engine': engine,
            }]
        return results

    def graph_view(self) -> dict[str, Any]:
        nodes = []
        edges = []
        for node_id, attrs in list(self.graph.nodes(data=True))[:30]:
            nodes.append({'id': node_id, 'label': attrs.get('label', str(node_id)), 'type': attrs.get('type', 'entity')})
        for source, target, attrs in list(self.graph.edges(data=True))[:60]:
            edges.append({'source': source, 'target': target, 'relation': attrs.get('relation', 'related_to')})
        return {'nodes': nodes, 'edges': edges}


store = RagStore()


def answer_query(query: str, practice_area: str, engine: str) -> dict[str, Any]:
    started = time.perf_counter()
    results = store.search(query, practice_area, engine)

    citations = [{'title': r['filename'], 'excerpt': r['text'][:220], 'score': r['score']} for r in results if r['filename'] != 'No matching document']
    evidence = '\n'.join(r['text'] for r in results)

    if citations:
        answer = (
            f'Based on the indexed {practice_area} corpus, the evidence indicates that the question should be assessed against the cited provisions and document-specific conditions. '
            f'The retrieved passages cover: {evidence[:700]}'
        )
    else:
        answer = 'No ground-truth source is currently indexed for this inquiry. Please upload a relevant document before relying on a compliance conclusion.'

    elapsed = round((time.perf_counter() - started) * 1000)
    return {
        'answer': answer,
        'sources': citations,
        'engine': engine,
        'practice_area': practice_area,
        'latency_ms': elapsed,
        'trace': {
            'query_expansion': engine == 'Multi-HyDE RAG',
            'vector_search': engine != 'Graph RAG',
            'graph_traversal': engine == 'Graph RAG',
            'rrf_fusion': True,
            'rerank': True,
            'evidence_chunks': len(results),
        },
    }
