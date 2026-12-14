import { Component, Input, OnChanges } from "@angular/core";
import { DsdFileNode, DsdVersionUpload } from "../models/dataset-differences.models";

/** Builds a folder tree from the relative POSIX paths of the upload (folders first, then files, by name). */
export function buildFileTree(paths: string[]): DsdFileNode[] {
  const root: DsdFileNode = { name: "", path: "", isDirectory: true, children: [] };
  for (const path of paths) {
    const parts = path.split("/").filter((p) => p.length > 0);
    let node = root;
    parts.forEach((part, i) => {
      const isDirectory = i < parts.length - 1;
      const childPath = parts.slice(0, i + 1).join("/");
      let child = node.children.find((c) => c.name === part && c.isDirectory === isDirectory);
      if (!child) {
        child = { name: part, path: childPath, isDirectory, children: [] };
        node.children.push(child);
      }
      node = child;
    });
  }
  const sort = (nodes: DsdFileNode[]): DsdFileNode[] => {
    nodes.sort((a, b) => (a.isDirectory === b.isDirectory ? a.name.localeCompare(b.name) : a.isDirectory ? -1 : 1));
    nodes.forEach((n) => sort(n.children));
    return nodes;
  };
  return sort(root.children);
}

/**
 * Files of one version (from the upload, at most 200), as a collapsible tree
 * with the folder and file look of the project structure of Code Assessment.
 */
@Component({
  selector: "app-dsd-file-list",
  template: `
    <div *ngIf="version">
      <button
        type="button"
        class="w-full flex items-center gap-2 py-2 px-3 rounded-lg font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        [attr.aria-expanded]="expanded"
        (click)="expanded = !expanded">
        <svg class="w-4 h-4 text-gray-500 transition-transform flex-shrink-0" [class.rotate-90]="expanded"
             fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
        </svg>
        <svg class="w-5 h-5 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
        </svg>
        <span class="text-sm flex-1 min-w-0 truncate">Files of version {{ letter }}</span>
        <span class="text-xs font-normal text-gray-500">{{ version.n_files }}</span>
      </button>

      <div *ngIf="expanded" class="mt-1">
        <p *ngIf="version.truncated" class="mx-1 mb-2 p-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900">
          Showing the first {{ version.files.length }} of {{ version.n_files }} files.
        </p>
        <p *ngIf="version.files.length === 0" class="px-3 py-1 text-xs text-gray-500">The zip has no files.</p>
        <app-dsd-file-tree-node *ngFor="let node of tree" [node]="node" [level]="0"></app-dsd-file-tree-node>
      </div>
    </div>
  `,
  standalone: false,
})
export class DsdFileListComponent implements OnChanges {
  @Input() letter = "A";
  @Input() version: DsdVersionUpload | null = null;

  expanded = true;
  tree: DsdFileNode[] = [];

  ngOnChanges(): void {
    this.tree = buildFileTree(this.version?.files || []);
  }
}

/** One folder or file of the tree; folders open and close (they start closed). */
@Component({
  selector: "app-dsd-file-tree-node",
  template: `
    <div>
      <button
        *ngIf="node.isDirectory; else fileRow"
        type="button"
        class="w-full flex items-center gap-2 py-1.5 px-3 rounded-lg transition-colors hover:bg-gray-100 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        [style.padding-left.px]="level * 16 + 12"
        [attr.aria-expanded]="isExpanded"
        (click)="isExpanded = !isExpanded">
        <svg class="w-4 h-4 text-gray-400 transition-transform flex-shrink-0" [class.rotate-90]="isExpanded"
             fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
        </svg>
        <svg class="w-5 h-5 flex-shrink-0" [class.text-blue-500]="isExpanded" [class.text-gray-400]="!isExpanded"
             fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
        </svg>
        <span class="text-sm font-medium text-gray-900 flex-1 min-w-0 truncate" [title]="node.path">{{ node.name }}</span>
      </button>

      <ng-template #fileRow>
        <div class="flex items-center gap-2 py-1.5 px-3 rounded-lg" [style.padding-left.px]="level * 16 + 12">
          <div class="w-4 h-4 flex-shrink-0"></div>
          <svg class="w-5 h-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
          </svg>
          <span class="text-sm text-gray-700 flex-1 min-w-0 truncate" [title]="node.path">{{ node.name }}</span>
        </div>
      </ng-template>

      <div *ngIf="node.isDirectory && isExpanded">
        <app-dsd-file-tree-node *ngFor="let child of node.children" [node]="child" [level]="level + 1"></app-dsd-file-tree-node>
      </div>
    </div>
  `,
  standalone: false,
})
export class DsdFileTreeNodeComponent {
  @Input() node!: DsdFileNode;
  @Input() level = 0;

  isExpanded = false;
}
