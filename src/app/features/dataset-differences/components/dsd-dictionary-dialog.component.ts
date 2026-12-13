import { Component, EventEmitter, Input, Output } from "@angular/core";
import {
  DIFFERENCE_COLUMNS,
  DsdDictionary,
  DsdDictionarySection,
} from "../models/dataset-differences.models";

interface DictionaryEntry {
  key: string;
  meaning: string;
}

interface DictionaryView {
  title: string;
  about: string | null;
  entries: DictionaryEntry[];
}

/**
 * Dictionary of the tool (GET /dsd/dictionary): what each column, header
 * field, status and perspective means, and what is not included.
 */
@Component({
  selector: "app-dsd-dictionary-dialog",
  template: `
    <p-dialog
      header="Dictionary"
      [visible]="visible"
      (visibleChange)="visibleChange.emit($event)"
      [modal]="true"
      [dismissableMask]="true"
      [draggable]="false"
      [resizable]="false"
      [style]="{ width: '56rem', maxWidth: '95vw' }"
      [contentStyle]="{ maxHeight: '75vh', overflow: 'auto' }">

      <div *ngIf="loading" class="py-10 flex flex-col items-center gap-3 text-gray-600">
        <svg class="w-8 h-8 text-blue-600 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span class="text-sm">Loading the dictionary...</span>
      </div>

      <div *ngIf="!loading && error" class="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
        Could not load the dictionary: {{ error }}
      </div>

      <div *ngIf="!loading && !error && dictionary">
        <p *ngIf="dictionary._about" class="text-sm text-gray-600 mb-4">{{ dictionary._about }}</p>

        <section *ngFor="let section of sections" class="mb-6">
          <h4 class="text-base font-bold mb-1" style="color: rgb(0, 32, 96);">{{ section.title }}</h4>
          <p *ngIf="section.about" class="text-sm text-gray-600 mb-2">{{ section.about }}</p>
          <table class="w-full text-sm border border-gray-200 rounded">
            <tbody>
              <tr *ngFor="let entry of section.entries" class="border-t border-gray-100 align-top">
                <td class="py-2 px-3 font-mono font-semibold whitespace-nowrap w-1/4" style="color: rgb(0, 32, 96);">{{ entry.key }}</td>
                <td class="py-2 px-3 text-gray-700">{{ entry.meaning }}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </p-dialog>
  `,
  standalone: false,
})
export class DsdDictionaryDialogComponent {
  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Input() loading = false;
  @Input() error: string | null = null;

  dictionary: DsdDictionary | null = null;
  sections: DictionaryView[] = [];

  @Input("dictionary")
  set dictionaryInput(value: DsdDictionary | null) {
    this.dictionary = value;
    this.sections = value ? this.buildSections(value) : [];
  }

  private buildSections(d: DsdDictionary): DictionaryView[] {
    const columnOrder = DIFFERENCE_COLUMNS.map((c) => c.key as string);
    return [
      this.view("Columns of the table", d.differences, columnOrder),
      this.view("Header fields", d.header),
      this.view("Comparison status values", d.comparison_status_values),
      this.view("Perspectives", d.perspective_values),
      this.view("What is not included", d.not_included),
    ].filter((s) => s.entries.length > 0 || !!s.about);
  }

  /** `_about` is the introduction of the section, not a row. */
  private view(title: string, section: DsdDictionarySection | undefined, order: string[] = []): DictionaryView {
    const entries = Object.entries(section || {})
      .filter(([key]) => key !== "_about")
      .map(([key, meaning]) => ({ key, meaning: String(meaning) }));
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
