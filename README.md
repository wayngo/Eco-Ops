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

The high-level system flow is documented in [Eco-Ops system architecture](docs/eco-ops-system-architecture.excalidraw). Open the file in [Excalidraw](https://excalidraw.com) to inspect or edit the diagram.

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
             +-----------+-----------+
             |                       |
             v                       v
LlamaIndex + Pinecone           LangSmith
guide indexing and retrieval    traces, evaluations, and observability
             |
             v
Published local reporting guides
```

## Stack

- Next.js, React, TypeScript, and Framer Motion for the command-center interface
- Mapbox GL and Mapbox Search for map rendering, candidate locations, and geocoding
- Web Speech API for voice capture and editable transcripts
- LangGraph for typed, stateful orchestration across impact assessment, clarification, retrieval, and briefing
- LlamaIndex for section-aware guide chunking and metadata preparation
- Pinecone for jurisdiction- and effective-date-filtered guide retrieval
- LangSmith for traces, evaluation runs, and debugging across the workflow
- GreenPT, Groq, and Fish Audio integrations for model and speech services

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

## Resume evidence

- Streamed voice and text environmental reports through a typed LangGraph workflow to a React incident map.
- Indexed reporting guides with section-aware metadata and filtered retrieval by confirmed jurisdiction and event date.
- Linked guidance claims to published source sections and paused for clarification when locations were ambiguous.
- Evaluated 60 reports for source accuracy, clarification accuracy, and unsupported claims with saved per-report outputs.

The original hackathon award remains attributable to the original Eco-Ops submission. Evaluation results in this repository document the extension.

## Next engineering steps

1. Connect the guide index to a production LlamaIndex and Pinecone ingestion pipeline.
2. Add a visible event-date picker so historical edition tests can be run directly in the UI.
3. Add automated stream replay tests that reconstruct a briefing from saved events.
4. Add held-out retrieval tests for keyword, dense-vector, and hybrid ranking.
5. Add unsupported-claim review against model-generated briefing text through LangSmith evaluation runs.
