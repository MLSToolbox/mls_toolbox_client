/**
 * Models of the Dataset Version Differences tool.
 *
 * They mirror the JSON of the dsdifferences service, always reached through
 * the gateway (`environment.apiUrl` + `/dsd/...`).
 */

/** Envelope of every successful JSON response of the service. */
export interface DsdApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

/** One version as the service sees it after `POST /dsd/upload`. */
export interface DsdVersionUpload {
  name: string;
  /** Number of files in the zip (all of them, not only the data files). */
  n_files: number;
  /** Paths of the files in the zip (at most 200). */
  files: string[];
  /** True when the zip has more files than the ones listed. */
  truncated: boolean;
}

export interface DsdUploadResponse {
  session_id: string;
  version_a: DsdVersionUpload;
  version_b: DsdVersionUpload;
}

/** Header of a comparison (see the dictionary for the meaning of each field). */
export interface DsdHeader {
  version_a: string;
  version_b: string;
  comparison_status: string;
  n_files_a?: number | null;
  n_files_b?: number | null;
  n_rows_a?: number | null;
  n_rows_b?: number | null;
  n_columns_a?: number | null;
  n_columns_b?: number | null;
  n_differences: number;
  fork_version?: string;
}

/** One difference: exactly the 7 columns of the result, in order (names and dimensions of the taxonomy of the core). */
export interface DsdDifference {
  code: string;
  difference: string;
  perspective: string;
  column_or_file: string;
  value_a: string;
  value_b: string;
  detail: string;
}

export interface DsdComparison {
  header: DsdHeader;
  differences: DsdDifference[];
}

/** A section of the dictionary: `{key: meaning}`, with an optional `_about`. */
export type DsdDictionarySection = Record<string, string>;

/** One code of the taxonomy, as the core computes it from its tree (names are never copied here). */
export interface DsdTaxonomyTreeEntry {
  name: string;
  parent: string | null;
  dimension: string;
  /** "Dimension › parent › ... › name", computed by the core from its tree. */
  path: string;
}

/** Content of `GET /dsd/dictionary` (dictionary_en.json of the core plus the taxonomy tree). */
export interface DsdDictionary {
  _about?: string;
  header?: DsdDictionarySection;
  /** What happened with the tables and the metadata, by status. */
  comparison_status_values?: DsdDictionarySection;
  /** Short label of each status. */
  comparison_status_labels?: DsdDictionarySection;
  /** What to show instead of "rows × columns" when there is no count, by status. */
  comparison_status_sizes?: DsdDictionarySection;
  differences?: DsdDictionarySection;
  perspective_values?: DsdDictionarySection;
  not_included?: DsdDictionarySection;
  /** Definition of every code of the taxonomy. */
  codes?: DsdDictionarySection;
  /** Name, parent, dimension and path of every code, in the order of the tree. */
  taxonomy_tree?: Record<string, DsdTaxonomyTreeEntry>;
}

/** How the tool finds the differences of a leaf code (`detected_by` of GET /dsd/taxonomy). */
export type DsdDetectedBy = "tables" | "metadata" | "both" | "not_shown";

/** A dimension of the taxonomy (GET /dsd/taxonomy). */
export interface DsdTaxonomyDimension {
  name: string;
  definition: string;
}

/** A node of the taxonomy tree (GET /dsd/taxonomy), in the order of the tree. */
export interface DsdTaxonomyNode {
  code: string;
  name: string;
  /** The form of the name in the text of the document, when it is not the one of the diagram. */
  text_name: string | null;
  /** Code of the parent node; null for the first level (its parent is the dimension). */
  parent: string | null;
  dimension: string;
  /** 1 for the first level under the dimension, 2 below it, and so on. */
  level: number;
  is_leaf: boolean;
  path: string;
  /** Official definition; null when the node is only in the diagram. */
  definition: string | null;
  examples: string | null;
  /** How this tool shows the code (not official text of the taxonomy). */
  note: string | null;
  /** Only in the leaves. */
  detected_by: DsdDetectedBy | null;
}

/** Content of `GET /dsd/taxonomy`: the taxonomy as the core gives it. */
export interface DsdTaxonomy {
  version: string;
  document: string;
  about: string;
  dimensions: DsdTaxonomyDimension[];
  nodes: DsdTaxonomyNode[];
}

/** Labels of `detected_by` (interface texts) and the colours of its badge. */
export const DETECTED_BY_LABELS: Record<DsdDetectedBy, { label: string; classes: string; title: string }> = {
  tables: {
    label: "Tables",
    classes: "bg-sky-50 text-sky-800 border-sky-200",
    title: "Found by comparing the data files of the two versions.",
  },
  metadata: {
    label: "Metadata",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    title: "Found by the rules on the metadata (README, dataset card, list of files...).",
  },
  both: {
    label: "Both",
    classes: "bg-emerald-50 text-emerald-800 border-emerald-200",
    title: "Found both in the data files and in the metadata.",
  },
  not_shown: {
    label: "Not shown",
    classes: "bg-gray-50 text-gray-600 border-gray-200",
    title: "The tool does not show this code in this view.",
  },
};

/** The three steps of the page. */
export interface DsdStep {
  number: number;
  label: string;
}

export type DsdStepState = "done" | "current" | "pending";

/** A node of the file tree of one version (built from the paths of the upload). */
export interface DsdFileNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children: DsdFileNode[];
}

export type DsdView = "cards" | "table";

export type DsdDifferenceKey = keyof DsdDifference;

export interface DsdColumn {
  key: DsdDifferenceKey;
  title: string;
}

/** The 7 columns of the table, in the order of the result of the core. */
export const DIFFERENCE_COLUMNS: DsdColumn[] = [
  { key: "code", title: "Code" },
  { key: "difference", title: "Difference" },
  { key: "perspective", title: "Dimension" },
  { key: "column_or_file", title: "Column or file" },
  { key: "value_a", title: "Value A" },
  { key: "value_b", title: "Value B" },
  { key: "detail", title: "Detail" },
];

/** A zip chosen by the user for one of the two versions. */
export interface DsdSelectedVersion {
  file: File | null;
  /** Optional name typed by the user; empty means "the zip name". */
  name: string;
}

export type DsdPageStep = "upload" | "comparing" | "result";

/** Colour of a comparison status (see `statusTone`). */
export type DsdStatusTone = "green" | "blue" | "amber" | "gray";

/**
 * Colour of each status of the service; the texts come from the dictionary (`comparison_status_*`), never from here.
 * The metadata are compared whatever the status, so there is no error colour: blue only informs that there are no
 * table differences to show, and amber marks a file that could not be read and may need a look.
 */
export function statusTone(status: string | null | undefined): DsdStatusTone {
  switch (status) {
    case "ok":
    case "identical_content":
      return "green";
    case "mixed_columns":
    case "too_large":
    case "no_data":
    case "absent_old":
    case "absent_new":
      return "blue";
    case "parse_failed":
    case "download_failed":
      return "amber";
    default:
      return "gray";
  }
}

/** Colours of a dimension: the badge, the bar of the charts and the header row of the taxonomy table. */
export interface DsdDimensionTone {
  badge: string;
  bar: string;
  header: string;
}

/**
 * One tone per dimension, by its POSITION in GET /dsd/taxonomy (the names come from the service, never from here).
 * The bars are violet-400, blue-700, teal-500 and orange-600: the hues of the badges, with lightness steps that keep
 * neighbouring bars apart for colour-blind readers too; every bar also carries its name and its number.
 */
export const DIMENSION_TONES: DsdDimensionTone[] = [
  { badge: "bg-violet-50 text-violet-700 border-violet-200", bar: "bg-violet-400", header: "bg-violet-50 border-violet-200" },
  { badge: "bg-blue-50 text-blue-700 border-blue-200", bar: "bg-blue-700", header: "bg-blue-50 border-blue-200" },
  { badge: "bg-teal-50 text-teal-700 border-teal-200", bar: "bg-teal-500", header: "bg-teal-50 border-teal-200" },
  { badge: "bg-orange-50 text-orange-700 border-orange-200", bar: "bg-orange-600", header: "bg-orange-50 border-orange-200" },
];

export const NEUTRAL_TONE: DsdDimensionTone = {
  badge: "bg-gray-50 text-gray-700 border-gray-200",
  bar: "bg-gray-400",
  header: "bg-gray-50 border-gray-200",
};

/** Tone of a dimension, by its position in the taxonomy; gray while the taxonomy is not available. */
export function dimensionTone(dimension: string | null | undefined, taxonomy: DsdTaxonomy | null | undefined): DsdDimensionTone {
  const i = taxonomy?.dimensions.findIndex((d) => d.name === dimension) ?? -1;
  return i >= 0 && i < DIMENSION_TONES.length ? DIMENSION_TONES[i] : NEUTRAL_TONE;
}

/**
 * Short summary of a detail for the header of its card: the first sentence,
 * without the final full stop and without the parenthesis at its end, if any.
 * "The citation changed (Citation section, BibTeX entry or CITATION file)."
 * gives "The citation changed". A full stop inside a parenthesis or inside a
 * word ("v1.0", "rai:") does not end the sentence.
 */
export function detailSummary(detail: string | null | undefined): string {
  const text = (detail || "").trim();
  let depth = 0;
  let end = text.length;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(") {
      depth++;
    } else if (ch === ")") {
      depth = Math.max(0, depth - 1);
    } else if (depth === 0 && ".!?".includes(ch) && (i + 1 === text.length || /\s/.test(text[i + 1]))) {
      end = i;
      break;
    }
  }
  let sentence = text.slice(0, end).trim();
  if (sentence.endsWith(")")) {
    // drop the balanced parenthesis at the end
    let level = 0;
    for (let i = sentence.length - 1; i >= 0; i--) {
      if (sentence[i] === ")") {
        level++;
      } else if (sentence[i] === "(" && --level === 0) {
        const head = sentence.slice(0, i).trim();
        if (head) {
          sentence = head;
        }
        break;
      }
    }
  }
  return sentence;
}
