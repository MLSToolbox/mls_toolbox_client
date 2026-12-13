import { Component, Input } from "@angular/core";
import { DsdHeader, DsdUploadResponse } from "../models/dataset-differences.models";

/**
 * Header of a comparison: the two versions (A -> B), the comparison status and
 * the size of each version.
 */
@Component({
  selector: "app-dsd-result-header",
  template: `
    <div *ngIf="header" class="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
      <!-- Versions -->
      <div class="flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
        <div class="flex-1 min-w-0">
          <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">Version A (old)</p>
          <p class="text-2xl font-bold break-all" style="color: rgb(0, 32, 96);">{{ header.version_a }}</p>
        </div>
        <div class="flex-shrink-0 flex items-center justify-center">
          <div class="w-10 h-10 rounded-full flex items-center justify-center" style="background-color: rgba(0, 32, 96, 0.1);">
            <i class="pi pi-arrow-right" style="color: rgb(0, 32, 96);"></i>
          </div>
        </div>
        <div class="flex-1 min-w-0 md:text-right">
          <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">Version B (new)</p>
          <p class="text-2xl font-bold break-all" style="color: rgb(0, 32, 96);">{{ header.version_b }}</p>
        </div>
      </div>

      <!-- Status -->
      <div class="mt-5 flex flex-wrap items-center gap-3">
        <span class="text-sm font-medium text-gray-700">Comparison status:</span>
        <p-tag [value]="header.comparison_status" [severity]="isOk ? 'success' : 'warning'"></p-tag>
        <span class="text-sm text-gray-700">
          <strong>{{ header.n_differences }}</strong>
          {{ header.n_differences === 1 ? 'difference' : 'differences' }} that count
        </span>
      </div>
      <div *ngIf="!isOk && statusMeaning" class="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-900">
        {{ statusMeaning }}
      </div>

      <!-- Sizes -->
      <div class="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div *ngFor="let side of sides" class="rounded-lg border border-gray-100 bg-gray-50 p-4">
          <p class="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
            Version {{ side.toUpperCase() }} &middot; {{ side === 'a' ? header.version_a : header.version_b }}
          </p>
          <dl class="grid grid-cols-2 gap-y-1 text-sm">
            <dt class="text-gray-600">Rows &times; columns</dt>
            <dd class="text-gray-900 font-medium text-right">{{ rowsByColumns(side) }}</dd>
            <dt class="text-gray-600">Data files read</dt>
            <dd class="text-gray-900 font-medium text-right">{{ dataFiles(side) }}</dd>
            <ng-container *ngIf="zipFiles(side) !== null">
              <dt class="text-gray-600">Files in the zip</dt>
              <dd class="text-gray-900 font-medium text-right">{{ zipFiles(side) }}</dd>
            </ng-container>
          </dl>
        </div>
      </div>

      <p *ngIf="header.fork_version" class="mt-4 text-xs text-gray-400">Core version: {{ header.fork_version }}</p>
    </div>
  `,
  standalone: false,
})
export class DsdResultHeaderComponent {
  @Input() header: DsdHeader | null = null;
  @Input() upload: DsdUploadResponse | null = null;
  /** Meaning of the status, from the dictionary (shown when it is not "ok"). */
  @Input() statusMeaning: string | null = null;

  readonly sides: Array<"a" | "b"> = ["a", "b"];

  get isOk(): boolean {
    return this.header?.comparison_status === "ok";
  }

  rowsByColumns(side: "a" | "b"): string {
    if (!this.header) return "-";
    const rows = side === "a" ? this.header.n_rows_a : this.header.n_rows_b;
    const columns = side === "a" ? this.header.n_columns_a : this.header.n_columns_b;
    if (rows === null || rows === undefined || columns === null || columns === undefined) {
      return "not read";
    }
    return `${rows.toLocaleString("en-US")} \u00d7 ${columns.toLocaleString("en-US")}`;
  }

  dataFiles(side: "a" | "b"): string {
    if (!this.header) return "-";
    const value = side === "a" ? this.header.n_files_a : this.header.n_files_b;
    return value === null || value === undefined ? "-" : String(value);
  }

  zipFiles(side: "a" | "b"): number | null {
    const version = side === "a" ? this.upload?.version_a : this.upload?.version_b;
    return version ? version.n_files : null;
  }
}
