import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from "@angular/core";
import {
  DIFFERENCE_COLUMNS,
  DsdDifference,
  DsdTaxonomy,
  DsdView,
  dimensionTone,
} from "../models/dataset-differences.models";

interface IndexedDifference {
  /** Position in the list of the core: keeps ids and the open/closed state stable when filtering. */
  index: number;
  difference: DsdDifference;
}

/** One bar of the overview charts. */
interface OverviewBar {
  /** Dimension name or code: the value of the filter the bar applies. */
  key: string;
  label: string;
  count: number;
  /** Width of the bar, in % of the longest one. */
  percent: number;
  /** Tailwind class of the bar (the colour of its dimension). */
  barClass: string;
}

/**
 * The differences that count: an overview with two bar charts (by dimension
 * and by code; a click on a bar filters the list), then one collapsible card
 * per difference (default view) or the 7-column table. The filters (dimension,
 * code, text) apply to both views; none of them reorders the list (the order
 * is the core's). Names, dimensions and colours come from the result and from
 * GET /dsd/taxonomy. The controls are plain HTML with Tailwind (the PrimeNG
 * theme is overridden by the global styles).
 */
@Component({
  selector: "app-dsd-differences",
  template: `
    <section class="bg-white rounded-xl border border-gray-200 shadow-sm p-5" aria-labelledby="dsd-differences-title">
      <!-- Title and tools -->
      <div class="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-4">
        <div class="flex flex-wrap items-center gap-2">
          <h3 id="dsd-differences-title" class="text-lg font-bold m-0" style="color: rgb(0, 32, 96);">Differences</h3>
          <span id="dsd-differences-count" class="text-sm text-gray-500" aria-live="polite">{{ countLabel }}</span>
          <button
            type="button"
            (click)="help.emit()"
            title="What does each column, status and code mean?"
            class="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-sm font-medium transition-colors hover:bg-blue-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            style="background-color: rgba(0, 32, 96, 0.1); color: rgb(0, 32, 96);">
            <i class="pi pi-question-circle text-sm" aria-hidden="true"></i>
            Dictionary
          </button>
          <button
            type="button"
            (click)="openTaxonomy.emit(null)"
            title="The taxonomy of the differences, as a table"
            class="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-sm font-medium transition-colors hover:bg-blue-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            style="background-color: rgba(0, 32, 96, 0.1); color: rgb(0, 32, 96);">
            <i class="pi pi-sitemap text-sm" aria-hidden="true"></i>
            Taxonomy
          </button>
        </div>

        <div *ngIf="differences.length > 0" class="flex flex-col md:flex-row md:items-center gap-3">
          <!-- Cards | Table: segmented control -->
          <div role="group" aria-label="View" class="inline-flex h-10 flex-shrink-0 rounded-lg border border-gray-300 bg-white overflow-hidden">
            <button
              *ngFor="let option of viewOptions; let first = first"
              type="button"
              (click)="view = option.value"
              [attr.aria-pressed]="view === option.value"
              class="px-4 text-sm font-medium flex items-center gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
              [class.border-l]="!first"
              [class.border-gray-300]="!first"
              [ngClass]="view === option.value ? 'bg-[rgb(0,32,96)] text-white' : 'bg-white text-gray-700 hover:bg-gray-50'">
              <i class="pi text-xs" [ngClass]="option.icon" aria-hidden="true"></i>
              {{ option.label }}
            </button>
          </div>

          <!-- Dimension filter (the perspective field of the result) -->
          <select
            [(ngModel)]="selectedPerspective"
            (ngModelChange)="onDimensionChange()"
            aria-label="Filter by dimension"
            class="h-10 w-full md:w-52 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
            <option [ngValue]="null">All dimensions</option>
            <option *ngFor="let perspective of perspectiveOptions" [ngValue]="perspective">{{ perspective }}</option>
          </select>

          <!-- Search: icon on the left, inside the field -->
          <div class="relative w-full md:w-56">
            <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none" aria-hidden="true"></i>
            <input
              type="search"
              class="h-10 w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Search"
              aria-label="Search in the differences"
              [(ngModel)]="searchText"
              (input)="applyFilters()">
          </div>
        </div>
      </div>

      <!-- No differences at all: no overview (no empty charts) -->
      <div *ngIf="differences.length === 0" class="text-center py-12">
        <div class="w-16 h-16 mx-auto rounded-full bg-green-50 flex items-center justify-center mb-3">
          <i class="pi pi-check-circle text-3xl text-green-500" aria-hidden="true"></i>
        </div>
        <p class="font-medium text-gray-800">No differences that count were found between the two versions.</p>
        <p *ngIf="emptyReason" class="text-sm text-gray-600 mt-2 max-w-2xl mx-auto">{{ emptyReason }}</p>
      </div>

      <ng-container *ngIf="differences.length > 0">
        <!-- Overview: two bar charts; a click on a bar filters the list -->
        <section class="mb-4 rounded-lg border border-gray-200" aria-labelledby="dsd-overview-title">
          <h4 id="dsd-overview-title" class="m-0">
            <button
              type="button"
              class="w-full flex flex-wrap items-center gap-x-2 gap-y-0.5 px-4 py-2.5 text-left rounded-lg hover:bg-gray-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
              [attr.aria-expanded]="showOverview"
              aria-controls="dsd-overview"
              (click)="showOverview = !showOverview">
              <svg class="w-4 h-4 text-gray-600 transition-transform flex-shrink-0" [class.rotate-90]="showOverview"
                   fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
              </svg>
              <span class="text-sm font-bold" style="color: rgb(0, 32, 96);">Overview</span>
              <span *ngIf="showOverview" class="text-xs font-normal text-gray-500">Click a bar to show only those differences.</span>
            </button>
          </h4>
          <div *ngIf="showOverview" id="dsd-overview" class="px-4 pb-4 pt-1 grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-5">
            <div>
              <h5 id="dsd-chart-dimension" class="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Differences by dimension</h5>
              <ul class="list-none m-0 p-0 space-y-1" aria-labelledby="dsd-chart-dimension">
                <li *ngFor="let bar of dimensionBars">
                  <button
                    type="button"
                    (click)="toggleDimension(bar.key)"
                    [disabled]="bar.count === 0"
                    [attr.aria-pressed]="selectedPerspective === bar.key"
                    [attr.aria-label]="barLabel(bar, selectedPerspective === bar.key)"
                    [title]="bar.label + ': ' + differencesWord(bar.count)"
                    class="w-full grid grid-cols-[9.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 rounded-md px-2 py-1 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-default"
                    [ngClass]="selectedPerspective === bar.key ? 'bg-blue-50 ring-1 ring-blue-300' : (bar.count > 0 ? 'hover:bg-gray-50' : '')">
                    <span class="text-sm text-gray-700 truncate">{{ bar.label }}</span>
                    <span class="h-2.5 flex items-center" aria-hidden="true">
                      <span class="block h-2.5 rounded-r" [ngClass]="bar.barClass" [style.width.%]="bar.percent"></span>
                    </span>
                    <span class="text-sm font-semibold text-gray-900 tabular-nums text-right" aria-hidden="true">{{ bar.count }}</span>
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h5 id="dsd-chart-code" class="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Differences by code</h5>
              <ul class="list-none m-0 p-0 space-y-1" aria-labelledby="dsd-chart-code">
                <li *ngFor="let bar of codeBars">
                  <button
                    type="button"
                    (click)="toggleCode(bar.key)"
                    [attr.aria-pressed]="selectedCode === bar.key"
                    [attr.aria-label]="barLabel(bar, selectedCode === bar.key)"
                    [title]="bar.label + ': ' + differencesWord(bar.count)"
                    class="w-full grid grid-cols-[minmax(0,15rem)_minmax(0,1fr)_2.5rem] items-center gap-3 rounded-md px-2 py-1 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    [ngClass]="selectedCode === bar.key ? 'bg-blue-50 ring-1 ring-blue-300' : 'hover:bg-gray-50'">
                    <span class="text-sm text-gray-700 truncate"><span class="font-mono font-semibold" style="color: rgb(0, 32, 96);">{{ bar.key }}</span> &middot; {{ bar.label.slice(bar.key.length + 3) }}</span>
                    <span class="h-2.5 flex items-center" aria-hidden="true">
                      <span class="block h-2.5 rounded-r" [ngClass]="bar.barClass" [style.width.%]="bar.percent"></span>
                    </span>
                    <span class="text-sm font-semibold text-gray-900 tabular-nums text-right" aria-hidden="true">{{ bar.count }}</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <!-- Active filters: what is applied and how to remove it -->
        <div *ngIf="hasFilters" class="flex flex-wrap items-center gap-2 mb-3" aria-label="Active filters" role="group">
          <span class="text-xs font-semibold uppercase tracking-wide text-gray-500">Filters:</span>
          <span *ngIf="selectedPerspective" class="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 pl-3 pr-1 py-0.5 text-sm text-blue-900">
            Dimension: {{ selectedPerspective }}
            <button type="button" (click)="toggleDimension(selectedPerspective)" [attr.aria-label]="'Remove the filter by dimension ' + selectedPerspective"
                    class="w-6 h-6 rounded-full flex items-center justify-center text-blue-700 hover:bg-blue-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <i class="pi pi-times text-xs" aria-hidden="true"></i>
            </button>
          </span>
          <span *ngIf="selectedCode" class="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 pl-3 pr-1 py-0.5 text-sm text-blue-900">
            Code: {{ codeLabel(selectedCode) }}
            <button type="button" (click)="toggleCode(selectedCode)" [attr.aria-label]="'Remove the filter by code ' + selectedCode"
                    class="w-6 h-6 rounded-full flex items-center justify-center text-blue-700 hover:bg-blue-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <i class="pi pi-times text-xs" aria-hidden="true"></i>
            </button>
          </span>
          <span *ngIf="searchText.trim()" class="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 pl-3 pr-1 py-0.5 text-sm text-blue-900">
            Text: "{{ searchText.trim() }}"
            <button type="button" (click)="searchText = ''; applyFilters()" aria-label="Remove the text search"
                    class="w-6 h-6 rounded-full flex items-center justify-center text-blue-700 hover:bg-blue-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <i class="pi pi-times text-xs" aria-hidden="true"></i>
            </button>
          </span>
          <button type="button" (click)="clearFilters()"
                  class="text-sm font-medium text-blue-700 hover:text-blue-900 hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            Clear filters
          </button>
        </div>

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
              [taxonomy]="taxonomy"
              (viewInTaxonomy)="openTaxonomy.emit($event)">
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
  /** The taxonomy of the service, or null while it is not available (the list works without it). */
  @Input() taxonomy: DsdTaxonomy | null = null;
  /** Opens the dictionary. */
  @Output() help = new EventEmitter<void>();
  /** Opens the taxonomy window, on a code or (null) at the top. */
  @Output() openTaxonomy = new EventEmitter<string | null>();

  readonly viewOptions: Array<{ label: string; value: DsdView; icon: string }> = [
    { label: "Cards", value: "cards", icon: "pi-th-large" },
    { label: "Table", value: "table", icon: "pi-table" },
  ];

  view: DsdView = "cards";
  showOverview = true;
  perspectiveOptions: string[] = [];
  selectedPerspective: string | null = null;
  selectedCode: string | null = null;
  searchText = "";
  filtered: IndexedDifference[] = [];
  filteredRows: DsdDifference[] = [];
  expanded = new Set<number>();
  dimensionBars: OverviewBar[] = [];
  codeBars: OverviewBar[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["differences"]) {
      this.perspectiveOptions = Array.from(new Set(this.differences.map((d) => d.perspective).filter((p) => !!p)));
      this.selectedPerspective = null;
      this.selectedCode = null;
      this.searchText = "";
      this.expanded = new Set<number>();    // every card starts closed
      this.applyFilters();
    }
    if (changes["differences"] || changes["taxonomy"]) {
      this.buildOverview();
    }
  }

  /** "(4)" with every difference visible; "1 of 4" when the filters leave fewer. */
  get countLabel(): string {
    const total = this.differences.length;
    return this.filtered.length < total ? `${this.filtered.length} of ${total}` : `(${total})`;
  }

  get hasFilters(): boolean {
    return !!this.selectedPerspective || !!this.selectedCode || !!this.searchText.trim();
  }

  applyFilters(): void {
    const text = this.searchText.trim().toLowerCase();
    const keys = DIFFERENCE_COLUMNS.map((c) => c.key);
    this.filtered = this.differences
      .map((difference, index) => ({ index, difference }))
      .filter(({ difference }) => !this.selectedPerspective || difference.perspective === this.selectedPerspective)
      .filter(({ difference }) => !this.selectedCode || difference.code === this.selectedCode)
      .filter(({ difference }) => !text || keys.some((k) => (difference[k] || "").toLowerCase().includes(text)));
    this.filteredRows = this.filtered.map((item) => item.difference);
  }

  /** A bar of a dimension: the same filter as the select; a second click removes it. */
  toggleDimension(dimension: string): void {
    this.selectedPerspective = this.selectedPerspective === dimension ? null : dimension;
    this.onDimensionChange();
  }

  /** A dimension and a code of another dimension would give 0 by construction: the code filter goes. */
  onDimensionChange(): void {
    if (this.selectedPerspective && this.selectedCode && this.dimensionOfCode(this.selectedCode) !== this.selectedPerspective) {
      this.selectedCode = null;
    }
    this.applyFilters();
  }

  /** A bar of a code; a second click removes it. A dimension filter of another dimension goes. */
  toggleCode(code: string): void {
    this.selectedCode = this.selectedCode === code ? null : code;
    if (this.selectedCode && this.selectedPerspective && this.dimensionOfCode(this.selectedCode) !== this.selectedPerspective) {
      this.selectedPerspective = null;
    }
    this.applyFilters();
  }

  /** The dimension of a code, as the result gives it (a code belongs to one dimension). */
  private dimensionOfCode(code: string): string | null {
    return this.differences.find((d) => d.code === code)?.perspective ?? null;
  }

  clearFilters(): void {
    this.selectedPerspective = null;
    this.selectedCode = null;
    this.searchText = "";
    this.applyFilters();
  }

  /** "<code> · <name>", with the name the result gives. */
  codeLabel(code: string): string {
    const name = this.differences.find((d) => d.code === code)?.difference;
    return name ? `${code} · ${name}` : code;
  }

  differencesWord(count: number): string {
    return `${count} ${count === 1 ? "difference" : "differences"}`;
  }

  barLabel(bar: OverviewBar, active: boolean): string {
    if (bar.count === 0) {
      return `${bar.label}: no differences.`;
    }
    const action = active ? "Filter applied; press to remove it." : "Press to show only these differences.";
    return `${bar.label}: ${this.differencesWord(bar.count)}. ${action}`;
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

  trackByIndex(_: number, item: IndexedDifference): number {
    return item.index;
  }

  /**
   * The bars of the overview, from the whole result (not the filtered list): every dimension of the taxonomy, with
   * 0 too (only the ones in the result while the taxonomy is not available), and the codes that appear, from most to
   * fewest (ties in the order of the core, that is of the taxonomy).
   */
  private buildOverview(): void {
    const byDimension = new Map<string, number>();
    const byCode = new Map<string, { name: string; dimension: string; count: number }>();
    for (const d of this.differences) {
      byDimension.set(d.perspective, (byDimension.get(d.perspective) ?? 0) + 1);
      const entry = byCode.get(d.code) ?? { name: d.difference, dimension: d.perspective, count: 0 };
      entry.count++;
      byCode.set(d.code, entry);
    }
    const dimensions = this.taxonomy
      ? [...this.taxonomy.dimensions.map((d) => d.name), ...[...byDimension.keys()].filter((name) => !this.taxonomy!.dimensions.some((d) => d.name === name))]
      : [...byDimension.keys()];
    const maxDimension = Math.max(1, ...byDimension.values());
    this.dimensionBars = dimensions.map((name) => {
      const count = byDimension.get(name) ?? 0;
      return {
        key: name,
        label: name || "No dimension",
        count,
        percent: (count / maxDimension) * 100,
        barClass: dimensionTone(name, this.taxonomy).bar,
      };
    });
    const codes = [...byCode.entries()].sort((a, b) => b[1].count - a[1].count);   // stable: ties keep the core order
    const maxCode = Math.max(1, ...codes.map(([, e]) => e.count));
    this.codeBars = codes.map(([code, e]) => ({
      key: code,
      label: `${code} · ${e.name}`,
      count: e.count,
      percent: (e.count / maxCode) * 100,
      barClass: dimensionTone(e.dimension, this.taxonomy).bar,
    }));
  }
}
