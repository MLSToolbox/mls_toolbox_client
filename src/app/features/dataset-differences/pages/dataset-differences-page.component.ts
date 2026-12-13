import { Component, OnDestroy } from "@angular/core";
import { saveAs } from "file-saver";
import { Subject } from "rxjs";
import { switchMap, takeUntil, tap } from "rxjs/operators";
import { DatasetDifferencesService } from "../services/dataset-differences.service";
import {
  DsdComparison,
  DsdDictionary,
  DsdPageStep,
  DsdSelectedVersion,
  DsdUploadResponse,
} from "../models/dataset-differences.models";

@Component({
  selector: "app-dataset-differences-page",
  templateUrl: "./dataset-differences-page.component.html",
  standalone: false,
})
export class DatasetDifferencesPageComponent implements OnDestroy {
  private destroy$ = new Subject<void>();
  /** Cancels a running upload/compare when the user starts again. */
  private cancel$ = new Subject<void>();

  step: DsdPageStep = "upload";
  versionA: DsdSelectedVersion = { file: null, name: "" };
  versionB: DsdSelectedVersion = { file: null, name: "" };

  uploadResponse: DsdUploadResponse | null = null;
  comparison: DsdComparison | null = null;
  comparingMessage = "Uploading the zip files...";
  error: string | null = null;
  isDownloading = false;

  dictionary: DsdDictionary | null = null;
  dictionaryLoading = false;
  dictionaryError: string | null = null;
  showDictionary = false;

  constructor(private dsdService: DatasetDifferencesService) {}

  ngOnDestroy(): void {
    this.cancel$.next();
    this.cancel$.complete();
    this.destroy$.next();
    this.destroy$.complete();
  }

  get canCompare(): boolean {
    return !!this.versionA.file && !!this.versionB.file && this.step === "upload";
  }

  /** Meaning of the comparison status, from the dictionary (null if "ok" or unknown). */
  get statusMeaning(): string | null {
    const status = this.comparison?.header.comparison_status;
    if (!status || status === "ok") return null;
    return this.dictionary?.comparison_status_values?.[status] ?? null;
  }

  /** Why the table is empty, when the status is not "ok". */
  get emptyReason(): string | null {
    const status = this.comparison?.header.comparison_status;
    if (!status || status === "ok") return null;
    const meaning = this.statusMeaning;
    return meaning ? `Comparison status "${status}": ${meaning}` : `Comparison status: "${status}".`;
  }

  onCompare(): void {
    const fileA = this.versionA.file;
    const fileB = this.versionB.file;
    if (!fileA || !fileB || this.step !== "upload") return;

    this.error = null;
    this.step = "comparing";
    this.comparingMessage = "Uploading the zip files...";

    this.dsdService
      .upload(fileA, fileB, this.versionA.name, this.versionB.name)
      .pipe(
        tap((upload) => {
          this.uploadResponse = upload;
          this.comparingMessage = "Comparing the two versions...";
        }),
        switchMap((upload) => this.dsdService.compare(upload.session_id)),
        takeUntil(this.cancel$),
        takeUntil(this.destroy$),
      )
      .subscribe({
        next: (comparison) => {
          this.comparison = comparison;
          this.step = "result";
          if (comparison.header.comparison_status !== "ok") {
            // The dictionary explains why the status is not "ok".
            this.loadDictionary();
          }
        },
        error: async (err) => {
          this.error = await this.dsdService.toErrorMessage(err);
          // Keep the chosen zips so that the user can try again.
          this.uploadResponse = null;
          this.step = "upload";
        },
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
    this.step = "upload";
    this.versionA = { file: null, name: "" };
    this.versionB = { file: null, name: "" };
    this.uploadResponse = null;
    this.comparison = null;
    this.error = null;
    this.isDownloading = false;
  }

  onOpenDictionary(): void {
    this.showDictionary = true;
    this.loadDictionary();
  }

  onClearError(): void {
    this.error = null;
  }

  /** Asks for the dictionary once; the service keeps it for the next times. */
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
