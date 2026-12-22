import { Component, Input } from "@angular/core";
import { DsdStatusTone, statusTone } from "../models/dataset-differences.models";

/**
 * The comparison status as a pill. The label and the meaning (tooltip) come
 * from the dictionary; without a label the pill shows the code of the status.
 */
@Component({
  selector: "app-dsd-status-pill",
  template: `
    <span
      class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold whitespace-nowrap"
      [ngClass]="toneClasses"
      [attr.title]="meaning || null"
      [attr.aria-label]="'Comparison status: ' + text">
      <span class="w-2 h-2 rounded-full" [ngClass]="dotClass"></span>
      {{ text }}
    </span>
  `,
  standalone: false,
})
export class DsdStatusPillComponent {
  @Input() status: string | null | undefined = null;
  /** Short label of the status (from the dictionary); null if it is not available. */
  @Input() label: string | null = null;
  /** Explanation of the status (from the dictionary); null if it is not available. */
  @Input() meaning: string | null = null;

  get text(): string {
    return this.label || this.status || "unknown";
  }

  get tone(): DsdStatusTone {
    return statusTone(this.status);
  }

  get toneClasses(): string {
    switch (this.tone) {
      case "green":
        return "bg-green-50 text-green-700 border-green-200";
      case "amber":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "blue":
        return "bg-blue-50 text-blue-800 border-blue-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  }

  get dotClass(): string {
    switch (this.tone) {
      case "green":
        return "bg-green-500";
      case "amber":
        return "bg-amber-500";
      case "blue":
        return "bg-blue-500";
      default:
        return "bg-gray-400";
    }
  }
}
