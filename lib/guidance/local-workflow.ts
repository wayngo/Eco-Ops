import { candidateLocations, retrieveGuidance } from "./catalog"
import type { GuidanceReport, JurisdictionCandidate } from "./types"

export function detectHazard(text: string) {
  const normalized = text.toLowerCase()
  if (normalized.includes("furniture") || normalized.includes("dump")) return "dumped furniture"
  if (normalized.includes("chemical") || normalized.includes("spill")) return "chemical spill"
  if (normalized.includes("fire") || normalized.includes("smoke")) return "wildfire or smoke"
  if (normalized.includes("flood") || normalized.includes("water")) return "flooding"
  return "environmental report"
}

export function extractLocation(text: string): string {
  const match = text.match(/(?:on|at|near|in)\s+([^,.!?]+(?:avenue|ave|street|st|road|rd|boulevard|blvd|park)\b[^,.!?]*)/i)
  return match?.[1]?.trim() || (text.match(/park\s+(?:avenue|ave)/i)?.[0] ?? "reported location")
}

export function assessReport(text: string) {
  const normalized = text.toLowerCase()
  const severity = normalized.includes("danger") || normalized.includes("chemical") ? 7 : normalized.includes("fire") ? 8 : 3
  return {
    hazardType: detectHazard(text),
    location: extractLocation(text),
    severity,
    populationAffected: normalized.includes("school") ? 300 : 0,
    observations: [text.trim(), `Observed hazard category: ${detectHazard(text)}.`],
  }
}

export function resolveCandidates(location: string): JurisdictionCandidate[] {
  return candidateLocations(location)
}

export function buildReport(input: {
  reportId: string
  eventTime: string
  originalText: string
  jurisdiction: string
  candidate: JurisdictionCandidate
}): GuidanceReport {
  const assessment = assessReport(input.originalText)
  const citations = retrieveGuidance(input.jurisdiction, input.eventTime, input.originalText)
  const citationText = citations.length
    ? citations.map((citation, index) => `[${index + 1}] ${citation.sectionTitle}: ${citation.passage}`).join("\n")
    : "No dated local reporting passage matched this report."
  const finalReport = [
    `REPORT ${input.reportId}`,
    `Observed report: ${input.originalText}`,
    `Confirmed jurisdiction: ${input.candidate.label}`,
    `Event date: ${input.eventTime.slice(0, 10)}`,
    `Assessment: ${assessment.hazardType}; severity ${assessment.severity}/10.`,
    `Reporting guidance:\n${citationText}`,
    citations.length ? "The guidance above is informational and linked to the published source for review." : "Guidance is missing for this jurisdiction/date in the local index; review the observation summary without inventing a recommendation.",
  ].join("\n\n")
  return {
    reportId: input.reportId,
    eventTime: input.eventTime,
    originalText: input.originalText,
    locationStatus: "confirmed",
    confirmedJurisdiction: input.jurisdiction,
    hazardData: { type: assessment.hazardType, location: assessment.location },
    observations: assessment.observations,
    severity: assessment.severity,
    populationAffected: assessment.populationAffected,
    actionPlan: citations.length ? ["Review the cited local reporting guide section.", "Include the nearest address and cross street in the report.", "Leave the material in place for the responsible service to inspect."] : ["Preserve the reporter's observations.", "Verify the responsible local reporting channel before submitting.", "Do not infer guidance that is absent from the indexed corpus."],
    finalReport,
    citations,
    unsupportedClaims: [],
  }
}
