export type LocationStatus = "unresolved" | "ambiguous" | "confirmed"

export interface JurisdictionCandidate {
  id: string
  label: string
  city: string
  region: string
  latitude: number
  longitude: number
  confidence: number
}

export interface Citation {
  citationId: string
  guideId: string
  edition: string
  jurisdiction: string
  sectionAnchor: string
  sectionTitle: string
  passage: string
  sourceUrl: string
  effectiveFrom: string
  effectiveTo?: string
}

export interface GuidanceReport {
  reportId: string
  eventTime: string
  originalText: string
  locationStatus: LocationStatus
  confirmedJurisdiction?: string
  hazardData: { type: string; location: string }
  observations: string[]
  severity: number
  populationAffected: number
  actionPlan: string[]
  finalReport: string
  citations: Citation[]
  unsupportedClaims: string[]
}
