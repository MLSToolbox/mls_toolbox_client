import { Component, Input } from "@angular/core";
import { DsdHeader } from "../models/dataset-differences.models";

/**
 * Compact header of a comparison: version A -> version B, the status and the
 * number of differences. The counts of each version are in the side bar.
 */
@Component({
  selector: "app-dsd-result-header",
  template: `
    <div *ngIf="header" class="bg-white rounded-xl border border-gray-200 shadow-sm px-6 py-4">
      <div class="flex flex-col md:flex-row md:items-center gap-3 md:gap-5">
        <div class="min-w-0">
          <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">Version A (old)</p>
          <p class="text-xl font-bold break-all" style="color: rgb(0, 32, 96);">{{ header.version_a }}</p>
        </div>
        <div class="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center" style="background-color: rgba(0, 32, 96, 0.1);" aria-hidden="true">
          <i class="pi pi-arrow-right" style="color: rgb(0, 32, 96);"></i>
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">Version B (new)</p>
          <p class="text-xl font-bold break-all" style="color: rgb(0, 32, 96);">{{ header.version_b }}</p>
        </div>
        <div class="flex items-center gap-3 md:flex-col md:items-end md:gap-1">
          <app-dsd-status-pill [status]="header.comparison_status" [meaning]="statusMeaning"></app-dsd-status-pill>
          <span class="text-sm text-gray-700">
            <strong>{{ header.n_differences }}</strong>
            {{ header.n_differences === 1 ? 'difference' : 'differences' }} that count
          </span>
        </div>
      </div>
      <div *ngIf="!isOk && statusMeaning" class="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-900">
        {{ statusMeaning }}
      </div>
    </div>
  `,
  standalone: false,
})
export class DsdResultHeaderComponent {
  @Input() header: DsdHeader | null = null;
  /** Meaning of the status, from the dictionary (null if it is "ok" or the dictionary is not available). */
  @Input() statusMeaning: string | null = null;

  get isOk(): boolean {
    return this.header?.comparison_status === "ok";
  }
}
