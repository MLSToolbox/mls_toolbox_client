import { Component, EventEmitter, Input, Output } from "@angular/core";
import {
  DsdDifference,
  DsdTaxonomy,
  DsdTaxonomyNode,
  detailSummary,
  dimensionTone,
} from "../models/dataset-differences.models";

/**
 * One difference as a collapsible card, like the metric cards of Code
 * Assessment: chevron, code · name, the file and a one-line summary of the
 * detail (hidden on narrow screens) and the perspective badge in the header;
 * column or file, values, detail and "Learn more" (path in the taxonomy, its
 * official definition, how this tool shows the code and a link to the
 * taxonomy window) in the body. Everything of the taxonomy comes from
 * GET /dsd/taxonomy.
 */
@Component({
  selector: "app-dsd-difference-card",
  template: `
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <h3 class="m-0">
        <button
          type="button"
          class="w-full px-5 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 transition-colors text-left flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
          [class.border-b]="expanded"
          [class.border-gray-200]="expanded"
          [attr.aria-expanded]="expanded"
          [attr.aria-controls]="bodyId"
          [id]="headerId"
          (click)="expandedChange.emit(!expanded)">
          <svg class="w-5 h-5 text-gray-600 transition-transform flex-shrink-0" [class.rotate-90]="expanded"
               fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
          </svg>
          <span class="flex-1 min-w-0 flex flex-wrap items-baseline gap-x-2">
            <span class="font-mono font-bold" style="color: rgb(0, 32, 96);">{{ difference.code }}</span>
            <span class="text-gray-400" aria-hidden="true">&middot;</span>
            <span class="font-semibold text-gray-900">{{ difference.difference }}</span>
            <span *ngIf="difference.column_or_file && !expanded" class="text-sm text-gray-500 font-mono truncate max-w-xs">
              {{ difference.column_or_file }}
            </span>
            <!-- what changed, in one line: tells apart cards with the same code and file; the whole detail in the tooltip -->
            <span *ngIf="summary" class="max-md:hidden grow basis-40 min-w-0 truncate text-sm text-gray-500"
                  [title]="difference.detail">{{ summary }}</span>
          </span>
          <span class="flex-shrink-0 px-2.5 py-0.5 rounded-full border text-xs font-medium whitespace-nowrap"
                [ngClass]="badgeClasses">
            {{ difference.perspective || 'No perspective' }}
          </span>
        </button>
      </h3>

      <div *ngIf="expanded" [id]="bodyId" role="region" [attr.aria-labelledby]="headerId">
        <dl class="px-5 py-4 grid grid-cols-1 sm:grid-cols-[10rem_1fr] gap-x-4 gap-y-3 text-sm">
          <ng-container *ngIf="difference.column_or_file">
            <dt class="font-medium text-gray-500">Column or file</dt>
            <dd class="font-mono text-gray-900 break-all">{{ difference.column_or_file }}</dd>
          </ng-container>

          <!-- long values and details are clamped to 3 lines, with "Show more" -->
          <ng-container *ngIf="hasA && hasB">
            <dt class="font-medium text-gray-500">Value A &rarr; Value B</dt>
            <dd class="text-gray-900 min-w-0 flex flex-wrap items-start gap-x-2 gap-y-1">
              <app-dsd-expandable-text class="max-w-full" [text]="difference.value_a"
                                       boxClass="px-1.5 py-0.5 rounded bg-red-50" textClass="font-mono text-red-800 break-all">
              </app-dsd-expandable-text>
              <span class="text-gray-400 leading-6" aria-label="changed to">&rarr;</span>
              <app-dsd-expandable-text class="max-w-full" [text]="difference.value_b"
                                       boxClass="px-1.5 py-0.5 rounded bg-green-50" textClass="font-mono text-green-800 break-all">
              </app-dsd-expandable-text>
            </dd>
          </ng-container>
          <ng-container *ngIf="hasA && !hasB">
            <dt class="font-medium text-gray-500">Value A</dt>
            <dd class="min-w-0">
              <app-dsd-expandable-text [text]="difference.value_a" textClass="font-mono text-gray-900 break-all"></app-dsd-expandable-text>
            </dd>
          </ng-container>
          <ng-container *ngIf="!hasA && hasB">
            <dt class="font-medium text-gray-500">Value B</dt>
            <dd class="min-w-0">
              <app-dsd-expandable-text [text]="difference.value_b" textClass="font-mono text-gray-900 break-all"></app-dsd-expandable-text>
            </dd>
          </ng-container>

          <dt class="font-medium text-gray-500">Detail</dt>
          <dd class="min-w-0">
            <app-dsd-expandable-text [text]="difference.detail || '—'" textClass="text-gray-800"></app-dsd-expandable-text>
          </dd>
        </dl>

        <div class="px-5 pb-4">
          <button
            type="button"
            (click)="learnMore = !learnMore"
            [attr.aria-expanded]="learnMore"
            [attr.aria-controls]="learnId"
            class="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            {{ learnMore ? 'Hide details' : 'Learn more' }}
          </button>

          <div *ngIf="learnMore" [id]="learnId"
               class="mt-3 bg-gradient-to-br from-gray-50 to-blue-50 rounded-lg border-2 border-blue-200 overflow-hidden">
            <div class="px-4 py-2 bg-blue-600 text-white">
              <!-- text-white on the heading itself: the global styles give every h1-h6 a dark colour -->
              <h4 class="font-bold text-sm text-white m-0">{{ difference.code }} in the taxonomy<ng-container *ngIf="taxonomyVersion"> {{ taxonomyVersion }}</ng-container></h4>
            </div>
            <div class="p-4 space-y-3">
              <div *ngIf="node?.path" class="bg-white rounded-lg p-3 border border-gray-200">
                <div class="text-xs font-semibold text-blue-700 mb-1 uppercase tracking-wide">Path in the taxonomy</div>
                <p class="text-sm text-gray-800 m-0">{{ node?.path }}</p>
              </div>
              <div class="bg-white rounded-lg p-3 border border-gray-200">
                <div class="text-xs font-semibold text-blue-700 mb-1 uppercase tracking-wide">Definition</div>
                <p class="text-sm m-0" [class.text-gray-800]="node?.definition" [class.text-gray-500]="!node?.definition">
                  {{ node?.definition || (taxonomy ? 'This code has no definition of its own in the taxonomy.' : 'Definition not available right now.') }}
                </p>
                <!-- not official text of the taxonomy: smaller and gray -->
                <p *ngIf="node?.note" class="mt-2 mb-0 text-xs text-gray-500">
                  <span class="font-semibold">In this tool:</span> {{ node?.note }}
                </p>
              </div>
              <button
                type="button"
                (click)="viewInTaxonomy.emit(difference.code)"
                class="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-900 hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <i class="pi pi-sitemap text-xs" aria-hidden="true"></i>
                View in taxonomy
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  standalone: false,
})
export class DsdDifferenceCardComponent {
  @Input() difference!: DsdDifference;
  /** Position in the list, to build unique ids for aria-controls. */
  @Input() index = 0;
  @Input() expanded = false;
  @Output() expandedChange = new EventEmitter<boolean>();
  /** The taxonomy of the service; null while it is not available (the card works without it). */
  @Input() taxonomy: DsdTaxonomy | null = null;
  /** Opens the taxonomy window on this code. */
  @Output() viewInTaxonomy = new EventEmitter<string>();

  learnMore = false;

  get hasA(): boolean {
    return !!this.difference.value_a;
  }

  get hasB(): boolean {
    return !!this.difference.value_b;
  }

  /** First sentence of the detail, for the header (see detailSummary). */
  get summary(): string {
    return detailSummary(this.difference.detail);
  }

  /** The node of the code in the taxonomy: path, official definition and note. */
  get node(): DsdTaxonomyNode | null {
    return this.taxonomy?.nodes.find((n) => n.code === this.difference.code) ?? null;
  }

  get taxonomyVersion(): string | null {
    return this.taxonomy?.version ?? null;
  }

  get badgeClasses(): string {
    return dimensionTone(this.difference.perspective, this.taxonomy).badge;
  }

  get headerId(): string {
    return `dsd-card-${this.index}-header`;
  }

  get bodyId(): string {
    return `dsd-card-${this.index}-body`;
  }

  get learnId(): string {
    return `dsd-card-${this.index}-learn`;
  }
}
