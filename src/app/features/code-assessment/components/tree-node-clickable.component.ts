import { Component, Input, Output, EventEmitter } from '@angular/core';
import { ChildChild } from '@app/core/models/upload-zip.model';

@Component({
  selector: 'app-tree-node-clickable',
  template: `
    <div>
      <div
        class="flex items-center gap-2 py-1.5 px-3 rounded-lg transition-colors cursor-pointer group"
        [class.bg-blue-100]="node.path === selectedPath"
        [class.hover:bg-gray-100]="node.path !== selectedPath"
        [style.padding-left.px]="level * 16 + 12"
        (click)="onNodeClick()">

        <svg *ngIf="isDirectory"
             class="w-4 h-4 text-gray-400 transition-transform flex-shrink-0"
             [class.rotate-90]="isExpanded"
             fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
        </svg>

        <div class="w-4 h-4 flex-shrink-0" *ngIf="!isDirectory"></div>

        <svg *ngIf="isDirectory"
             class="w-5 h-5 flex-shrink-0"
             [class.text-blue-500]="isExpanded || node.path === selectedPath"
             [class.text-gray-400]="!isExpanded && node.path !== selectedPath"
             fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
        </svg>

        <svg *ngIf="!isDirectory && isPythonFile"
             class="w-5 h-5 text-blue-600 flex-shrink-0"
             fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
        </svg>

        <svg *ngIf="!isDirectory && !isPythonFile"
             class="w-5 h-5 text-gray-400 flex-shrink-0"
             fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
        </svg>

        <span class="text-sm flex-1 min-w-0 truncate"
              [class.font-medium]="isDirectory"
              [class.text-blue-900]="node.path === selectedPath"
              [class.text-gray-900]="isDirectory && node.path !== selectedPath"
              [class.text-gray-700]="!isDirectory && node.path !== selectedPath">
          {{ node.name }}
        </span>

        <!-- Orange dot for folders with metrics, blue for files -->
        <div *ngIf="hasMetrics"
             class="w-2 h-2 rounded-full ml-2"
             [class.bg-orange-500]="isDirectory"
             [class.bg-blue-500]="!isDirectory"
             title="Has metrics"></div>
      </div>

      <div *ngIf="isDirectory && isExpanded && node.children">
        <ng-container *ngFor="let child of node.children">
          <app-tree-node-clickable
            [node]="child"
            [level]="level + 1"
            [selectedPath]="selectedPath"
            [pathsWithMetrics]="pathsWithMetrics"
            (nodeSelected)="nodeSelected.emit($event)">
          </app-tree-node-clickable>
        </ng-container>
      </div>
    </div>
  `,
  standalone: false
})
export class TreeNodeClickableComponent {
  @Input() node!: ChildChild;
  @Input() level = 0;
  @Input() selectedPath: string | null = null;
  @Input() pathsWithMetrics: Set<string> = new Set();
  @Output() nodeSelected = new EventEmitter<{ path: string, type: 'file' | 'directory', node: any }>();

  isExpanded = false;

  get isDirectory(): boolean {
    return this.node.type === 'directory';
  }

  get isPythonFile(): boolean {
    return this.node.name.endsWith('.py');
  }

  get hasMetrics(): boolean {
    return (
      this.pathsWithMetrics.has(this.node.path) ||
      this.pathsWithMetrics.has('/' + this.node.path) ||
      this.pathsWithMetrics.has(this.node.path.replace(/^\//, ''))
    );
  }

  onNodeClick(): void {
    if (this.isDirectory) {
      this.isExpanded = !this.isExpanded;
    }
    this.nodeSelected.emit({
      path: this.node.path,
      type: this.isDirectory ? 'directory' : 'file',
      node: this.node
    });
  }
}
