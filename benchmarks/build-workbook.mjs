import fs from "node:fs/promises"
import { SpreadsheetFile, Workbook } from "file:///C:/Users/Wayne_ngo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs"

const result = JSON.parse(await fs.readFile("benchmarks/results/report-evaluations.json", "utf8"))
const summary = result.summary
const outputDir = "benchmarks/results"
const outputPath = `${outputDir}/eco-ops-benchmark-results.xlsx`
const workbook = Workbook.create()
const overview = workbook.worksheets.add("Overview")
const cases = workbook.worksheets.add("Cases")
const guides = workbook.worksheets.add("Guide Index")
const methodology = workbook.worksheets.add("Methodology")

const font = "Helvetica Neue"
const navy = "#17324D"
const blue = "#DCEEFF"
const green = "#DDF4E5"
const amber = "#FFF0C2"
const red = "#FDE2E2"
const gray = "#F2F4F7"
const border = "#D0D7DE"
const body = { name: font, size: 10, color: "#1F2937" }
const header = { name: font, size: 10, bold: true, color: "#FFFFFF" }

function styleSheet(sheet, usedRange) {
  sheet.showGridLines = false
  sheet.getRange(usedRange).format.font = body
  sheet.getRange(usedRange).format.verticalAlignment = "center"
}

overview.getRange("B2:H2").merge()
overview.getRange("B2").values = [["Eco-Ops benchmark results"]]
overview.getRange("B3").values = [["Local mock retrieval evaluation | generated from 60 simulated reports"]]
overview.getRange("B5:C10").values = [
  ["Metric", "Result"],
  ["Total reports", summary.sampleCounts.total],
  ["Answerable source cases", summary.sampleCounts.answerable],
  ["Ambiguous location cases", summary.sampleCounts.ambiguous],
  ["Changed guide cases", summary.sampleCounts.changedGuide],
  ["Missing guidance cases", summary.sampleCounts.missingGuidance],
]
overview.getRange("E5:F10").values = [
  ["Quality measure", "Result"],
  ["Keyword source accuracy", summary.keywordSourceAccuracy],
  ["Vector proxy source accuracy", summary.vectorSourceAccuracy],
  ["Clarification accuracy", summary.clarificationAccuracy],
  ["Unsupported claims", summary.unsupportedClaims],
  ["Benchmark mode", summary.mode],
]
overview.getRange("B12:H12").merge()
overview.getRange("B12").values = [["What the results show"]]
overview.getRange("B13:H16").values = [
  ["Finding", "Why it did well", "What to watch", null, null, null, null],
  ["Source routing was perfect in this fixture", "Every answerable case had one eligible guide after jurisdiction/date filtering.", "The corpus is intentionally small and deterministic, so this is not external vector-search proof.", null, null, null, null],
  ["Ambiguity handling was perfect", "The Park Avenue fixture has two candidates and the workflow pauses before retrieval.", "The benchmark measures the fixture, not broad geocoder coverage.", null, null, null, null],
  ["No unsupported claims were recorded", "Missing-guidance cases return an explicit gap instead of inventing a source-backed recommendation.", "Manual review is still needed when adding new guide passages or model-generated prose.", null, null, null, null],
]
overview.getRange("B18:H18").merge()
overview.getRange("B18").values = [["Interpretation: this validates routing, date eligibility, and safe failure behavior for the local adapter. It does not yet measure Pinecone latency, embedding quality, or production-scale recall."]]
overview.getRange("B2:H2").format = { fill: navy, font: { name: font, size: 14, bold: true, color: "#FFFFFF" } }
overview.getRange("B3:H3").format = { font: { name: font, size: 10, italic: true, color: "#52606D" } }
overview.getRange("B5:C5").format = { fill: navy, font: header }
overview.getRange("E5:F5").format = { fill: navy, font: header }
overview.getRange("B12:H12").format = { fill: navy, font: header }
overview.getRange("B13:H13").format = { fill: gray, font: { name: font, size: 10, bold: true, color: "#1F2937" } }
overview.getRange("B14:H16").format.wrapText = true
overview.getRange("B18:H18").format = { fill: amber, font: { name: font, size: 10, italic: true, color: "#604A00" }, wrapText: true }
overview.getRange("F6:F8").format.numberFormat = "0.0%"
overview.getRange("B5:H18").format.borders = { preset: "outside", style: "thin", color: border }
overview.getRange("B:B").format.columnWidth = 24
overview.getRange("C:C").format.columnWidth = 42
overview.getRange("D:D").format.columnWidth = 44
overview.getRange("E:E").format.columnWidth = 28
overview.getRange("F:F").format.columnWidth = 22
overview.getRange("G:H").format.columnWidth = 18
overview.getRange("B14:H16").format.rowHeight = 42
overview.getRange("B18:H18").format.rowHeight = 42
overview.freezePanes.freezeRows(5)

const caseHeaders = ["Report ID", "Kind", "Input text", "Event date", "Expected jurisdiction", "Expected source", "Keyword source", "Vector source", "Location decision correct", "Keyword correct", "Vector correct", "Unsupported claims", "Why this outcome"]
cases.getRange("B2:N2").merge()
cases.getRange("B2").values = [["Per-report benchmark inputs and outputs"]]
cases.getRange("B3").values = [["Each row preserves the simulated input, expected label, returned source IDs, and review explanation."]]
cases.getRange("B5:N5").values = [caseHeaders]
const caseRows = result.reports.map((row) => [row.reportId, row.kind, row.inputText, row.eventDate, row.expectedJurisdiction || "none", row.expectedSource || "none", row.keywordSource || "none", row.vectorSource || "none", row.locationDecisionCorrect === null ? "n/a" : row.locationDecisionCorrect, row.keywordCorrect, row.vectorCorrect, row.unsupportedClaims, row.outcomeReason])
cases.getRange(`B6:N${caseRows.length + 5}`).values = caseRows
cases.getRange("B2:N2").format = { fill: navy, font: { name: font, size: 14, bold: true, color: "#FFFFFF" } }
cases.getRange("B5:N5").format = { fill: navy, font: header, wrapText: true }
cases.getRange(`B6:N${caseRows.length + 5}`).format.wrapText = true
cases.getRange(`I6:K${caseRows.length + 5}`).format.horizontalAlignment = "center"
cases.getRange(`L6:L${caseRows.length + 5}`).format.horizontalAlignment = "center"
cases.getRange(`B5:N${caseRows.length + 5}`).format.borders = { preset: "outside", style: "thin", color: border }
cases.getRange(`B6:N${caseRows.length + 5}`).conditionalFormats.add("containsText", { text: "true", format: { fill: green } })
cases.getRange(`B6:N${caseRows.length + 5}`).conditionalFormats.add("containsText", { text: "none", format: { fill: amber } })
cases.getRange("B:B").format.columnWidth = 18
cases.getRange("C:C").format.columnWidth = 18
cases.getRange("D:D").format.columnWidth = 48
cases.getRange("E:E").format.columnWidth = 14
cases.getRange("F:H").format.columnWidth = 24
cases.getRange("I:K").format.columnWidth = 18
cases.getRange("L:L").format.columnWidth = 16
cases.getRange("M:M").format.columnWidth = 16
cases.getRange("N:N").format.columnWidth = 56
cases.getRange(`B6:N${caseRows.length + 5}`).format.rowHeight = 32
cases.freezePanes.freezeRows(5)
cases.tables.add(`B5:N${caseRows.length + 5}`, true, "BenchmarkCases")

guides.getRange("B2:H2").merge()
guides.getRange("B2").values = [["Indexed guide passages"]]
guides.getRange("B3").values = [["Local mock corpus used by the benchmark. Effective intervals are inclusive."]]
guides.getRange("B5:H5").values = [["Citation ID", "Guide ID", "Jurisdiction", "Edition", "Effective from", "Effective to", "Source URL"]]
const guideRows = [
  ["nyc-illegal-dumping-2024-s4", "nyc-illegal-dumping", "nyc", "2024.1", "2024-01-01", "open", "https://portal.311.nyc.gov/article/?kanumber=KA-02238#reporting-illegal-dumping"],
  ["nyc-illegal-dumping-2022-s3", "nyc-illegal-dumping", "nyc", "2022.1", "2022-01-01", "2023-12-31", "https://portal.311.nyc.gov/article/?kanumber=KA-02238#reporting"],
  ["albany-bulk-waste-2024-s2", "albany-bulk-waste", "albany", "2024.1", "2024-01-01", "open", "https://www.albanyny.gov/316/Department-of-General-Services#illegal-dumping"],
]
guides.getRange("B6:H8").values = guideRows
guides.getRange("B2:H2").format = { fill: navy, font: { name: font, size: 14, bold: true, color: "#FFFFFF" } }
guides.getRange("B5:H5").format = { fill: navy, font: header }
guides.getRange("B6:H8").format.wrapText = true
guides.getRange("B5:H8").format.borders = { preset: "outside", style: "thin", color: border }
guides.getRange("B:B").format.columnWidth = 30
guides.getRange("C:C").format.columnWidth = 24
guides.getRange("D:D").format.columnWidth = 16
guides.getRange("E:F").format.columnWidth = 18
guides.getRange("G:G").format.columnWidth = 18
guides.getRange("H:H").format.columnWidth = 60
guides.tables.add("B5:H8", true, "GuideIndex")

methodology.getRange("B2:G2").merge()
methodology.getRange("B2").values = [["Benchmark methodology and review notes"]]
methodology.getRange("B5:C11").values = [
  ["Topic", "Definition"],
  ["Corpus", "Three local guide passages: two dated NYC editions and one Albany edition."],
  ["Jurisdiction filter", "Only passages matching the resolved jurisdiction are eligible."],
  ["Date filter", "A passage is eligible when effectiveFrom <= eventDate <= effectiveTo, with open-ended guides allowed."],
  ["Ambiguous location", "A correct result pauses before retrieval when Park Avenue returns two candidate jurisdictions."],
  ["Missing guidance", "No source is returned and unsupported claims remain zero when the jurisdiction/date has no indexed passage."],
  ["Limit", "This local benchmark does not measure Pinecone, LlamaIndex, embeddings, latency, or production-scale recall."],
]
methodology.getRange("B13:G13").merge()
methodology.getRange("B13").values = [["How to read the results"]]
methodology.getRange("B14:G17").values = [
  ["Result", "Interpretation", null, null, null, null],
  ["100% source accuracy", "All 50 answerable fixtures selected the expected jurisdiction/date-eligible guide edition.", null, null, null, null],
  ["100% clarification accuracy", "All five ambiguous fixtures paused before attaching guidance.", null, null, null, null],
  ["0 unsupported claims", "The five missing-guidance fixtures failed closed instead of fabricating a source-backed claim.", null, null, null, null],
]
methodology.getRange("B2:G2").format = { fill: navy, font: { name: font, size: 14, bold: true, color: "#FFFFFF" } }
methodology.getRange("B5:C5").format = { fill: navy, font: header }
methodology.getRange("B13:G13").format = { fill: navy, font: header }
methodology.getRange("B14:G14").format = { fill: gray, font: { name: font, size: 10, bold: true } }
methodology.getRange("B6:C11").format.wrapText = true
methodology.getRange("B15:G17").format.wrapText = true
methodology.getRange("B5:G17").format.borders = { preset: "outside", style: "thin", color: border }
methodology.getRange("B:B").format.columnWidth = 24
methodology.getRange("C:G").format.columnWidth = 28
methodology.getRange("B6:C11").format.rowHeight = 36
methodology.getRange("B15:G17").format.rowHeight = 30

for (const [sheet, range] of [[overview, "B2:H18"], [cases, `B2:N${caseRows.length + 5}`], [guides, "B2:H8"], [methodology, "B2:G17"]]) styleSheet(sheet, range)
overview.getRange("B2:H2").format = { fill: navy, font: { name: font, size: 14, bold: true, color: "#FFFFFF" } }
cases.getRange("B2:N2").format = { fill: navy, font: { name: font, size: 14, bold: true, color: "#FFFFFF" } }
guides.getRange("B2:H2").format = { fill: navy, font: { name: font, size: 14, bold: true, color: "#FFFFFF" } }
methodology.getRange("B2:G2").format = { fill: navy, font: { name: font, size: 14, bold: true, color: "#FFFFFF" } }

await fs.mkdir(outputDir, { recursive: true })
const preview = await workbook.render({ sheetName: "Overview", autoCrop: "all", scale: 1, format: "png" })
await fs.writeFile(`${outputDir}/eco-ops-benchmark-overview.png`, new Uint8Array(await preview.arrayBuffer()))
const xlsx = await SpreadsheetFile.exportXlsx(workbook)
await xlsx.save(outputPath)
const inspect = await workbook.inspect({ kind: "sheet,table", maxChars: 5000, tableMaxRows: 3, tableMaxCols: 5 })
console.log(inspect.ndjson || inspect)
console.log(`Wrote ${outputPath}`)
