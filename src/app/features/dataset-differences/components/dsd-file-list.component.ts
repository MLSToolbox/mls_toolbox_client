import { Component, Input } from "@angular/core";
import { DsdVersionUpload } from "../models/dataset-differences.models";

/**
 * Files of one version, as listed by the upload (at most 200), in a
 * collapsible panel.
 */
@Component({
  selector: "app-dsd-file-list",
  template: `
    <p-panel *ngIf="version" [toggleable]="true" [collapsed]="true" styleClass="h-full">
      <ng-template pTemplate="header">
        <div class="flex items-center gap-2 min-w-0">
          <i class="pi pi-folder" style="color: rgb(0, 32, 96);"></i>
          <span class="font-semibold truncate" style="color: rgb(0, 32, 96);">
            Files of version {{ letter }} &middot; {{ version.name }}
          </span>
          <span class="text-sm text-gray-500 whitespace-nowrap">({{ version.n_files }})</span>
        </div>
      </ng-template>

      <div *ngIf="version.truncated" class="mb-3 p-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900">
        Showing the first {{ version.files.length }} of {{ version.n_files }} files: the list was cut at {{ version.files.length }}.
      </div>
      <p *ngIf="version.files.length === 0" class="text-sm text-gray-500">The zip has no files.</p>
      <ul class="max-h-80 overflow-y-auto text-sm font-mono text-gray-700 space-y-1">
        <li *ngFor="let path of version.files" class="flex items-start gap-2 break-all">
          <i class="pi pi-file text-xs text-gray-400 mt-1"></i>
          <span>{{ path }}</span>
        </li>
      </ul>
    </p-panel>
  `,
  standalone: false,
})
export class DsdFileListComponent {
  @Input() letter = "A";
  @Input() version: DsdVersionUpload | null = null;
}
