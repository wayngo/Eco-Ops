import { NextRequest } from "next/server"
import { HumanMessage } from "@langchain/core/messages"
import { graph } from "@/lib/agents/graph"
import { isUsingGreenPT } from "@/lib/agents/llm"
import { buildReport, resolveCandidates } from "@/lib/guidance/local-workflow"
import type { JurisdictionCandidate } from "@/lib/guidance/types"

export const runtime = "nodejs"
export const maxDuration = 60

type ChatRequest = {
  reportId?: string
  eventTime?: string
  message?: string
  confirmedJurisdiction?: string
  selectedCandidate?: JurisdictionCandidate
}

function streamEvent(reportId: string, sequence: number, stage: string, status: string, payload: Record<string, unknown>) {
  return { reportId, stage, sequence, status, payload }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequest
    const message = body.message?.trim()
    const reportId = body.reportId || `ECO-${Date.now().toString(36).toUpperCase()}`
    const eventTime = body.eventTime || new Date().toISOString()
    if (!message) return Response.json({ error: "Message is required" }, { status: 400 })

    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        let sequence = 0
        const send = (stage: string, status: string, payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(JSON.stringify(streamEvent(reportId, ++sequence, stage, status, payload)) + "\n"))
        }
        try {
          send("impact", "running", { originalText: message, eventTime, mode: "local-mock" })
          const candidates = resolveCandidates(message)
          const selected = body.selectedCandidate || candidates.find((candidate) => candidate.id === body.confirmedJurisdiction)

          if (!selected && candidates.length > 1) {
            send("clarification", "paused", { question: "Which city should Eco-Ops use for this report? Guidance will not be retrieved until you choose a jurisdiction.", candidates, locationStatus: "ambiguous" })
            controller.close()
            return
          }
          const candidate = selected || candidates[0]
          if (!candidate) {
            send("clarification", "paused", { question: "Which city or jurisdiction is this report in? Eco-Ops needs it to filter local guidance.", candidates: [], locationStatus: "unresolved" })
            controller.close()
            return
          }

          const report = buildReport({ reportId, eventTime, originalText: message, jurisdiction: candidate.id, candidate })
          const hasRemoteModel = Boolean(process.env.GREENPT_API_KEY || process.env.GROQ_API_KEY)
          if (hasRemoteModel) {
            const remoteState = await graph.invoke({ messages: [new HumanMessage(`${message}\nConfirmed jurisdiction: ${candidate.label}`)], reasoning_log: [] })
            if (remoteState.final_report) report.finalReport = `${remoteState.final_report}\n\nVerified local guidance:\n${report.citations.map((citation) => `[${citation.sectionTitle}] ${citation.passage}`).join("\n") || "No matching passage in the local index."}`
          }
          send("impact", "complete", { severity: report.severity, population_affected: report.populationAffected, hazard_data: report.hazardData, observations: report.observations, confirmedJurisdiction: candidate })
          send("action", "complete", { action_plan: report.actionPlan, greenpt_score: 100, mode: "reporting-guidance" })
          for (const citation of report.citations) send("retrieval", "complete", { citation })
          send("briefing", "complete", { final_report: report.finalReport, citations: report.citations, unsupportedClaims: report.unsupportedClaims })
          send("end", "complete", { ...report, confirmedJurisdiction: candidate, provider: hasRemoteModel ? (isUsingGreenPT() ? "greenpt" : "groq") : "local-mock" })
          controller.close()
        } catch (error) {
          console.error("Streaming error:", error)
          send("error", "failed", { error: error instanceof Error ? error.message : "Unknown error" })
          controller.close()
        }
      },
    })
    return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache", Connection: "keep-alive" } })
  } catch (error) {
    console.error("API error:", error)
    return Response.json({ error: "Invalid request" }, { status: 400 })
  }
}
