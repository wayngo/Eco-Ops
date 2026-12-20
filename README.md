# Eco-Ops

Eco-Ops is an AI-assisted environmental reporting command center. A resident can submit a report by voice or text, resolve an ambiguous location, and receive a streamed briefing that separates reporter observations from dated local reporting guidance.

The project demonstrates an evidence-first AI workflow: jurisdiction is confirmed before retrieval, guide editions are selected by event date, guidance claims link to published sections, and the full run is observable through structured streaming and evaluation artifacts.

## What the demo does

1. Accepts a typed report or an editable browser voice transcript.
2. Assigns a stable report ID and preserves the original report text and event time.
3. Extracts the observed hazard and location.
4. Pauses when a location maps to multiple jurisdictions.
5. Resumes the same report after the reviewer confirms a jurisdiction.
6. Retrieves reporting guidance filtered by jurisdiction and effective date.
7. Streams Impact, Clarification, Reporting Guidance, Evidence Retrieval, and Briefing stages to the React interface.
8. Shows a map location, observations, briefing text, and links to the applicable published guide section.

Operational dispatch and emergency decision-making are outside this version's scope.

## System architecture

The high-level system flow is documented in [Eco-Ops system architecture](docs/eco-ops-system-architecture.excalidraw). The rendered view is included below; open the source file in [Excalidraw](https://excalidraw.com) to inspect or edit it.

<p align="center">
  <img src="docs/eco-ops-system-architecture.svg" alt="Eco-Ops high-level AI system architecture" width="760" />
</p>

```text
Client: Next.js, React, Mapbox, Web Speech API
                         |
                         v
Backend: Next.js API routes and streaming transport
                         |
                         v
Chat: report intake, session identity, and event sequence
                         |
                         v
LangGraph: impact -> clarification -> retrieval -> briefing
                         |
             +-----------+----------------+
             |                            |
             v                            v
RAG: LlamaIndex + Pinecone          LangSmith
metadata filters, ranking,          traces, evals, regression signals
and citation binding
             |
             v
Published reporting guides
```

The architecture also leaves an MCP/tool-adapter boundary around backend capabilities such as guide ingestion, retrieval inspection, and evaluation runs. The runtime remains centered on typed application APIs and can expose those capabilities through MCP without changing the report or event contracts.

## Stack

- Next.js, React, TypeScript, and Framer Motion for the command-center interface
- Mapbox GL and Mapbox Search for map rendering, candidate locations, and geocoding
- Web Speech API for voice capture and editable transcripts
- LangGraph for typed, stateful orchestration across impact assessment, clarification, retrieval, and briefing
- LlamaIndex for section-aware guide chunking and metadata preparation
- Pinecone for jurisdiction- and effective-date-filtered guide retrieval
- LangSmith for traces, evaluation runs, and debugging across the workflow
- MCP-compatible tool adapters for guide ingestion, retrieval inspection, and benchmark execution
- GreenPT, Groq, and Fish Audio integrations for model and speech services

## AI engineering details

### Stateful orchestration

LangGraph carries one typed report state through the workflow. The state preserves the original report, event time, location status, confirmed jurisdiction, observations, retrieved passages, citation IDs, action guidance, and final briefing. Each stage emits a structured update instead of exposing hidden chain-of-thought.

### Retrieval-augmented generation

Eco-Ops treats retrieval as a constrained evidence step rather than a broad semantic search:

1. The impact stage extracts observable facts and location candidates.
2. Retrieval waits until jurisdiction is confirmed.
3. Guide sections are indexed with jurisdiction, guide ID, edition, effective interval, section anchor, and source URL metadata.
4. Pinecone retrieval applies jurisdiction and event-date filters before ranking passages.
5. Lexical and dense retrieval can be compared under the same metadata filters, with hybrid ranking available as the next retrieval strategy.
6. Retrieved passages remain attached to citation IDs and section anchors so briefing claims can link back to the published source.

This design prevents a semantically similar passage from the wrong region or guide edition from entering the briefing.

### Evaluation and observability

The benchmark records the input report, expected jurisdiction, expected source, returned sources, clarification decision, unsupported claims, and an outcome explanation for every case. Evaluation metrics separate source accuracy on answerable cases from clarification accuracy on ambiguous cases.

LangSmith is the observability layer for tracing stage transitions, retrieval inputs, filtered candidates, selected citations, model outputs, latency, and token usage. Evaluation datasets can then be used to catch regressions in routing, citation correctness, unsupported claims, and retrieval strategy before a change is shipped.

### MCP integration boundary

MCP is treated as a tool boundary rather than as the workflow itself. Candidate tools include guide-corpus ingestion, metadata inspection, retrieval replay, benchmark execution, and LangSmith run analysis. Keeping those tools outside the core report state preserves a small, testable application contract while allowing external agents or developer tools to inspect the system safely.

## Run locally

Requirements: Node.js 20 or newer.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

The primary environment variables are:

- `GROQ_API_KEY` or `GREENPT_API_KEY` for the language-model provider
- `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` for the interactive map
- `FISH_AUDIO_API_KEY` for optional speech output

## Demo fixture

Try this report:

```text
I saw dumped furniture on Park Avenue
```

The workflow should ask which city the reviewer means before retrieving guidance. Choose a jurisdiction to resume the same report and produce one map location and one cited briefing.

The guide index includes dated editions for New York City and Albany so the reviewer can inspect how event dates affect source selection.

## Streaming contract

Every NDJSON event includes:

```json
{
  "reportId": "ECO-...",
  "stage": "retrieval",
  "sequence": 4,
  "status": "complete",
  "payload": {}
}
```

The report contract preserves the reporter's original text and observations separately from generated fields. Citation payloads include a stable citation ID, guide ID, edition, jurisdiction, section anchor, effective interval, passage, and public source URL.

## Evaluation

Run the benchmark suite:

```powershell
npm run evaluate
```

The evaluation records inputs, expected jurisdiction and sources, returned sources, clarification decisions, unsupported-claim counts, and a plain-language reason for each case.

Outputs:

- `benchmarks/results/summary.json`
- `benchmarks/results/report-evaluations.json`
- `benchmarks/results/eco-ops-benchmark-results.xlsx`

The workbook contains Overview, Cases, Guide Index, and Methodology tabs. It explains why cases succeeded, what evidence supported them, and where guidance was intentionally unavailable.

## Next engineering steps

1. Connect the guide index to a production LlamaIndex and Pinecone ingestion pipeline.
2. Add a visible event-date picker so historical edition tests can be run directly in the UI.
3. Add automated stream replay tests that reconstruct a briefing from saved events.
4. Add held-out retrieval tests for keyword, dense-vector, and hybrid ranking.
5. Add unsupported-claim review against model-generated briefing text through LangSmith evaluation runs.
