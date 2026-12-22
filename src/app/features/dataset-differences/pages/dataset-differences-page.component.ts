import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from "@angular/core";
import { saveAs } from "file-saver";
import { Observable, Subject } from "rxjs";
import { switchMap, takeUntil, tap } from "rxjs/operators";
import { DatasetDifferencesService } from "../services/dataset-differences.service";
import {
  DsdComparison,
  DsdDictionary,
  DsdSelectedVersion,
  DsdStep,
  DsdStepState,
  DsdTaxonomy,
  DsdUploadResponse,
} from "../models/dataset-differences.models";

/** What the page is doing: choosing zips, uploading, comparing or showing the result. */
type Phase = "upload" | "uploading" | "comparing" | "result";

@Component({
  selector: "app-dataset-differences-page",
  templateUrl: "./dataset-differences-page.component.html",
  standalone: false,
})
export class DatasetDifferencesPageComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  /** Cancels a running upload/compare when the user starts again. */
  private cancel$ = new Subject<void>();

  readonly steps: DsdStep[] = [
    { number: 1, label: "Upload versions" },
    { number: 2, label: "Compare" },
    { number: 3, label: "Results" },
  ];

  /** Why "Compare" is disabled: its tooltip and its description for screen readers. */
  readonly compareHint = "Choose a .zip for each version to enable the comparison.";

  phase: Phase = "upload";
  /** Step where the last error happened (it stays current, without a check). */
  failedStep: 1 | 2 | null = null;

  versionA: DsdSelectedVersion = { file: null, name: "" };
  versionB: DsdSelectedVersion = { file: null, name: "" };

  /** Upload of the current zips; kept after a failed comparison to retry without uploading again. */
  uploadResponse: DsdUploadResponse | null = null;
  comparison: DsdComparison | null = null;
  error: string | null = null;
  isDownloading = false;

  dictionary: DsdDictionary | null = null;
  dictionaryLoading = false;
  dictionaryError: string | null = null;
  showDictionary = false;

  /** The taxonomy of the service (names, definitions, version): asked for when the page opens. */
  taxonomy: DsdTaxonomy | null = null;
  taxonomyLoading = false;
  taxonomyError: string | null = null;
  showTaxonomy = false;
  /** Code highlighted in the taxonomy window ("View in taxonomy" of a card); null from the buttons. */
  taxonomyHighlight: string | null = null;
  /** Differences of the current result per code, for the "In this result" column; null without a result. */
  resultCounts: Record<string, number> | null = null;

  /** The error shown next to the Compare button (upload view). */
  @ViewChild("compareError") compareError?: ElementRef<HTMLElement>;

  constructor(private dsdService: DatasetDifferencesService) {}

  ngOnInit(): void {
    // the version of the taxonomy in the texts, the colours of the dimensions and the Taxonomy window
    this.loadTaxonomy();
    // the label and the texts of the comparison status, ready before the first result
    this.loadDictionary();
  }

  ngOnDestroy(): void {
    this.cancel$.next();
    this.cancel$.complete();
    this.destroy$.next();
    this.destroy$.complete();
  }

  /** State of each step for the stepper. */
  get stepStates(): DsdStepState[] {
    switch (this.phase) {
      case "result":
        return ["done", "done", "current"];
      case "comparing":
        return ["done", "current", "pending"];
      case "uploading":
        return ["current", "pending", "pending"];
      default:
        // Choosing zips; if the comparison failed after a good upload, "Compare" stays current.
        return this.failedStep === 2 && this.uploadResponse
          ? ["done", "current", "pending"]
          : ["current", "pending", "pending"];
    }
  }

  get isBusy(): boolean {
    return this.phase === "uploading" || this.phase === "comparing";
  }

  get canCompare(): boolean {
    return !!this.versionA.file && !!this.versionB.file && this.phase === "upload";
  }

  get busyMessage(): string {
    return this.phase === "uploading" ? "Uploading the zip files..." : "Comparing the two versions...";
  }

  /** "taxonomy <version>" with the version given by the service; "taxonomy" while it is not available. */
  get taxonomyName(): string {
    return this.taxonomy ? `taxonomy ${this.taxonomy.version}` : "taxonomy";
  }

  /** Short label of the comparison status, from the dictionary (null if unknown or not available). */
  get statusLabel(): string | null {
    const status = this.comparison?.header.comparison_status;
    return (status && this.dictionary?.comparison_status_labels?.[status]) || null;
  }

  /** Meaning of the comparison status, from the dictionary (null if "ok", unknown or not available). */
  get statusMeaning(): string | null {
    const status = this.comparison?.header.comparison_status;
    if (!status || status === "ok") return null;
    return this.dictionary?.comparison_status_values?.[status] ?? null;
  }

  /** Why the list is empty, when the status is not "ok". */
  get emptyReason(): string | null {
    const status = this.comparison?.header.comparison_status;
    if (!status || status === "ok") return null;
    const meaning = this.statusMeaning;
    return meaning ?? `Comparison status: ${this.statusLabel ?? status}.`;
  }

  /** A new zip or name means a new upload. */
  onVersionChange(side: "a" | "b", value: DsdSelectedVersion): void {
    if (side === "a") {
      this.versionA = value;
    } else {
      this.versionB = value;
    }
    this.uploadResponse = null;
    this.failedStep = null;
  }

  onCompare(): void {
    const fileA = this.versionA.file;
    const fileB = this.versionB.file;
    if (!fileA || !fileB || this.phase !== "upload") return;

    this.error = null;
    let comparison$: Observable<DsdComparison>;
    if (this.uploadResponse && this.failedStep === 2) {
      // The same zips were already uploaded: retry only the comparison.
      this.phase = "comparing";
      comparison$ = this.dsdService.compare(this.uploadResponse.session_id);
    } else {
      this.phase = "uploading";
      comparison$ = this.dsdService.upload(fileA, fileB, this.versionA.name, this.versionB.name).pipe(
        tap((upload) => {
          this.uploadResponse = upload;
          this.phase = "comparing";
        }),
        switchMap((upload) => this.dsdService.compare(upload.session_id)),
      );
    }
    this.failedStep = null;

    comparison$.pipe(takeUntil(this.cancel$), takeUntil(this.destroy$)).subscribe({
      next: (comparison) => {
        this.comparison = comparison;
        this.resultCounts = this.countByCode(comparison);
        this.phase = "result";
        // For the status (dictionary) and "Learn more" and the charts (taxonomy); the page works without them.
        this.loadDictionary();
        this.loadTaxonomy();
      },
      error: async (err) => {
        this.failedStep = this.phase === "comparing" ? 2 : 1;
        if (this.failedStep === 1) {
          this.uploadResponse = null;
        }
        this.phase = "upload";
        this.error = await this.dsdService.toErrorMessage(err);
        this.showCompareError();
      },
    });
  }

  /**
   * After a failed upload or comparison the page goes back from "Comparing..." to the upload view, and the scroll can
   * be anywhere: bring the error (next to the Compare button) into view and give it the focus.
   */
  private showCompareError(): void {
    setTimeout(() => {
      const alert = this.compareError?.nativeElement.querySelector<HTMLElement>("[role=alert]");
      if (!alert) return;
      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      alert.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      alert.focus({ preventScroll: true });
    });
  }

  onDownloadCsv(): void {
    const sessionId = this.uploadResponse?.session_id;
    const header = this.comparison?.header;
    if (!sessionId || !header || this.isDownloading) return;

    this.isDownloading = true;
    this.error = null;
    this.dsdService
      .downloadReport(sessionId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob) => {
          saveAs(blob, this.dsdService.buildReportFileName(header.version_a, header.version_b));
          this.isDownloading = false;
        },
        error: async (err) => {
          this.error = await this.dsdService.toErrorMessage(err);
          this.isDownloading = false;
        },
      });
  }

  onNewComparison(): void {
    this.cancel$.next();
    this.phase = "upload";
    this.failedStep = null;
    this.versionA = { file: null, name: "" };
    this.versionB = { file: null, name: "" };
    this.uploadResponse = null;
    this.comparison = null;
    this.resultCounts = null;
    this.error = null;
    this.isDownloading = false;
  }

  onOpenDictionary(): void {
    this.showDictionary = true;
    this.loadDictionary();
  }

  /** Opens the taxonomy window, with a code highlighted ("View in taxonomy") or at the top. */
  onOpenTaxonomy(code: string | null = null): void {
    this.taxonomyHighlight = code;
    this.showTaxonomy = true;
    this.loadTaxonomy();
  }

  onClearError(): void {
    this.error = null;
  }

  rowsByColumns(side: "a" | "b"): string {
    const h = this.comparison?.header;
    if (!h) return "-";
    const rows = side === "a" ? h.n_rows_a : h.n_rows_b;
    const columns = side === "a" ? h.n_columns_a : h.n_columns_b;
    if (rows === null || rows === undefined || columns === null || columns === undefined) {
      return this.sizeText(side);
    }
    return `${rows.toLocaleString("en-US")} × ${columns.toLocaleString("en-US")}`;
  }

  /**
   * Text of the dictionary for a version without counts. A version without data files says so, also when the other one
   * has them (absent_old, absent_new). Without the text, the code of the status.
   */
  private sizeText(side: "a" | "b"): string {
    const h = this.comparison!.header;
    const noFiles = (side === "a" ? h.n_files_a : h.n_files_b) === 0;
    const status = noFiles ? "no_data" : h.comparison_status;
    return this.dictionary?.comparison_status_sizes?.[status] ?? h.comparison_status;
  }

  dataFiles(side: "a" | "b"): string {
    const h = this.comparison?.header;
    const value = side === "a" ? h?.n_files_a : h?.n_files_b;
    return value === null || value === undefined ? "-" : String(value);
  }

  private countByCode(comparison: DsdComparison): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const d of comparison.differences) {
      counts[d.code] = (counts[d.code] ?? 0) + 1;
    }
    return counts;
  }

  /**
   * Asks for the taxonomy once (the service keeps it); never blocks the page.
   * If it fails, the page works without it (gray badges, no version in the
   * texts) and it is asked again the next time the taxonomy is opened.
   */
  private loadTaxonomy(): void {
    if (this.taxonomy || this.taxonomyLoading) return;
    this.taxonomyLoading = true;
    this.taxonomyError = null;
    this.dsdService
      .getTaxonomy()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (taxonomy) => {
          this.taxonomy = taxonomy;
          this.taxonomyLoading = false;
        },
        error: async (err) => {
          this.taxonomyError = await this.dsdService.toErrorMessage(err);
          this.taxonomyLoading = false;
        },
      });
  }

  /**
   * Asks for the dictionary once (the service keeps it); never blocks the
   * comparison. If it fails, the page works without it and it is asked again
   * the next time the dictionary is opened.
   */
  private loadDictionary(): void {
    if (this.dictionary || this.dictionaryLoading) return;
    this.dictionaryLoading = true;
    this.dictionaryError = null;
    this.dsdService
      .getDictionary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (dictionary) => {
          this.dictionary = dictionary;
          this.dictionaryLoading = false;
        },
        error: async (err) => {
          this.dictionaryError = await this.dsdService.toErrorMessage(err);
          this.dictionaryLoading = false;
        },
      });
  }
}
