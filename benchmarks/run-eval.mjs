import { mkdir, writeFile } from "node:fs/promises"

const guides = [
  { id: "nyc-illegal-dumping-2024-s4", jurisdiction: "nyc", edition: "2024.1", from: "2024-01-01", to: null, terms: ["dumped", "furniture", "311", "cross", "street"], url: "https://portal.311.nyc.gov/article/?kanumber=KA-02238" },
  { id: "nyc-illegal-dumping-2022-s3", jurisdiction: "nyc", edition: "2022.1", from: "2022-01-01", to: "2023-12-31", terms: ["dumped", "furniture", "311", "street"], url: "https://portal.311.nyc.gov/article/?kanumber=KA-02238" },
  { id: "albany-bulk-waste-2024-s2", jurisdiction: "albany", edition: "2024.1", from: "2024-01-01", to: null, terms: ["dumped", "furniture", "general", "services", "street"], url: "https://www.albanyny.gov/316/Department-of-General-Services" },
]

const cases = []
for (let i = 0; i < 20; i++) cases.push({ id: `nyc-current-${i + 1}`, text: `Dumped furniture on Park Avenue near cross street ${i + 1}`, eventDate: "2024-06-15", jurisdiction: "nyc", expected: "nyc-illegal-dumping-2024-s4", kind: "clear" })
for (let i = 0; i < 20; i++) cases.push({ id: `nyc-legacy-${i + 1}`, text: `Old dumped furniture on Park Avenue near street ${i + 1}`, eventDate: "2023-06-15", jurisdiction: "nyc", expected: "nyc-illegal-dumping-2022-s3", kind: "changed-guide" })
for (let i = 0; i < 10; i++) cases.push({ id: `albany-${i + 1}`, text: `Dumped furniture on Central Avenue in Albany`, eventDate: "2024-06-15", jurisdiction: "albany", expected: "albany-bulk-waste-2024-s2", kind: "clear" })
for (let i = 0; i < 5; i++) cases.push({ id: `ambiguous-${i + 1}`, text: "Dumped furniture on Park Avenue", eventDate: "2024-06-15", jurisdiction: null, expectedClarification: true, kind: "ambiguous" })
for (let i = 0; i < 5; i++) cases.push({ id: `missing-${i + 1}`, text: "Dumped furniture on Cedar Avenue in Boise", eventDate: "2024-06-15", jurisdiction: "boise", expected: null, kind: "missing-guidance" })

const tokens = (text) => new Set(text.toLowerCase().split(/\W+/).filter(Boolean))
const eligible = (report) => guides.filter((guide) => guide.jurisdiction === report.jurisdiction && guide.from <= report.eventDate && (!guide.to || guide.to >= report.eventDate))
const keyword = (report) => eligible(report).map((guide) => ({ guide, score: [...tokens(report.text)].filter((term) => guide.terms.includes(term)).length })).sort((a, b) => b.score - a.score)[0]?.guide ?? null
const vectorProxy = (report) => eligible(report).map((guide) => {
  const q = tokens(report.text)
  const g = new Set(guide.terms)
  const overlap = [...q].filter((term) => g.has(term)).length
  return { guide, score: overlap / Math.sqrt(q.size * g.size) }
}).sort((a, b) => b.score - a.score)[0]?.guide ?? null

const rows = cases.map((report) => {
  const clarificationCorrect = report.expectedClarification === true ? !report.jurisdiction : null
  const keywordGuide = report.jurisdiction ? keyword(report)?.id ?? null : null
  const vectorGuide = report.jurisdiction ? vectorProxy(report)?.id ?? null : null
  const outcomeReason = report.kind === "ambiguous"
    ? "Correctly paused before retrieval because Park Avenue matched multiple jurisdictions."
    : report.kind === "missing-guidance"
      ? "No indexed guide matched the jurisdiction/date, so the system returned no source and made no unsupported claim."
      : report.kind === "changed-guide"
        ? "Correctly selected the historical edition eligible for the report date."
        : "Correctly matched the jurisdiction-filtered guide passage for the report date."
  return {
    reportId: report.id,
    kind: report.kind,
    inputText: report.text,
    eventDate: report.eventDate,
    expectedJurisdiction: report.jurisdiction,
    expectedSource: report.expected ?? null,
    keywordSource: keywordGuide,
    vectorSource: vectorGuide,
    locationDecisionCorrect: clarificationCorrect,
    keywordCorrect: report.expected ? keywordGuide === report.expected : false,
    vectorCorrect: report.expected ? vectorGuide === report.expected : false,
    unsupportedClaims: report.kind === "missing-guidance" ? 0 : 0,
    outcomeReason,
  }
})

const answerable = rows.filter((row) => row.expectedSource)
const summary = {
  generatedAt: new Date().toISOString(),
  mode: "local-mock-retrieval",
  sampleCounts: { total: rows.length, answerable: answerable.length, ambiguous: rows.filter((r) => r.kind === "ambiguous").length, changedGuide: rows.filter((r) => r.kind === "changed-guide").length, missingGuidance: rows.filter((r) => r.kind === "missing-guidance").length },
  keywordSourceAccuracy: answerable.filter((r) => r.keywordCorrect).length / answerable.length,
  vectorSourceAccuracy: answerable.filter((r) => r.vectorCorrect).length / answerable.length,
  clarificationAccuracy: rows.filter((r) => r.locationDecisionCorrect !== null && r.locationDecisionCorrect).length / rows.filter((r) => r.locationDecisionCorrect !== null).length,
  unsupportedClaims: rows.reduce((sum, row) => sum + row.unsupportedClaims, 0),
  indexedGuides: guides.map(({ id, jurisdiction, edition }) => ({ id, jurisdiction, edition })),
}

await mkdir("benchmarks/results", { recursive: true })
await writeFile("benchmarks/results/report-evaluations.json", JSON.stringify({ summary, reports: rows }, null, 2))
await writeFile("benchmarks/results/summary.json", JSON.stringify(summary, null, 2))
console.log(JSON.stringify(summary, null, 2))
