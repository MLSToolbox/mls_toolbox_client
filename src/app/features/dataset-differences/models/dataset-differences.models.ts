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

/** One difference: exactly the 7 columns of the taxonomy v0.1, in order. */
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

/** One code of the taxonomy v0.1, as the core computes it from its tree (names are never copied here). */
export interface DsdTaxonomyNode {
  name: string;
  parent: string | null;
  dimension: string;
  /** "Dimension › parent › ... › name", e.g. "Schema › Column Set › Column › Renamed column". */
  path: string;
}

/** Content of `GET /dsd/dictionary` (dictionary_en.json of the core plus the taxonomy tree). */
export interface DsdDictionary {
  _about?: string;
  header?: DsdDictionarySection;
  comparison_status_values?: DsdDictionarySection;
  differences?: DsdDictionarySection;
  perspective_values?: DsdDictionarySection;
  not_included?: DsdDictionarySection;
  /** Short definition of every code of the taxonomy v0.1. */
  codes?: DsdDictionarySection;
  /** Name, parent, dimension and path of every code, in the order of the tree. */
  taxonomy_v01?: Record<string, DsdTaxonomyNode>;
}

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

/** The 7 columns of the table, in the order the taxonomy v0.1 gives them. */
export const DIFFERENCE_COLUMNS: DsdColumn[] = [
  { key: "code", title: "Code" },
  { key: "difference", title: "Difference" },
  { key: "perspective", title: "Perspective" },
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

/** Readable label and colour of a comparison status (see `statusPill`). */
export interface DsdStatusPill {
  label: string;
  tone: "green" | "amber" | "red" | "gray";
}

/** Statuses of the service and how the page shows them; any other value is shown as it comes, in gray. */
export function statusPill(status: string | null | undefined): DsdStatusPill {
  switch (status) {
    case "ok":
      return { label: "OK", tone: "green" };
    case "identical_content":
      return { label: "Identical data", tone: "green" };
    case "too_large":
    case "mixed_columns":
    case "no_data":
    case "absent_old":
    case "absent_new":
      return { label: "Not compared", tone: "amber" };
    case "parse_failed":
    case "download_failed":
      return { label: "Error", tone: "red" };
    default:
      return { label: status || "unknown", tone: "gray" };
  }
}

/** Soft colour of each perspective (Tailwind classes), coherent with the rest of the page. */
export const PERSPECTIVE_CLASSES: Record<string, string> = {
  "Related Information": "bg-violet-50 text-violet-700 border-violet-200",
  "Schema": "bg-blue-50 text-blue-700 border-blue-200",
  "Instances": "bg-teal-50 text-teal-700 border-teal-200",
  "Storage": "bg-orange-50 text-orange-700 border-orange-200",
};

export function perspectiveClasses(perspective: string): string {
  return PERSPECTIVE_CLASSES[perspective] || "bg-gray-50 text-gray-700 border-gray-200";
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
