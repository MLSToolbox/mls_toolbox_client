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

/** Content of `GET /dsd/dictionary` (dictionary_en.json of the core). */
export interface DsdDictionary {
  _about?: string;
  header?: DsdDictionarySection;
  comparison_status_values?: DsdDictionarySection;
  differences?: DsdDictionarySection;
  perspective_values?: DsdDictionarySection;
  not_included?: DsdDictionarySection;
}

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
