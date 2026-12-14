import { Component, Input } from "@angular/core";
import { statusPill } from "../models/dataset-differences.models";

/**
 * The comparison status as a readable pill: OK (green), Not compared (amber),
 * Error (red), or the raw value in grey. The meaning from the dictionary, when
 * there is one, goes in the tooltip; without it the pill is shown alone.
 */
@Component({
  selector: "app-dsd-status-pill",
  template: `
    <span
      class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold whitespace-nowrap"
      [ngClass]="toneClasses"
      [pTooltip]="meaning || ''"
      [tooltipDisabled]="!meaning"
      tooltipPosition="bottom"
      [attr.aria-label]="'Comparison status: ' + pill.label + ' (' + status + ')'">
      <span class="w-2 h-2 rounded-full" [ngClass]="dotClass"></span>
      {{ pill.label }}
    </span>
  `,
  standalone: false,
})
export class DsdStatusPillComponent {
  @Input() status: string | null | undefined = null;
  /** Explanation of the status (from the dictionary); null if it is not available. */
  @Input() meaning: string | null = null;

  get pill() {
    return statusPill(this.status);
  }

  get toneClasses(): string {
    switch (this.pill.tone) {
      case "green":
        return "bg-green-50 text-green-700 border-green-200";
      case "amber":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "red":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  }

  get dotClass(): string {
    switch (this.pill.tone) {
      case "green":
        return "bg-green-500";
      case "amber":
        return "bg-amber-500";
      case "red":
        return "bg-red-500";
      default:
        return "bg-gray-400";
    }
  }
}
