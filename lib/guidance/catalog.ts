import type { Citation, JurisdictionCandidate } from "./types"

export const JURISDICTION_CANDIDATES: JurisdictionCandidate[] = [
  {
    id: "nyc",
    label: "New York City, NY",
    city: "New York City",
    region: "NY",
    latitude: 40.758,
    longitude: -73.9855,
    confidence: 0.62,
  },
  {
    id: "albany",
    label: "Albany, NY",
    city: "Albany",
    region: "NY",
    latitude: 42.6526,
    longitude: -73.7562,
    confidence: 0.58,
  },
]

export const GUIDE_PASSAGES: Citation[] = [
  {
    citationId: "nyc-illegal-dumping-2024-s4",
    guideId: "nyc-illegal-dumping",
    edition: "2024.1",
    jurisdiction: "nyc",
    sectionAnchor: "#reporting-illegal-dumping",
    sectionTitle: "Reporting illegal dumping",
    passage: "Report dumped furniture and other discarded material through NYC311. Include the nearest address, cross street, and a description of the material. Do not move the material yourself.",
    sourceUrl: "https://portal.311.nyc.gov/article/?kanumber=KA-02238",
    effectiveFrom: "2024-01-01",
  },
  {
    citationId: "nyc-illegal-dumping-2022-s3",
    guideId: "nyc-illegal-dumping",
    edition: "2022.1",
    jurisdiction: "nyc",
    sectionAnchor: "#reporting",
    sectionTitle: "Report a sanitation complaint",
    passage: "Residents may report illegally dumped furniture to 311. Provide the street address and a description of the items so the sanitation service can route the complaint.",
    sourceUrl: "https://portal.311.nyc.gov/article/?kanumber=KA-02238",
    effectiveFrom: "2022-01-01",
    effectiveTo: "2023-12-31",
  },
  {
    citationId: "albany-bulk-waste-2024-s2",
    guideId: "albany-bulk-waste",
    edition: "2024.1",
    jurisdiction: "albany",
    sectionAnchor: "#illegal-dumping",
    sectionTitle: "Bulk waste and illegal dumping",
    passage: "Report dumped furniture to the City of Albany Department of General Services. Provide the street, nearest address, and a short description of the material; leave the items in place for inspection.",
    sourceUrl: "https://www.albanyny.gov/316/Department-of-General-Services",
    effectiveFrom: "2024-01-01",
  },
]

export function candidateLocations(location: string): JurisdictionCandidate[] {
  const normalized = location.toLowerCase()
  if (normalized.includes("park avenue") || normalized.includes("park ave")) return JURISDICTION_CANDIDATES
  if (normalized.includes("new york") || normalized.includes("manhattan")) return [JURISDICTION_CANDIDATES[0]]
  if (normalized.includes("albany")) return [JURISDICTION_CANDIDATES[1]]
  return []
}

export function retrieveGuidance(jurisdiction: string | undefined, eventTime: string, query: string): Citation[] {
  if (!jurisdiction) return []
  const date = eventTime.slice(0, 10)
  const terms = query.toLowerCase().split(/\W+/).filter(Boolean)
  return GUIDE_PASSAGES
    .filter((passage) => passage.jurisdiction === jurisdiction)
    .filter((passage) => passage.effectiveFrom <= date && (!passage.effectiveTo || passage.effectiveTo >= date))
    .map((passage) => ({
      passage,
      score: terms.reduce((score, term) => score + (passage.passage.toLowerCase().includes(term) ? 1 : 0), 0),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ passage }) => passage)
    .slice(0, 2)
}
