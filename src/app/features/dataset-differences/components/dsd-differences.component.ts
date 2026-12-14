import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from "@angular/core";
import {
  DIFFERENCE_COLUMNS,
  DsdDictionary,
  DsdDifference,
  DsdView,
} from "../models/dataset-differences.models";

interface IndexedDifference {
  /** Position in the list of the core: keeps ids and the open/closed state stable when filtering. */
  index: number;
  difference: DsdDifference;
}

/**
 * The differences that count: one collapsible card per difference (default
 * view) or the 7-column table. The perspective filter and the text search
 * apply to both views; neither reorders the list (the order is the core's).
 */
@Component({
  selector: "app-dsd-differences",
  template: `
    <section class="bg-white rounded-xl border border-gray-200 shadow-sm p-5" aria-labelledby="dsd-differences-title">
      <!-- Title and tools -->
      <div class="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-4">
        <div class="flex items-center gap-2">
          <h3 id="dsd-differences-title" class="text-lg font-bold m-0" style="color: rgb(0, 32, 96);">Differences</h3>
          <span class="text-sm text-gray-500">({{ differences.length }})</span>
          <button
            type="button"
            (click)="help.emit()"
            pTooltip="What does each column and code mean?"
            tooltipPosition="top"
            aria-label="What does each column and code mean?"
            class="w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:bg-blue-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            style="background-color: rgba(0, 32, 96, 0.1); color: rgb(0, 32, 96);">
            <i class="pi pi-question" aria-hidden="true"></i>
          </button>
        </div>

        <div *ngIf="differences.length > 0" class="flex flex-col md:flex-row md:items-center gap-3">
          <p-selectButton
            [options]="viewOptions"
            [(ngModel)]="view"
            optionLabel="label"
            optionValue="value"
            [allowEmpty]="false"
            ariaLabelledBy="dsd-differences-title">
          </p-selectButton>
          <p-dropdown
            [options]="perspectiveOptions"
            [(ngModel)]="selectedPerspective"
            (onChange)="applyFilters()"
            [showClear]="true"
            placeholder="All perspectives"
            ariaLabel="Filter by perspective"
            styleClass="w-full md:w-52">
          </p-dropdown>
          <span class="p-input-icon-left w-full md:w-56">
            <i class="pi pi-search" aria-hidden="true"></i>
            <input
              pInputText
              type="text"
              class="w-full"
              placeholder="Search"
              aria-label="Search in the differences"
              [(ngModel)]="searchText"
              (input)="applyFilters()">
          </span>
        </div>
      </div>

      <!-- No differences at all -->
      <div *ngIf="differences.length === 0" class="text-center py-12">
        <div class="w-16 h-16 mx-auto rounded-full bg-green-50 flex items-center justify-center mb-3">
          <i class="pi pi-check-circle text-3xl text-green-500" aria-hidden="true"></i>
        </div>
        <p class="font-medium text-gray-800">No differences that count were found between the two versions.</p>
        <p *ngIf="emptyReason" class="text-sm text-gray-600 mt-2 max-w-2xl mx-auto">{{ emptyReason }}</p>
      </div>

      <ng-container *ngIf="differences.length > 0">
        <p *ngIf="filtered.length === 0" class="text-center text-gray-600 py-10">No differences match the filters.</p>

        <!-- Cards -->
        <ng-container *ngIf="view === 'cards' && filtered.length > 0">
          <div class="flex justify-end gap-2 mb-3">
            <button type="button" (click)="expandAll()"
                    class="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <i class="pi pi-angle-double-down text-xs" aria-hidden="true"></i> Expand all
            </button>
            <button type="button" (click)="collapseAll()"
                    class="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <i class="pi pi-angle-double-up text-xs" aria-hidden="true"></i> Collapse all
            </button>
          </div>
          <div class="space-y-3">
            <app-dsd-difference-card
              *ngFor="let item of filtered; trackBy: trackByIndex"
              [difference]="item.difference"
              [index]="item.index"
              [expanded]="expanded.has(item.index)"
              (expandedChange)="setExpanded(item.index, $event)"
              [taxonomyPath]="pathOf(item.difference.code)"
              [definition]="definitionOf(item.difference.code)">
            </app-dsd-difference-card>
          </div>
        </ng-container>

        <!-- Table -->
        <app-dsd-differences-table
          *ngIf="view === 'table' && filtered.length > 0"
          [differences]="filteredRows">
        </app-dsd-differences-table>
      </ng-container>
    </section>
  `,
  standalone: false,
})
export class DsdDifferencesComponent implements OnChanges {
  /** All the differences, in the order of the core. */
  @Input() differences: DsdDifference[] = [];
  /** Why there are no differences (status not "ok"), shown in the empty message. */
  @Input() emptyReason: string | null = null;
  /** The dictionary, or null while it is not available (the cards work without it). */
  @Input() dictionary: DsdDictionary | null = null;
  @Output() help = new EventEmitter<void>();

  readonly viewOptions: Array<{ label: string; value: DsdView }> = [
    { label: "Cards", value: "cards" },
    { label: "Table", value: "table" },
  ];

  view: DsdView = "cards";
  perspectiveOptions: string[] = [];
  selectedPerspective: string | null = null;
  searchText = "";
  filtered: IndexedDifference[] = [];
  filteredRows: DsdDifference[] = [];
  expanded = new Set<number>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["differences"]) {
      this.perspectiveOptions = Array.from(new Set(this.differences.map((d) => d.perspective).filter((p) => !!p)));
      this.selectedPerspective = null;
      this.searchText = "";
      this.expanded = new Set<number>();    // every card starts closed
      this.applyFilters();
    }
  }

  applyFilters(): void {
    const text = this.searchText.trim().toLowerCase();
    const keys = DIFFERENCE_COLUMNS.map((c) => c.key);
    this.filtered = this.differences
      .map((difference, index) => ({ index, difference }))
      .filter(({ difference }) => !this.selectedPerspective || difference.perspective === this.selectedPerspective)
      .filter(({ difference }) => !text || keys.some((k) => (difference[k] || "").toLowerCase().includes(text)));
    this.filteredRows = this.filtered.map((item) => item.difference);
  }

  setExpanded(index: number, open: boolean): void {
    const next = new Set(this.expanded);
    if (open) {
      next.add(index);
    } else {
      next.delete(index);
    }
    this.expanded = next;
  }

  /** Opens the cards that are visible with the current filters. */
  expandAll(): void {
    this.expanded = new Set([...this.expanded, ...this.filtered.map((item) => item.index)]);
  }

  collapseAll(): void {
    this.expanded = new Set<number>();
  }

  pathOf(code: string): string | null {
    return this.dictionary?.taxonomy_v01?.[code]?.path ?? null;
  }

  definitionOf(code: string): string | null {
    return this.dictionary?.codes?.[code] ?? null;
  }

  trackByIndex(_: number, item: IndexedDifference): number {
    return item.index;
  }
}
