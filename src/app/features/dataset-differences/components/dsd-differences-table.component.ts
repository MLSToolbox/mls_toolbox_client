import { Component, Input, OnChanges } from "@angular/core";
import { DIFFERENCE_COLUMNS, DsdColumn, DsdDifference } from "../models/dataset-differences.models";

type SortDirection = "ascending" | "descending";

/** Width and wrapping of each column: short values are not cut in the middle of a word. */
const COLUMN_CLASSES: Record<string, { th: string; td: string }> = {
  code: { th: "w-20", td: "font-mono font-semibold whitespace-nowrap" },
  difference: { th: "w-40", td: "text-gray-900" },
  perspective: { th: "w-36", td: "whitespace-nowrap text-gray-700" },
  column_or_file: { th: "w-36", td: "font-mono break-words text-gray-800" },
  value_a: { th: "w-28", td: "break-words text-gray-800" },
  value_b: { th: "w-28", td: "break-words text-gray-800" },
  detail: { th: "", td: "text-gray-700" },
};

/** Columns whose long texts are clamped to 3 lines (the CSV keeps them whole). */
const CLAMPED_COLUMNS = new Set<string>(["column_or_file", "value_a", "value_b", "detail"]);

/**
 * The differences as a table with exactly the 7 columns of the result of the
 * core, in their order (the view asked for by the tutors). It receives the list
 * already filtered by the panel and starts in the order given by the core
 * (by code, as the CSV). A click on a header sorts by that column: ascending,
 * descending, and back to the order of the core.
 *
 * Long values (column or file, values, detail) are clamped to 3 lines with
 * "Show more" in each cell.
 *
 * Plain HTML table with Tailwind (the PrimeNG theme is overridden by the
 * global styles, so p-table shows without padding).
 */
@Component({
  selector: "app-dsd-differences-table",
  template: `
    <div class="overflow-x-auto rounded-lg border border-gray-200">
      <table class="w-full min-w-[48rem] table-fixed text-sm">
        <thead class="bg-gray-50 border-b border-gray-200">
          <tr>
            <th *ngFor="let col of columns"
                scope="col"
                class="px-3 py-2 text-left align-top font-normal"
                [ngClass]="classes[col.key].th"
                [attr.aria-sort]="sortKey === col.key ? sortDirection : null">
              <button type="button"
                      (click)="sortBy(col.key)"
                      class="w-full flex items-start justify-between gap-1 text-left rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <span class="min-w-0">
                  <span class="block font-semibold text-gray-800">{{ col.title }}</span>
                  <span class="block text-xs font-mono text-gray-500 truncate">{{ col.key }}</span>
                </span>
                <i class="pi text-xs mt-1 flex-shrink-0"
                   [ngClass]="sortKey !== col.key ? 'pi-sort-alt text-gray-300' : sortDirection === 'ascending' ? 'pi-sort-amount-up-alt text-blue-600' : 'pi-sort-amount-down text-blue-600'"
                   aria-hidden="true"></i>
              </button>
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 bg-white">
          <tr *ngFor="let row of rows" class="align-top hover:bg-blue-50/40">
            <td *ngFor="let col of columns" class="px-3 py-2" [ngClass]="classes[col.key].td"
                [style.color]="col.key === 'code' ? 'rgb(0, 32, 96)' : null">
              <!-- long texts: 3 lines and "Show more", per cell -->
              <app-dsd-expandable-text *ngIf="clamped.has(col.key); else plain" [text]="row[col.key]"></app-dsd-expandable-text>
              <ng-template #plain>{{ row[col.key] }}</ng-template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
  standalone: false,
})
export class DsdDifferencesTableComponent implements OnChanges {
  /** Rows to show (already filtered), in the order of the core. */
  @Input() differences: DsdDifference[] = [];

  readonly columns: DsdColumn[] = DIFFERENCE_COLUMNS;
  readonly classes = COLUMN_CLASSES;
  readonly clamped = CLAMPED_COLUMNS;

  rows: DsdDifference[] = [];
  sortKey: keyof DsdDifference | null = null;
  sortDirection: SortDirection = "ascending";

  ngOnChanges(): void {
    this.applySort();
  }

  sortBy(key: keyof DsdDifference): void {
    if (this.sortKey !== key) {
      this.sortKey = key;
      this.sortDirection = "ascending";
    } else if (this.sortDirection === "ascending") {
      this.sortDirection = "descending";
    } else {
      this.sortKey = null;               // third click: back to the order of the core
    }
    this.applySort();
  }

  private applySort(): void {
    const key = this.sortKey;
    if (!key) {
      this.rows = [...this.differences];
      return;
    }
    const sign = this.sortDirection === "ascending" ? 1 : -1;
    // Array.prototype.sort is stable: equal values keep the order of the core.
    this.rows = [...this.differences].sort(
      (x, y) => sign * String(x[key] ?? "").localeCompare(String(y[key] ?? ""), undefined, { numeric: true }),
    );
  }
}
