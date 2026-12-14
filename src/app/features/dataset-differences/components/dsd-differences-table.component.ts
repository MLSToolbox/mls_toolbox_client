import { Component, Input } from "@angular/core";
import { DIFFERENCE_COLUMNS, DsdDifference } from "../models/dataset-differences.models";

/**
 * The differences as a table with exactly the 7 columns of the taxonomy v0.1,
 * in their order (the view asked for by the tutors). It receives the list
 * already filtered by the panel and starts in the order given by the core
 * (by code, as the CSV); clicking a header sorts by that column.
 */
@Component({
  selector: "app-dsd-differences-table",
  template: `
    <p-table
      [value]="differences"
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
    </p-table>
  `,
  standalone: false,
})
export class DsdDifferencesTableComponent {
  /** Rows to show (already filtered), in the order of the core. */
  @Input() differences: DsdDifference[] = [];

  readonly columns = DIFFERENCE_COLUMNS;
  readonly pageSize = 25;
}
