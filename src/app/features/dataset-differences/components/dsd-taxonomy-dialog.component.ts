import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
} from "@angular/core";
import {
  DETECTED_BY_LABELS,
  DsdDetectedBy,
  DsdDimensionTone,
  DsdTaxonomy,
  DsdTaxonomyDimension,
  DsdTaxonomyNode,
  dimensionTone,
} from "../models/dataset-differences.models";

interface TaxonomyGroup {
  dimension: DsdTaxonomyDimension;
  tone: DsdDimensionTone;
  nodes: DsdTaxonomyNode[];
}

/**
 * The taxonomy as a table, like the taxonomy sheet of the Excel file: one
 * block per dimension (name and definition) and one row per code, indented by
 * its level, with its definition, examples, how the tool detects it and, when
 * there is a result, how many differences of that code it has. Everything
 * comes from GET /dsd/taxonomy (names, definitions, version): nothing of the
 * taxonomy is written here.
 *
 * Same window as the dictionary: own HTML with Tailwind (the PrimeNG theme is
 * overridden by the global styles), fixed header, scrolling body.
 */
@Component({
  selector: "app-dsd-taxonomy-dialog",
  template: `
    <div *ngIf="visible"
         class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
         (click)="close()">
      <div #panel
           role="dialog"
           aria-modal="true"
           aria-labelledby="dsd-taxonomy-title"
           class="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[85vh] flex flex-col overflow-hidden"
           (click)="$event.stopPropagation()"
           (keydown)="onKeydown($event)">
        <!-- Fixed header: title on the left, close button on the right -->
        <div class="flex-shrink-0 flex items-center justify-between gap-4 px-6 py-4 border-b border-gray-200">
          <h2 id="dsd-taxonomy-title" class="text-lg font-bold m-0" style="color: rgb(0, 32, 96);">
            Taxonomy<ng-container *ngIf="taxonomy"> {{ taxonomy.version }}</ng-container>
          </h2>
          <button #closeButton
                  type="button"
                  (click)="close()"
                  aria-label="Close"
                  class="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <!-- Body: the only part that scrolls -->
        <div #body class="flex-1 min-h-0 overflow-y-auto px-6 py-5">
          <div *ngIf="loading" class="py-10 flex flex-col items-center gap-3 text-gray-600" role="status">
            <svg class="w-8 h-8 text-blue-600 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span class="text-sm">Loading the taxonomy...</span>
          </div>

          <div *ngIf="!loading && error" class="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
            Could not load the taxonomy: {{ error }}
          </div>

          <div *ngIf="!loading && !error && taxonomy">
            <p *ngIf="taxonomy.document" class="text-xs text-gray-500 mb-2">{{ taxonomy.document }}</p>
            <app-dsd-expandable-text *ngIf="taxonomy.about" class="mb-4" [text]="taxonomy.about" textClass="text-sm text-gray-600">
            </app-dsd-expandable-text>

            <!-- Search by code or name -->
            <div class="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
              <div class="relative w-full sm:w-72">
                <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none" aria-hidden="true"></i>
                <input
                  type="search"
                  class="h-10 w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Search by code or name"
                  aria-label="Search the taxonomy by code or name"
                  [(ngModel)]="searchText"
                  (input)="buildGroups()">
              </div>
              <span class="text-sm text-gray-500" aria-live="polite">{{ matchLabel }}</span>
            </div>

            <p *ngIf="groups.length === 0" class="text-center text-gray-600 py-8">No codes match the search.</p>

            <div *ngIf="groups.length > 0" class="overflow-x-auto rounded-lg border border-gray-200">
              <table class="w-full min-w-[56rem] table-fixed text-sm">
                <caption class="sr-only">Codes of the taxonomy, grouped by dimension</caption>
                <thead class="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th scope="col" class="w-20 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Code</th>
                    <th scope="col" class="w-60 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Name</th>
                    <th scope="col" class="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Definition</th>
                    <th scope="col" class="w-56 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Examples</th>
                    <th scope="col" class="w-28 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Detected by</th>
                    <th *ngIf="counts" scope="col" class="w-24 px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-gray-600">In this result</th>
                  </tr>
                </thead>
                <tbody *ngFor="let group of groups" class="border-b border-gray-200 last:border-b-0">
                  <!-- One header row per dimension: its name and definition -->
                  <tr class="border-y" [ngClass]="group.tone.header">
                    <th scope="colgroup" [attr.colspan]="counts ? 6 : 5" class="px-3 py-2 text-left font-normal">
                      <span class="block text-sm font-bold" style="color: rgb(0, 32, 96);">{{ group.dimension.name }}</span>
                      <span class="block text-xs text-gray-600">{{ group.dimension.definition }}</span>
                    </th>
                  </tr>
                  <tr *ngFor="let node of group.nodes"
                      [id]="rowId(node.code)"
                      class="align-top border-t border-gray-100"
                      [ngClass]="node.code === highlightCode ? 'bg-amber-50 outline outline-2 -outline-offset-2 outline-amber-400' : ''">
                    <td class="px-3 py-2 font-mono font-semibold whitespace-nowrap" style="color: rgb(0, 32, 96);">{{ node.code }}</td>
                    <td class="py-2 pr-3" [style.padding-left.rem]="indent(node)">
                      <span [class.font-semibold]="!node.is_leaf" class="text-gray-900">{{ node.name }}</span>
                      <span *ngIf="node.text_name && node.text_name !== node.name" class="block text-xs text-gray-500">
                        In the text: {{ node.text_name }}
                      </span>
                    </td>
                    <td class="px-3 py-2">
                      <span *ngIf="node.definition" class="text-gray-800">{{ node.definition }}</span>
                      <span *ngIf="!node.definition" class="text-gray-400" title="This node has no definition of its own (it is only in the diagram)">&mdash;</span>
                      <p *ngIf="node.note" class="mt-1 mb-0 text-xs text-gray-500">
                        <span class="font-semibold">In this tool:</span> {{ node.note }}
                      </p>
                    </td>
                    <td class="px-3 py-2 text-gray-700">
                      <span *ngIf="node.examples">{{ node.examples }}</span>
                      <span *ngIf="!node.examples" class="text-gray-400" aria-label="None">&mdash;</span>
                    </td>
                    <td class="px-3 py-2">
                      <span *ngIf="node.detected_by as by"
                            class="inline-block px-2 py-0.5 rounded-full border text-xs font-medium whitespace-nowrap"
                            [ngClass]="detectedBy(by).classes"
                            [title]="detectedBy(by).title">
                        {{ detectedBy(by).label }}
                      </span>
                      <span *ngIf="!node.detected_by" class="text-gray-400" aria-label="Not a leaf code">&mdash;</span>
                    </td>
                    <td *ngIf="counts" class="px-3 py-2 text-right tabular-nums">
                      <ng-container *ngIf="node.is_leaf">
                        <span [class.font-semibold]="countOf(node.code) > 0"
                              [class.text-gray-900]="countOf(node.code) > 0"
                              [class.text-gray-400]="countOf(node.code) === 0">{{ countOf(node.code) }}</span>
                      </ng-container>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  standalone: false,
})
export class DsdTaxonomyDialogComponent implements OnChanges {
  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Input() taxonomy: DsdTaxonomy | null = null;
  @Input() loading = false;
  @Input() error: string | null = null;
  /** Differences of the current result per code; null when there is no result (the column is hidden). */
  @Input() counts: Record<string, number> | null = null;
  /** Code to highlight and bring into view when the window opens ("View in taxonomy" of a card). */
  @Input() highlightCode: string | null = null;

  @ViewChild("panel") panel?: ElementRef<HTMLElement>;
  @ViewChild("closeButton") closeButton?: ElementRef<HTMLButtonElement>;
  @ViewChild("body") body?: ElementRef<HTMLElement>;

  /** Element that had the focus when the window opened: it gets it back on close. */
  private opener: HTMLElement | null = null;

  searchText = "";
  groups: TaxonomyGroup[] = [];
  matchLabel = "";

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["taxonomy"] || changes["visible"]) {
      if (changes["visible"] && this.visible) {
        this.searchText = "";      // a new opening shows the whole taxonomy
      }
      this.buildGroups();
    }
    const change = changes["visible"];
    if (change && change.previousValue !== change.currentValue) {
      if (this.visible) {
        this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setTimeout(() => {
          this.closeButton?.nativeElement.focus();
          this.scrollToHighlight();
        });
      } else {
        this.restoreFocus();
      }
    } else if (changes["highlightCode"] && this.visible) {
      setTimeout(() => this.scrollToHighlight());
    }
    if (changes["taxonomy"] && this.visible && this.taxonomy) {
      // the taxonomy arrived while the window was open
      setTimeout(() => this.scrollToHighlight());
    }
  }

  close(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.restoreFocus();
  }

  /** The dimensions with their codes, in the order of the tree; with a search, the matches and their ancestors. */
  buildGroups(): void {
    const t = this.taxonomy;
    if (!t) {
      this.groups = [];
      this.matchLabel = "";
      return;
    }
    const query = this.searchText.trim().toLowerCase();
    let keep: Set<string> | null = null;
    if (query) {
      const byCode = new Map(t.nodes.map((n) => [n.code, n]));
      keep = new Set<string>();
      for (const n of t.nodes) {
        const hit = [n.code, n.name, n.text_name || ""].some((s) => s.toLowerCase().includes(query));
        if (!hit) continue;
        // the match and its ancestors, so that the hierarchy stays readable
        let current: DsdTaxonomyNode | undefined = n;
        while (current && !keep.has(current.code)) {
          keep.add(current.code);
          current = current.parent ? byCode.get(current.parent) : undefined;
        }
      }
    }
    this.groups = t.dimensions
      .map((dimension) => ({
        dimension,
        tone: dimensionTone(dimension.name, t),
        nodes: t.nodes.filter((n) => n.dimension === dimension.name && (!keep || keep.has(n.code))),
      }))
      .filter((g) => g.nodes.length > 0);
    const leaves = t.nodes.filter((n) => n.is_leaf).length;
    this.matchLabel = query
      ? `${keep ? keep.size : 0} of ${t.nodes.length} codes`
      : `${t.nodes.length} codes, ${leaves} of them leaf codes`;
  }

  indent(node: DsdTaxonomyNode): number {
    return 0.75 + Math.max(0, node.level - 1) * 1.25;
  }

  detectedBy(value: DsdDetectedBy) {
    return DETECTED_BY_LABELS[value] ?? { label: value, classes: "bg-gray-50 text-gray-600 border-gray-200", title: "" };
  }

  countOf(code: string): number {
    return this.counts?.[code] ?? 0;
  }

  rowId(code: string): string {
    return `dsd-taxonomy-row-${code}`;
  }

  /** Escape closes; Tab and Shift+Tab stay inside the window. */
  onKeydown(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      event.preventDefault();
      this.close();
      return;
    }
    if (event.key !== "Tab" || !this.panel) return;
    const focusable = Array.from(
      this.panel.nativeElement.querySelectorAll<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"),
    ).filter((el) => !el.hasAttribute("disabled"));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private scrollToHighlight(): void {
    if (!this.highlightCode || !this.body) return;
    const row = this.body.nativeElement.querySelector<HTMLElement>(`#${this.rowId(this.highlightCode)}`);
    if (!row) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    row.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  }

  private restoreFocus(): void {
    const opener = this.opener;
    this.opener = null;
    if (opener && document.contains(opener)) {
      setTimeout(() => opener.focus());
    }
  }
}
