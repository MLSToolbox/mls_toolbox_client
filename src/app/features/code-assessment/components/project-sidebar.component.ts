import { Component, Input, Output, EventEmitter } from '@angular/core';
import { TreeStructure, ChildChild } from '@app/core/models/upload-zip.model';

// Extracted out of AssessmentResultsFinalComponent: the left-hand project
// tree panel (New Analysis / Download Results / Project Overview buttons
// plus the recursive tree). Pure markup move - the parent still owns
// selection state and decides what "selecting a node" means.
@Component({
  selector: 'app-project-sidebar',
  template: `
    <div class="w-80 h-full bg-white border-r border-gray-200 flex flex-col flex-shrink-0">
      <div class="border-b border-gray-200 px-4 py-3 bg-gradient-to-r from-blue-50 to-indigo-50">
        <!-- New Analysis Button -->
        <button
          (click)="newAnalysis.emit()"
          class="w-full px-3 py-2 mb-3 text-sm font-medium text-white rounded-lg transition-all hover:shadow-lg flex items-center justify-center gap-2"
          style="background: linear-gradient(135deg, rgb(0, 32, 96) 0%, rgb(0, 50, 120) 100%);">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
          </svg>
          New Analysis
        </button>

        <!-- Download Results Button -->
        <button
          (click)="exportResults.emit()"
          class="w-full px-3 py-2 mb-3 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
          </svg>
          Download Results
        </button>

        <!-- Project Overview Button: the only way back to the top-level
             summary screen once a module/folder has been selected, since
             selecting the root tree node shows its aggregated metrics
             instead of resetting the selection. -->
        <button
          (click)="projectOverviewRequested.emit()"
          class="w-full px-3 py-2 mb-3 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          [ngClass]="!selectedPath
            ? 'bg-blue-50 border-2 border-blue-600 text-blue-700'
            : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
          </svg>
          Project Overview
        </button>

        <h3 class="text-sm font-bold text-gray-900 mb-1">Project Structure</h3>
        <p class="text-xs text-gray-600">Click on any module to see metrics</p>
      </div>

      <div class="flex-1 overflow-y-auto p-4">
        <div *ngIf="projectStructure">
          <div
            class="flex items-center gap-2 py-2 px-3 rounded-lg font-semibold text-blue-900 bg-blue-50 mb-2 cursor-pointer hover:bg-blue-100 transition-colors"
            (click)="nodeSelected.emit({ path: projectStructure.path, type: 'directory', node: projectStructure })">
            <svg class="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
            </svg>
            <span class="text-sm">{{ projectStructure.name }}</span>
          </div>

          <div class="ml-2">
            <ng-container *ngFor="let child of projectStructure.children">
              <app-tree-node-clickable
                [node]="child"
                [level]="1"
                [selectedPath]="selectedPath"
                [pathsWithMetrics]="pathsWithMetrics"
                (nodeSelected)="nodeSelected.emit($event)">
              </app-tree-node-clickable>
            </ng-container>
          </div>
        </div>
      </div>
    </div>
  `,
  standalone: false
})
export class ProjectSidebarComponent {
  @Input() projectStructure: TreeStructure | null = null;
  @Input() selectedPath: string | null = null;
  @Input() pathsWithMetrics: Set<string> = new Set();

  @Output() newAnalysis = new EventEmitter<void>();
  @Output() exportResults = new EventEmitter<void>();
  @Output() projectOverviewRequested = new EventEmitter<void>();
  @Output() nodeSelected = new EventEmitter<{ path: string, type: 'file' | 'directory', node: ChildChild | TreeStructure }>();
}
