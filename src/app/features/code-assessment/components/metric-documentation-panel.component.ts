import { Component, Input } from '@angular/core';
import { MetricDocSection, MetricDocumentation } from '@app/core/models';

// Extracted out of AssessmentResultsFinalComponent: the "Learn More"
// expandable documentation panel for a metric card (summary, structured
// sections - formula/list/steps/table/note - and ideal range). The
// parent still owns whether it's expanded; this only renders the
// content once shown.
@Component({
  selector: 'app-metric-documentation-panel',
  template: `
    <div class="mx-6 mt-6 bg-gradient-to-br from-gray-50 to-blue-50 rounded-lg border-2 border-blue-200 overflow-hidden">
      <div class="px-5 py-3 bg-blue-600 text-white">
        <h4 class="font-bold text-sm">Metric Documentation</h4>
      </div>
      <div *ngIf="documentation as doc" class="p-5 space-y-5">
        <!-- Summary -->
        <div *ngIf="doc.summary" class="bg-white rounded-lg p-4 border border-gray-200">
          <div class="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">Summary</div>
          <p class="text-sm text-gray-800 leading-relaxed">{{ doc.summary }}</p>
        </div>

        <!-- Structured Sections -->
        <div *ngFor="let section of doc.sections" class="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div class="px-4 py-2 border-b border-gray-200 bg-gray-50">
            <h5 class="text-xs font-semibold text-blue-700 uppercase tracking-wide">{{ section.title }}</h5>
          </div>

          <div class="p-4" [ngSwitch]="section.type">
            <div *ngSwitchCase="'formula'" class="bg-gray-50 rounded-lg border border-gray-200 p-3">
              <pre class="font-mono text-xs text-gray-800 whitespace-pre-wrap leading-relaxed">{{ getFormulaExpression(section) }}</pre>
            </div>

            <div *ngSwitchCase="'list'" class="space-y-2">
              <div *ngFor="let item of getSectionItems(section)" class="flex gap-2 text-sm text-gray-800">
                <span class="text-blue-600 mt-0.5">•</span>
                <span>{{ item }}</span>
              </div>
            </div>

            <div *ngSwitchCase="'steps'" class="space-y-2">
              <div *ngFor="let step of getSectionItems(section); let idx = index" class="flex gap-3 text-sm text-gray-800">
                <span class="w-5 h-5 flex items-center justify-center rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex-shrink-0 mt-0.5">{{ idx + 1 }}</span>
                <span>{{ step }}</span>
              </div>
            </div>

            <div *ngSwitchCase="'table'" class="overflow-x-auto">
              <table *ngIf="getSectionTable(section) as table" class="min-w-full text-xs border border-gray-200 rounded-lg overflow-hidden">
                <thead class="bg-blue-50">
                  <tr>
                    <th *ngFor="let col of table.columns" class="px-3 py-2 text-left font-semibold text-blue-700 border-b border-gray-200">{{ col }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let row of table.rows" class="border-b border-gray-100 last:border-b-0">
                    <td *ngFor="let cell of row" class="px-3 py-2 text-gray-700 align-top">{{ cell }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div *ngSwitchCase="'note'" class="rounded-lg border p-3 text-sm"
                 [ngClass]="getNoteToneClass(section)">
              {{ getNoteText(section) }}
            </div>

            <div *ngSwitchDefault class="space-y-2">
              <p *ngFor="let paragraph of getSectionParagraphs(section)" class="text-sm text-gray-800 leading-relaxed">{{ paragraph }}</p>
            </div>
          </div>
        </div>

        <!-- Ideal Range -->
        <div *ngIf="getIdealRangeEntries(doc).length > 0">
          <div class="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">Ideal Range</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div *ngFor="let entry of getIdealRangeEntries(doc)"
                 class="rounded-lg p-3 border"
                 [ngClass]="entry.toneClass">
              <div class="text-xs font-medium mb-1"
                   [ngClass]="entry.labelToneClass">{{ entry.label }}</div>
              <div class="text-sm font-bold"
                   [ngClass]="entry.valueToneClass">{{ entry.value }}</div>
            </div>
          </div>
        </div>

      </div>
    </div>
  `,
  standalone: false
})
export class MetricDocumentationPanelComponent {
  @Input() metricId = '';
  @Input() documentation: MetricDocumentation | null = null;

  getFormulaExpression(section: MetricDocSection): string {
    return section?.content?.expression || '';
  }

  getSectionParagraphs(section: MetricDocSection): string[] {
    const paragraphs = section?.content?.paragraphs;
    if (!Array.isArray(paragraphs)) return [];
    return paragraphs.filter((paragraph: unknown): paragraph is string => typeof paragraph === 'string');
  }

  getSectionItems(section: MetricDocSection): string[] {
    const items = section?.content?.items;
    if (!Array.isArray(items)) return [];
    return items.filter((item: unknown): item is string => typeof item === 'string');
  }

  getSectionTable(section: MetricDocSection): { columns: string[]; rows: string[][] } | null {
    const table = section?.content;
    if (!table || !Array.isArray(table.columns) || !Array.isArray(table.rows)) return null;

    const columns = table.columns.filter((column: unknown): column is string => typeof column === 'string');
    const rows = table.rows
      .filter((row: unknown): row is unknown[] => Array.isArray(row))
      .map((row: unknown[]) =>
        row.map((cell) => (typeof cell === 'string' ? cell : String(cell ?? '')))
      );

    if (columns.length === 0 || rows.length === 0) return null;
    return { columns, rows };
  }

  getNoteText(section: MetricDocSection): string {
    return section?.content?.text || '';
  }

  getNoteToneClass(section: MetricDocSection): string {
    const tone = section?.content?.tone;
    if (tone === 'warning') return 'bg-yellow-50 border-yellow-200 text-yellow-800';
    if (tone === 'success') return 'bg-green-50 border-green-200 text-green-800';
    return 'bg-blue-50 border-blue-200 text-blue-800';
  }

  getIdealRangeEntries(doc: MetricDocumentation): Array<{
    label: string;
    value: string;
    toneClass: string;
    labelToneClass: string;
    valueToneClass: string;
  }> {
    // SCPm's ideal_range.max is stored as 10 (the internal 0-10 API-score
    // scale used to normalize the Project Overview card), but SCPm is always
    // displayed on its native 0-1 ratio scale, so show that scale here too.
    const idealRange = this.metricId === 'scpm'
      ? { ...(doc?.ideal_range || {}), min: 0, max: 1 }
      : (doc?.ideal_range || {});
    const entries: Array<{
      label: string;
      value: string;
      toneClass: string;
      labelToneClass: string;
      valueToneClass: string;
    }> = [];

    const addEntry = (
      label: string,
      value: unknown,
      toneClass: string,
      labelToneClass: string,
      valueToneClass: string,
    ): void => {
      if (value === undefined || value === null || value === '') return;
      entries.push({
        label,
        value: String(value),
        toneClass,
        labelToneClass,
        valueToneClass,
      });
    };

    addEntry(
      'Min',
      idealRange.min,
      'bg-blue-50 border-blue-200',
      'text-blue-600',
      'text-blue-700',
    );
    addEntry(
      'Max',
      idealRange.max,
      'bg-indigo-50 border-indigo-200',
      'text-indigo-600',
      'text-indigo-700',
    );

    return entries;
  }
}
