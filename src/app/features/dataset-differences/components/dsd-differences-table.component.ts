import { Component, EventEmitter, Input, OnChanges, Output, ViewChild } from "@angular/core";
import { Table } from "primeng/table";
import { DIFFERENCE_COLUMNS, DsdDifference } from "../models/dataset-differences.models";

/**
 * The differences that count, with exactly the 7 columns of the taxonomy v0.1
 * in their order. Sortable, with a filter by perspective and a text search.
 */
@Component({
  selector: "app-dsd-differences-table",
  template: `
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
      <!-- Title and tools -->
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
        <div class="flex items-center gap-2">
          <h3 class="text-lg font-bold" style="color: rgb(0, 32, 96);">Differences</h3>
          <span class="text-sm text-gray-500">({{ differences.length }})</span>
          <button
            type="button"
            (click)="help.emit()"
            pTooltip="What does each column mean?"
            tooltipPosition="top"
            aria-label="What does each column mean?"
            class="w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:bg-blue-100"
            style="background-color: rgba(0, 32, 96, 0.1); color: rgb(0, 32, 96);">
            <i class="pi pi-question"></i>
          </button>
        </div>

        <div *ngIf="differences.length > 0" class="flex flex-col sm:flex-row gap-3">
          <p-dropdown
            [options]="perspectiveOptions"
            [(ngModel)]="selectedPerspective"
            (onChange)="onPerspectiveChange()"
            [showClear]="true"
            placeholder="All perspectives"
            styleClass="w-full sm:w-56">
          </p-dropdown>
          <span class="p-input-icon-left w-full sm:w-64">
            <i class="pi pi-search"></i>
            <input
              pInputText
              type="text"
              class="w-full"
              placeholder="Search in the table"
              [(ngModel)]="searchText"
              (input)="onSearch()">
          </span>
        </div>
      </div>

      <p-table
        #dt
        [value]="differences"
        [globalFilterFields]="globalFilterFields"
        [paginator]="differences.length > pageSize"
        [rows]="pageSize"
        [rowHover]="true"
        styleClass="p-datatable-sm p-datatable-gridlines"
        [tableStyle]="{ 'min-width': '60rem' }">
        <ng-template pTemplate="header">
          <tr>
            <th *ngFor="let col of columns" [pSortableColumn]="col.key" class="align-top">
              <div class="flex items-start gap-1">
                <div>
                  <div class="text-sm font-semibold text-gray-800">{{ col.title }}</div>
                  <div class="text-xs font-mono font-normal text-gray-500">{{ col.key }}</div>
                </div>
                <p-sortIcon [field]="col.key"></p-sortIcon>
              </div>
            </th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-row>
          <tr>
            <td class="font-mono text-sm font-semibold whitespace-nowrap" style="color: rgb(0, 32, 96);">{{ row.code }}</td>
            <td class="text-sm">{{ row.difference }}</td>
            <td class="text-sm whitespace-nowrap">{{ row.perspective }}</td>
            <td class="text-sm font-mono break-all">{{ row.column_or_file }}</td>
            <td class="text-sm break-all">{{ row.value_a }}</td>
            <td class="text-sm break-all">{{ row.value_b }}</td>
            <td class="text-sm text-gray-700">{{ row.detail }}</td>
          </tr>
        </ng-template>
        <ng-template pTemplate="emptymessage">
          <tr>
            <td [attr.colspan]="columns.length" class="text-center py-10">
              <ng-container *ngIf="differences.length === 0; else noMatches">
                <i class="pi pi-check-circle text-3xl text-green-500 mb-2"></i>
                <p class="font-medium text-gray-800">No differences that count were found</p>
                <p *ngIf="emptyReason" class="text-sm text-gray-600 mt-2 max-w-2xl mx-auto">{{ emptyReason }}</p>
              </ng-container>
              <ng-template #noMatches>
                <p class="text-gray-600">No differences match the filters.</p>
              </ng-template>
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>
  `,
  standalone: false,
})
export class DsdDifferencesTableComponent implements OnChanges {
  @Input() differences: DsdDifference[] = [];
  /** Why there are no differences (status not "ok"), shown in the empty message. */
  @Input() emptyReason: string | null = null;
  @Output() help = new EventEmitter<void>();

  @ViewChild("dt") table?: Table;

  readonly columns = DIFFERENCE_COLUMNS;
  readonly globalFilterFields = DIFFERENCE_COLUMNS.map((c) => c.key as string);
  readonly pageSize = 25;

  perspectiveOptions: string[] = [];
  selectedPerspective: string | null = null;
  searchText = "";

  ngOnChanges(): void {
    this.perspectiveOptions = Array.from(new Set(this.differences.map((d) => d.perspective).filter((p) => !!p)));
    this.selectedPerspective = null;
    this.searchText = "";
    this.table?.reset();
  }

  onPerspectiveChange(): void {
    this.table?.filter(this.selectedPerspective || null, "perspective", "equals");
  }

  onSearch(): void {
    this.table?.filterGlobal(this.searchText, "contains");
  }
}
