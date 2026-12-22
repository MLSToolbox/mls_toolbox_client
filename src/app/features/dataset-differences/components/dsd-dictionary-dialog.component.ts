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
  DIFFERENCE_COLUMNS,
  DsdDictionary,
  DsdDictionarySection,
} from "../models/dataset-differences.models";

interface DictionaryEntry {
  key: string;
  /** Label shown in the page for this key (only the comparison statuses have one). */
  label?: string;
  meaning: string;
}

interface CodeView {
  code: string;
  name: string;
  path: string | null;
  definition: string | null;
}

interface DictionaryView {
  title: string;
  about: string | null;
  entries: DictionaryEntry[];
}

/**
 * Dictionary of the tool (GET /dsd/dictionary): what each column, header
 * field, status and perspective means, and what is not included.
 *
 * Own window with Tailwind, as the windows of Code Assessment: the PrimeNG
 * theme is in a CSS layer that the global styles override, so p-dialog shows
 * without padding.
 */
@Component({
  selector: "app-dsd-dictionary-dialog",
  template: `
    <div *ngIf="visible"
         class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
         (click)="close()">
      <div #panel
           role="dialog"
           aria-modal="true"
           aria-labelledby="dsd-dictionary-title"
           class="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden"
           (click)="$event.stopPropagation()"
           (keydown)="onKeydown($event)">
        <!-- Fixed header: title on the left, close button on the right -->
        <div class="flex-shrink-0 flex items-center justify-between gap-4 px-6 py-4 border-b border-gray-200">
          <h2 id="dsd-dictionary-title" class="text-lg font-bold m-0" style="color: rgb(0, 32, 96);">Dictionary</h2>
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
        <div class="flex-1 min-h-0 overflow-y-auto px-6 py-5">
          <div *ngIf="loading" class="py-10 flex flex-col items-center gap-3 text-gray-600" role="status">
            <svg class="w-8 h-8 text-blue-600 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span class="text-sm">Loading the dictionary...</span>
          </div>

          <div *ngIf="!loading && error" class="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
            Could not load the dictionary: {{ error }}
          </div>

          <div *ngIf="!loading && !error && dictionary">
            <p *ngIf="dictionary._about" class="text-sm text-gray-600 mb-5">{{ dictionary._about }}</p>

            <section *ngFor="let section of sections" class="mb-6">
              <h3 class="text-base font-bold mb-1" style="color: rgb(0, 32, 96);">{{ section.title }}</h3>
              <p *ngIf="section.about" class="text-sm text-gray-600 mb-2">{{ section.about }}</p>
              <table class="w-full text-sm border border-gray-200 rounded-lg">
                <tbody class="divide-y divide-gray-100">
                  <tr *ngFor="let entry of section.entries" class="align-top">
                    <td class="py-2 px-3 font-mono font-semibold whitespace-nowrap w-1/4" style="color: rgb(0, 32, 96);">{{ entry.key }}</td>
                    <td class="py-2 px-3 text-gray-700">
                      <div *ngIf="entry.label" class="font-semibold text-gray-900">{{ entry.label }}</div>
                      {{ entry.meaning }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <!-- Codes of the taxonomy: names, paths and definitions come from the tree of the core -->
            <section *ngIf="codes.length > 0" class="mb-2">
              <button
                type="button"
                class="w-full flex items-center gap-2 py-2 text-left rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                [attr.aria-expanded]="showCodes"
                aria-controls="dsd-dictionary-codes"
                (click)="showCodes = !showCodes">
                <svg class="w-4 h-4 text-gray-600 transition-transform flex-shrink-0" [class.rotate-90]="showCodes"
                     fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                </svg>
                <span class="text-base font-bold" style="color: rgb(0, 32, 96);">Codes of the taxonomy<ng-container *ngIf="taxonomyVersion"> {{ taxonomyVersion }}</ng-container></span>
                <span class="text-sm text-gray-500">({{ codes.length }})</span>
              </button>
              <table *ngIf="showCodes" id="dsd-dictionary-codes" class="w-full text-sm border border-gray-200 rounded-lg mt-1">
                <tbody class="divide-y divide-gray-100">
                  <tr *ngFor="let c of codes" class="align-top">
                    <td class="py-2 px-3 font-mono font-semibold whitespace-nowrap w-20" style="color: rgb(0, 32, 96);">{{ c.code }}</td>
                    <td class="py-2 px-3">
                      <div class="font-semibold text-gray-900">{{ c.name }}</div>
                      <div *ngIf="c.path" class="text-xs text-gray-500 mb-1">{{ c.path }}</div>
                      <div class="text-gray-700">{{ c.definition || 'No definition of its own (it is a group in the diagram of the taxonomy).' }}</div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>
        </div>
      </div>
    </div>
  `,
  standalone: false,
})
export class DsdDictionaryDialogComponent implements OnChanges {
  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Input() loading = false;
  @Input() error: string | null = null;
  /** Version of the taxonomy (GET /dsd/taxonomy), for the title of the codes; null while it is not available. */
  @Input() taxonomyVersion: string | null = null;

  @ViewChild("panel") panel?: ElementRef<HTMLElement>;
  @ViewChild("closeButton") closeButton?: ElementRef<HTMLButtonElement>;

  /** Element that had the focus when the window opened: it gets it back on close. */
  private opener: HTMLElement | null = null;

  dictionary: DsdDictionary | null = null;
  sections: DictionaryView[] = [];
  codes: CodeView[] = [];
  showCodes = false;

  @Input("dictionary")
  set dictionaryInput(value: DsdDictionary | null) {
    this.dictionary = value;
    this.sections = value ? this.buildSections(value) : [];
    this.codes = value ? this.buildCodes(value) : [];
  }

  ngOnChanges(changes: SimpleChanges): void {
    const change = changes["visible"];
    if (!change || change.previousValue === change.currentValue) return;
    if (this.visible) {
      this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setTimeout(() => this.closeButton?.nativeElement.focus());
    } else {
      this.restoreFocus();
    }
  }

  close(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.restoreFocus();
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

  private restoreFocus(): void {
    const opener = this.opener;
    this.opener = null;
    if (opener && document.contains(opener)) {
      setTimeout(() => opener.focus());
    }
  }

  /** Every code in the order of the tree (taxonomy_tree), with its definition from `codes`. */
  private buildCodes(d: DsdDictionary): CodeView[] {
    const tree = d.taxonomy_tree || {};
    const definitions = d.codes || {};
    const order = [...Object.keys(tree), ...Object.keys(definitions).filter((k) => k !== "_about" && !(k in tree))];
    return order.map((code) => ({
      code,
      name: tree[code]?.name ?? "",
      path: tree[code]?.path ?? null,
      definition: definitions[code] ?? null,
    }));
  }

  private buildSections(d: DsdDictionary): DictionaryView[] {
    const columnOrder = DIFFERENCE_COLUMNS.map((c) => c.key as string);
    return [
      this.view("Columns of the table", d.differences, columnOrder),
      this.view("Header fields", d.header),
      this.view("Comparison status values", d.comparison_status_values, [], d.comparison_status_labels),
      this.view("Dimensions", d.perspective_values),
      this.view("What is not included", d.not_included),
    ].filter((s) => s.entries.length > 0 || !!s.about);
  }

  /** `_about` is the introduction of the section, not a row. */
  private view(title: string, section: DsdDictionarySection | undefined, order: string[] = [], labels: DsdDictionarySection = {}): DictionaryView {
    const entries = Object.entries(section || {})
      .filter(([key]) => key !== "_about")
      .map(([key, meaning]) => ({ key, label: labels[key], meaning: String(meaning) }));
    if (order.length) {
      const rank = (key: string) => {
        const i = order.indexOf(key);
        return i === -1 ? order.length : i;
      };
      entries.sort((x, y) => rank(x.key) - rank(y.key));
    }
    return { title, about: section?.["_about"] ?? null, entries };
  }
}
