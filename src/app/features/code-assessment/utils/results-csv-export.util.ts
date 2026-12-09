import JSZip from "jszip";
import { AnalyzeResponse, AnalysisResult } from "@app/core/models";
import { PACKAGE_METRICS } from "./metric-groups.const";

type CsvValue = string | number | boolean | null | undefined;
type CsvRow = Record<string, CsvValue>;

interface CsvColumn {
  key: string;
  label: string;
}

interface ExportArtifact {
  blob: Blob;
  fileName: string;
}

interface MessageEntry {
  diagnosis?: string;
  recommendation?: string;
}

interface GroupedMessages {
  total: number;
  byFile: Record<string, MessageEntry[]>;
  byPackage: Record<string, MessageEntry[]>;
}

interface OverviewCsvRow extends CsvRow {
  session_id: string;
  timestamp: string;
  metric_id: string;
  metric_name: string;
  category: string;
  global_score_0_10: number;
  module_count: number;
  messages_total: number;
  has_details: boolean;
}

// One row per file: CCPM (conceptual, 1-5 scale) and SCPM (structural, 0-1
// scale) are merged side by side instead of one row per (file, metric) -
// every file is analyzed by both, so splitting them used to produce two
// rows per file, each with half its columns empty.
interface ModuleMetricCsvRow extends CsvRow {
  session_id: string;
  file_path: string;
  // CCPM - Conceptual Cohesion (1-5 scale, like the UI's "X / 5")
  ccpm_score: number | undefined;
  ccpm_cohesion_level: string;
  multi_phase: string;
  multi_stage: string;
  mixed_content: string;
  nloc: number | undefined;
  is_script_file: string;
  ml_content_only: string;
  pipeline_stages: string;
  pipeline_phases: string;
  ccpm_diagnosis: string;
  ccpm_recommendation: string;
  // SCPM - Structural Cohesion (0-1 raw ratio, like the UI's percentage)
  scpm_score: number | undefined;
  scpm_cohesion_level: string;
  methods: number | undefined;
  possible_pairs: number | undefined;
  shared_pairs_count: number | undefined;
  shared_pairs: string;
  disconnected_methods_count: number | undefined;
  shared_variables: number | undefined;
  shared_files: number | undefined;
  shared_library_calls: number | undefined;
  shared_config_keys: number | undefined;
  shared_data_columns: number | undefined;
  pairs_via_variables: number | undefined;
  pairs_via_files: number | undefined;
  pairs_via_library_calls: number | undefined;
  pairs_via_config: number | undefined;
  pairs_via_data_columns: number | undefined;
  scpm_diagnosis: string;
  scpm_recommendation: string;
  // Pre-rework SCPM (direct variable/file sharing only, no per-type
  // closure, no library calls/config/data columns) - kept for comparison
  // against the current LCC+_ML formula above.
  legacy_scpm_score: number | undefined;
}

// CCPP - Conceptual Cohesion of Pipeline Packages (1-5 scale, like the UI's
// "X / 5"). The old n_nodes/connections_count/n_groups/n_pairs/n_shared/
// isolated_nodes columns were FCPP-only fields that never applied to CCPP -
// they were always empty here even before FCPP was removed.
interface PackageMetricCsvRow extends CsvRow {
  session_id: string;
  package_path: string;
  ccpp_score: number | undefined;
  cohesion_level: string;
  multi_phase: string;
  multi_stage: string;
  mixed_content: string;
  total_modules: number | undefined;
  ml_modules: number | undefined;
  needs_refactoring: string;
  pipeline_stages: string;
  pipeline_phases: string;
  diagnosis: string;
  recommendation: string;
}

const OVERVIEW_HEADERS = [
  "session_id",
  "timestamp",
  "metric_id",
  "metric_name",
  "category",
  "global_score_0_10",
  "module_count",
  "messages_total",
  "has_details",
];

const MODULE_COLUMNS: CsvColumn[] = [
  { key: "session_id", label: "Session Id" },
  { key: "file_path", label: "File Path" },
  { key: "ccpm_score", label: "CCPm Score (1-5)" },
  { key: "ccpm_cohesion_level", label: "CCPm Cohesion Level" },
  { key: "multi_phase", label: "Multi-Phase (MP)" },
  { key: "multi_stage", label: "Multi-Stage (MS)" },
  { key: "mixed_content", label: "Mixed Content (MPC)" },
  { key: "nloc", label: "NLOC" },
  { key: "is_script_file", label: "Is Script File" },
  { key: "ml_content_only", label: "ML Content Only" },
  { key: "pipeline_stages", label: "Pipeline Stages" },
  { key: "pipeline_phases", label: "Pipeline Phases" },
  { key: "ccpm_diagnosis", label: "CCPm Diagnosis" },
  { key: "ccpm_recommendation", label: "CCPm Recommendation" },
  { key: "scpm_score", label: "SCPm Score (0-1)" },
  { key: "scpm_cohesion_level", label: "SCPm Cohesion Level" },
  { key: "methods", label: "Methods" },
  { key: "possible_pairs", label: "Possible Pairs" },
  { key: "shared_pairs_count", label: "Shared Pairs Count" },
  { key: "shared_pairs", label: "Shared Pairs" },
  { key: "disconnected_methods_count", label: "Disconnected Methods Count" },
  { key: "shared_variables", label: "Shared Variables" },
  { key: "shared_files", label: "Shared Files" },
  { key: "shared_library_calls", label: "Shared Library Calls" },
  { key: "shared_config_keys", label: "Shared Config Keys" },
  { key: "shared_data_columns", label: "Shared Data Columns" },
  { key: "pairs_via_variables", label: "Pairs via Variables" },
  { key: "pairs_via_files", label: "Pairs via Files" },
  { key: "pairs_via_library_calls", label: "Pairs via Library Calls" },
  { key: "pairs_via_config", label: "Pairs via Config" },
  { key: "pairs_via_data_columns", label: "Pairs via Data Columns" },
  { key: "scpm_diagnosis", label: "SCPm Diagnosis" },
  { key: "scpm_recommendation", label: "SCPm Recommendation" },
  { key: "legacy_scpm_score", label: "Legacy SCPm Score (0-1)" },
];

const PACKAGE_COLUMNS: CsvColumn[] = [
  { key: "session_id", label: "Session Id" },
  { key: "package_path", label: "Package Path" },
  { key: "ccpp_score", label: "CCPp Score (1-5)" },
  { key: "cohesion_level", label: "Cohesion Level" },
  { key: "multi_phase", label: "Multi-Phase (MP)" },
  { key: "multi_stage", label: "Multi-Stage (MS)" },
  { key: "mixed_content", label: "Mixed Content (MPC)" },
  { key: "total_modules", label: "Total Modules" },
  { key: "ml_modules", label: "ML Modules" },
  { key: "needs_refactoring", label: "Needs Refactoring" },
  { key: "pipeline_stages", label: "Pipeline Stages" },
  { key: "pipeline_phases", label: "Pipeline Phases" },
  { key: "diagnosis", label: "Diagnosis" },
  { key: "recommendation", label: "Recommendation" },
];

export async function buildResultsCsvExportArtifact(response: AnalyzeResponse): Promise<ExportArtifact> {
  const sessionId = response.session_id;
  const timestamp = response.timestamp;

  const overviewRows: OverviewCsvRow[] = [];
  const packageRows: PackageMetricCsvRow[] = [];
  let ccpmMetric: AnalysisResult | undefined;
  let scpmMetric: AnalysisResult | undefined;

  for (const metric of Object.values(response.results)) {
    const metricId = metric.analyzer_id;
    const metricName = metric.documentation.name;
    const category = metric.documentation.category;
    const groupedMessages = extractGroupedMessages(metric.messages);

    overviewRows.push({
      session_id: sessionId,
      timestamp,
      metric_id: metricId,
      metric_name: metricName,
      category,
      global_score_0_10: roundNumber(metric.score),
      module_count: metric.module_count,
      messages_total: groupedMessages.total,
      has_details: metric.details !== undefined && metric.details !== null,
    });

    if (metricId === "ccpm") {
      ccpmMetric = metric;
    } else if (metricId === "scpm") {
      scpmMetric = metric;
    } else if (PACKAGE_METRICS.has(metricId)) {
      packageRows.push(...buildPackageRows(sessionId, metric, groupedMessages.byPackage));
    }
  }

  // Worst score first (so the file reads as a priority list), alphabetical
  // by path as a tiebreak. CCPM is checked before SCPM since a file with no
  // CCPM issues but a poor SCPM score should still rank above one with no
  // issues at all.
  const moduleRows = sortRowsByScore(
    buildModuleRows(sessionId, ccpmMetric, scpmMetric),
    ["ccpm_score", "scpm_score"],
    "file_path",
  );
  const sortedPackageRows = sortRowsByScore(packageRows, ["ccpp_score"], "package_path");

  const files = [
    {
      name: "overview.csv",
      content: toCsv(OVERVIEW_HEADERS, overviewRows),
    },
    {
      name: "module_metrics.csv",
      content: toCsvColumns(MODULE_COLUMNS, moduleRows),
    },
    {
      name: "package_metrics.csv",
      content: toCsvColumns(PACKAGE_COLUMNS, sortedPackageRows),
    },
  ];

  return {
    blob: await createZipBlob(files),
    fileName: `mlstoolbox-${sessionId}.zip`,
  };
}

function buildModuleRows(
  sessionId: string,
  ccpmMetric: AnalysisResult | undefined,
  scpmMetric: AnalysisResult | undefined,
): ModuleMetricCsvRow[] {
  const ccpmByFile = collectFiles(ccpmMetric);
  const scpmByFile = collectFiles(scpmMetric);
  const ccpmMessages = ccpmMetric ? extractGroupedMessages(ccpmMetric.messages).byFile : {};
  const scpmMessages = scpmMetric ? extractGroupedMessages(scpmMetric.messages).byFile : {};

  const filePaths = Array.from(new Set([...Object.keys(ccpmByFile), ...Object.keys(scpmByFile)])).sort();

  return filePaths.map((filePath) => {
    const ccpmData = ccpmByFile[filePath] ?? null;
    const scpmData = scpmByFile[filePath] ?? null;
    const breakdown = asRecord(scpmData?.["breakdown"]);
    const legacy = asRecord(scpmData?.["legacy"]);
    const [ccpmMessage] = findMessagesForEntity(ccpmMessages, filePath);
    const [scpmMessage] = findMessagesForEntity(scpmMessages, filePath);

    return {
      session_id: sessionId,
      file_path: filePath,
      ccpm_score: getNumber(ccpmData, "ccp_level"),
      ccpm_cohesion_level: humanize(getString(ccpmData, "cohesion_level")),
      multi_phase: yesNo(getBoolean(ccpmData, "mp")),
      multi_stage: yesNo(getBoolean(ccpmData, "ms")),
      mixed_content: yesNo(getBoolean(ccpmData, "mpc")),
      nloc: getNumber(ccpmData, "nloc"),
      is_script_file: yesNo(getBoolean(ccpmData, "is_script_file")),
      ml_content_only: yesNo(getBoolean(ccpmData, "ml_content_only")),
      pipeline_stages: safeJoinArray(getStringArray(ccpmData, "stages_detected").map(humanize)),
      pipeline_phases: safeJoinArray(getStringArray(ccpmData, "phases_detected").map(humanize)),
      ccpm_diagnosis: ccpmMessage?.diagnosis ?? "",
      ccpm_recommendation: ccpmMessage?.recommendation ?? "",
      scpm_score: getNumber(scpmData, "scpm"),
      scpm_cohesion_level: humanize(getString(scpmData, "cohesion_level")),
      methods: getNumber(scpmData, "n_methods"),
      possible_pairs: getNumber(scpmData, "n_possible_pairs"),
      shared_pairs_count: getNumber(scpmData, "n_shared_pairs"),
      shared_pairs: safeJoinArray(
        getStringPairArray(scpmData, "shared_pairs").map(([a, b]) => `${a}↔${b}`),
      ),
      disconnected_methods_count:
        getNumber(scpmData, "n_disconnected_methods") ??
        getStringArray(scpmData, "disconnected_methods").length,
      shared_variables: getNumber(scpmData, "shared_variable_count"),
      shared_files: getNumber(scpmData, "shared_file_count"),
      shared_library_calls: getNumber(scpmData, "shared_library_call_count"),
      shared_config_keys: getNumber(scpmData, "shared_config_key_count"),
      shared_data_columns: getNumber(scpmData, "shared_data_column_count"),
      pairs_via_variables: getNumber(breakdown, "pairs_via_variables"),
      pairs_via_files: getNumber(breakdown, "pairs_via_files"),
      pairs_via_library_calls: getNumber(breakdown, "pairs_via_library_calls"),
      pairs_via_config: getNumber(breakdown, "pairs_via_config"),
      pairs_via_data_columns: getNumber(breakdown, "pairs_via_data_columns"),
      scpm_diagnosis: scpmMessage?.diagnosis ?? "",
      scpm_recommendation: scpmMessage?.recommendation ?? "",
      legacy_scpm_score: getNumber(legacy, "scpm"),
    };
  });
}

function buildPackageRows(
  sessionId: string,
  metric: AnalysisResult,
  byPackageMessages: Record<string, MessageEntry[]>,
): PackageMetricCsvRow[] {
  const details = asRecord(metric.details);
  const packages = asRecord(details?.["packages"]);
  if (!packages) return [];

  const rows: PackageMetricCsvRow[] = [];

  for (const [packagePath, packageDataUnknown] of Object.entries(packages)) {
    const packageData = asRecord(packageDataUnknown);
    if (!packageData) continue;

    const metricsData = asRecord(packageData["metrics"]);
    const qualityIndicators = asRecord(packageData["quality_indicators"]);
    const [entityMessage] = findMessagesForEntity(byPackageMessages, packagePath);

    rows.push({
      session_id: sessionId,
      package_path: packagePath,
      ccpp_score: getNumber(metricsData, "ccp_level"),
      cohesion_level: humanize(getString(metricsData, "cohesion_level")),
      multi_phase: yesNo(getBoolean(metricsData, "mp")),
      multi_stage: yesNo(getBoolean(metricsData, "ms")),
      mixed_content: yesNo(getBoolean(metricsData, "mpc")),
      total_modules: getNumber(metricsData, "total_modules"),
      ml_modules: getNumber(metricsData, "ml_modules"),
      needs_refactoring: yesNo(getBoolean(qualityIndicators, "needs_refactoring")),
      pipeline_stages: safeJoinArray(getStringArray(packageData, "stages_detected").map(humanize)),
      pipeline_phases: safeJoinArray(getStringArray(packageData, "phases_detected").map(humanize)),
      diagnosis: entityMessage?.diagnosis ?? "",
      recommendation: entityMessage?.recommendation ?? "",
    });
  }

  return rows;
}

function collectFiles(metric: AnalysisResult | undefined): Record<string, Record<string, unknown>> {
  if (!metric) return {};
  const details = asRecord(metric.details);
  const files = asRecord(details?.["files"]);
  if (!files) return {};

  const result: Record<string, Record<string, unknown>> = {};
  for (const [filePath, fileDataUnknown] of Object.entries(files)) {
    const fileData = asRecord(fileDataUnknown);
    if (fileData) result[filePath] = fileData;
  }
  return result;
}

function extractGroupedMessages(messagesUnknown: unknown): GroupedMessages {
  const messages = asRecord(messagesUnknown);
  const byFile = toMessageMap(messages?.["by_file"]);
  const byPackage = toMessageMap(messages?.["by_package"]);

  let total = getNumber(messages, "total") ?? 0;
  if (total === 0) {
    total = Object.values(byFile).reduce((acc, entries) => acc + entries.length, 0);
    total += Object.values(byPackage).reduce((acc, entries) => acc + entries.length, 0);
  }

  return { total, byFile, byPackage };
}

function toMessageMap(value: unknown): Record<string, MessageEntry[]> {
  const map = asRecord(value);
  if (!map) return {};

  const result: Record<string, MessageEntry[]> = {};

  for (const [key, maybeArray] of Object.entries(map)) {
    if (!Array.isArray(maybeArray)) continue;

    const entries: MessageEntry[] = [];
    for (const candidate of maybeArray) {
      const candidateRecord = asRecord(candidate);
      if (!candidateRecord) continue;

      entries.push({
        diagnosis: getString(candidateRecord, "diagnosis") ?? "",
        recommendation: getString(candidateRecord, "recommendation") ?? "",
      });
    }

    result[key] = entries;
  }

  return result;
}

function findMessagesForEntity(
  grouped: Record<string, MessageEntry[]>,
  path: string,
): MessageEntry[] {
  const normalized = path.startsWith("/") ? path.slice(1) : path;
  const withSlash = normalized.length > 0 ? `/${normalized}` : path;

  return grouped[path] ?? grouped[normalized] ?? grouped[withSlash] ?? [];
}

function getNumber(record: Record<string, unknown> | null, key: string): number | undefined {
  if (!record) return undefined;
  const value = record[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function getBoolean(record: Record<string, unknown> | null, key: string): boolean | undefined {
  if (!record) return undefined;
  const value = record[key];
  return typeof value === "boolean" ? value : undefined;
}

function getString(record: Record<string, unknown> | null, key: string): string | undefined {
  if (!record) return undefined;
  const value = record[key];
  return typeof value === "string" ? value : undefined;
}

function getStringArray(record: Record<string, unknown> | null, key: string): string[] {
  if (!record) return [];
  const value = record[key];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function getStringPairArray(
  record: Record<string, unknown> | null,
  key: string,
): [string, string][] {
  if (!record) return [];
  const value = record[key];
  if (!Array.isArray(value)) return [];

  const pairs: [string, string][] = [];
  for (const item of value) {
    if (!Array.isArray(item) || item.length !== 2) continue;
    const [a, b] = item;
    if (typeof a === "string" && typeof b === "string") {
      pairs.push([a, b]);
    }
  }
  return pairs;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function roundNumber(value: number): number {
  return Number(value.toFixed(2));
}

// Sorts rows worst-score-first (ascending - ccp_level and the raw scpm
// ratio both follow "lower is worse"), checking each scoreKey in order as a
// tiebreak, then falling back to alphabetical order by pathKey. Rows with
// no score for a given key (not applicable/not scored) sort after rows
// that do have one.
function sortRowsByScore<T extends CsvRow>(rows: T[], scoreKeys: string[], pathKey: string): T[] {
  return [...rows].sort((a, b) => {
    for (const key of scoreKeys) {
      const scoreA = a[key];
      const scoreB = b[key];
      const aMissing = typeof scoreA !== "number";
      const bMissing = typeof scoreB !== "number";
      if (aMissing !== bMissing) return aMissing ? 1 : -1;
      if (!aMissing && !bMissing && scoreA !== scoreB) return (scoreA as number) - (scoreB as number);
    }
    return String(a[pathKey] ?? "").localeCompare(String(b[pathKey] ?? ""));
  });
}

function safeJoinArray(values: string[], separator = "; "): string {
  if (values.length === 0) return "";
  return values.join(separator);
}

// Turns a backend snake_case label into a readable one, e.g.
// "non_ml_file" -> "Non ML File", "very_high" -> "Very High". Mirrors the
// underscore-to-space convention the UI itself uses for these same values,
// with "ml" kept uppercase since it's an acronym, not a word.
function humanize(value: string | undefined): string {
  if (!value) return "";
  return value
    .split("_")
    .map((word) => (word.toLowerCase() === "ml" ? "ML" : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ");
}

function yesNo(value: boolean | undefined): string {
  if (value === undefined) return "";
  return value ? "Yes" : "No";
}

function toCsv(headers: string[], rows: CsvRow[]): string {
  const headerLine = headers.map(escapeCsv).join(",");
  const dataLines = rows.map((row) =>
    headers.map((header) => escapeCsv(row[header])).join(","),
  );
  return [headerLine, ...dataLines].join("\n");
}

function toCsvColumns(columns: CsvColumn[], rows: CsvRow[]): string {
  const headerLine = columns.map((column) => escapeCsv(column.label)).join(",");
  const dataLines = rows.map((row) =>
    columns.map((column) => escapeCsv(row[column.key])).join(","),
  );
  return [headerLine, ...dataLines].join("\n");
}

function escapeCsv(value: CsvValue): string {
  if (value === null || value === undefined) return "";

  const strValue = String(value);
  if (/[",\n\r]/.test(strValue)) {
    return `"${strValue.replace(/"/g, "\"\"")}"`;
  }
  return strValue;
}

async function createZipBlob(files: Array<{ name: string; content: string }>): Promise<Blob> {
  const zip = new JSZip();
  for (const file of files) {
    zip.file(file.name, file.content);
  }
  return zip.generateAsync({ type: "blob", compression: "DEFLATE" });
}
