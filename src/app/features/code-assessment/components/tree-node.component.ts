import { Component, Input, Output, EventEmitter } from '@angular/core';
import { ChildChild, AutoDetectedPipeline } from '@app/core/models/upload-zip.model';
import { StageEditorCoordinatorService } from '../services/stage-editor-coordinator.service';
import { TreeStageResolverService, TreeStageContext } from '../services/tree-stage-resolver.service';

// Extracted out of AssessmentStageValidationComponent: the recursive
// project-structure tree used in the Validate Pipeline step, with its
// per-file stage selector and mixed-content toggle. Pure markup/logic
// move - the parent still owns the actual manualFileStages/
// manualMixedContentOverrides state, this only emits changes to it.
@Component({
  selector: 'app-tree-node',
  template: `
    <div>
      <div
        class="flex items-center gap-2 py-1.5 px-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group"
        [style.padding-left.px]="level * 16 + 12"
        (click)="toggleExpanded()"
      >
        <svg
          *ngIf="isDirectory"
          class="w-4 h-4 text-gray-400 transition-transform flex-shrink-0"
          [class.rotate-90]="isExpanded"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
        </svg>

        <div class="w-4 h-4 flex-shrink-0" *ngIf="!isDirectory"></div>

        <svg
          *ngIf="isDirectory"
          class="w-5 h-5 flex-shrink-0"
          [class.text-blue-500]="isExpanded"
          [class.text-orange-500]="!isExpanded && hasSelectedContent"
          [class.text-gray-400]="!isExpanded && !hasSelectedContent"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
        </svg>

        <svg
          *ngIf="!isDirectory && isPythonFile"
          class="w-5 h-5 flex-shrink-0"
          [class.text-orange-500]="hasStages"
          [class.text-blue-600]="!hasStages"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
        </svg>

        <svg
          *ngIf="!isDirectory && !isPythonFile"
          class="w-5 h-5 text-gray-400 flex-shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
        </svg>

        <span
          class="text-sm flex-1 min-w-0 truncate"
          [class.font-medium]="isDirectory"
          [class.text-gray-900]="isDirectory"
          [class.text-gray-700]="!isDirectory"
        >
          {{ node.name }}
        </span>

        <span
          *ngIf="!isDirectory && node.size !== undefined"
          class="text-xs text-gray-500 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          {{ formatSize(node.size) }}
        </span>

        <span
          *ngIf="!isDirectory && node.valid_syntax === false"
          class="px-2 py-0.5 text-xs font-medium bg-red-100 text-red-800 rounded flex-shrink-0"
          title="Syntax error: detailed cohesion/structure metrics are unavailable for this module. Name and keyword evidence is still used for stage detection."
        >
          Invalid Syntax
        </span>

        <div
          *ngIf="!isDirectory && !isEditing && getDetectedStages().length > 0"
          class="flex gap-1 flex-shrink-0"
        >
          <span
            *ngFor="let stage of getDetectedStages()"
            class="px-2 py-0.5 text-xs font-medium rounded"
            [ngClass]="getStageColor(stage)"
            [title]="getStageEvidenceTitle(stage)"
          >
            {{ formatStageName(stage) }}
          </span>
        </div>

        <span
          *ngIf="!isDirectory && !isEditing && getEffectiveMixedContent()"
          class="px-2 py-0.5 text-xs font-medium bg-gray-800 text-white rounded flex-shrink-0 whitespace-nowrap ml-1"
          [title]="mixedContentTitle"
        >
          Mixed Content{{ isMixedContentOverridden() ? ' (manual)' : '' }}
        </span>

        <div
          *ngIf="!isDirectory && isEditing"
          class="flex items-center gap-1 flex-shrink-0 ml-auto"
          (click)="$event.stopPropagation()"
        >
          <div class="relative">
            <button
              (click)="toggleStageSelector()"
              class="p-1 rounded hover:bg-gray-200 transition-colors"
              [class.text-orange-500]="hasStages"
              [class.bg-orange-50]="hasStages"
              [class.text-gray-400]="!isStageSelectorOpen && !hasStages"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>
              </svg>
            </button>

            <div
              *ngIf="isStageSelectorOpen"
              class="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 w-64 p-2"
            >
              <div class="flex justify-between items-center mb-2 px-2">
                <span class="text-xs font-semibold text-gray-500">Select Stages (Max 5)</span>
                <button (click)="closeStageSelector()" class="text-gray-400 hover:text-gray-600">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                  </svg>
                </button>
              </div>
              <div
                *ngFor="let stage of availableStages"
                class="flex items-center gap-2 p-1 hover:bg-gray-50 rounded cursor-pointer"
                (click)="toggleStage(stage)"
              >
                <input
                  type="checkbox"
                  [checked]="isStageSelected(stage)"
                  class="rounded text-blue-600 focus:ring-blue-500 pointer-events-none"
                />
                <span class="text-sm text-gray-700">{{ formatStageName(stage) }}</span>
              </div>
              <div class="flex justify-end mt-2 pt-2 border-t border-gray-100">
                <button
                  (click)="closeStageSelector()"
                  class="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>

          <div class="flex gap-1 ml-2">
            <span
              *ngFor="let stage of getEffectiveStages()"
              class="px-2 py-0.5 text-xs font-medium rounded"
              [ngClass]="getStageColor(stage)"
            >
              {{ formatStageName(stage) }}
            </span>
          </div>

          <label
            class="flex items-center justify-center gap-1.5 px-2 py-0.5 rounded cursor-pointer select-none transition-colors w-32 ml-2 flex-shrink-0 whitespace-nowrap"
            [ngClass]="getEffectiveMixedContent()
              ? 'bg-gray-800 text-white'
              : 'bg-white text-gray-500 border border-gray-300 hover:bg-gray-50'"
            [title]="mixedContentTitle"
          >
            <input
              type="checkbox"
              [checked]="getEffectiveMixedContent()"
              (change)="toggleMixedContent()"
              class="rounded text-blue-600 focus:ring-blue-500 pointer-events-none"
            />
            <span class="text-xs font-medium">Mixed Content</span>
          </label>
        </div>
      </div>

      <div *ngIf="isDirectory && isExpanded && node.children">
        <ng-container *ngFor="let child of node.children">
          <app-tree-node
            [node]="child"
            [level]="level + 1"
            [detectedPipeline]="detectedPipeline"
            [isEditing]="isEditing"
            [manualStages]="manualStages"
            [manualMixedContent]="manualMixedContent"
            (stagesChange)="stagesChange.emit($event)"
            (mixedContentChange)="mixedContentChange.emit($event)"
          >
          </app-tree-node>
        </ng-container>
      </div>
    </div>
  `,
  standalone: false,
})
export class TreeNodeComponent {
  @Input() node!: ChildChild;
  @Input() level = 0;
  @Input() detectedPipeline: AutoDetectedPipeline | null = null;
  @Input() isEditing = false;
  @Input() manualStages: { [key: string]: string[] } = {};
  @Input() manualMixedContent: { [key: string]: boolean } = {};
  @Output() stagesChange = new EventEmitter<{
    file: string;
    stages: string[];
  }>();
  @Output() mixedContentChange = new EventEmitter<{
    file: string;
    mixedContent: boolean;
  }>();

  availableStages = [
    'data_collection',
    'data_cleaning',
    'feature_engineering',
    'model_training',
    'model_evaluation',
  ];

  isExpanded = false;

  constructor(
    private readonly stageEditor: StageEditorCoordinatorService,
    private readonly stageResolver: TreeStageResolverService,
  ) {}

  private get context(): TreeStageContext {
    return {
      detectedPipeline: this.detectedPipeline,
      manualStages: this.manualStages,
      manualMixedContent: this.manualMixedContent,
    };
  }

  get isDirectory(): boolean {
    return this.node.type === 'directory';
  }

  get isPythonFile(): boolean {
    return this.node.name.endsWith('.py');
  }

  get hasStages(): boolean {
    return this.getEffectiveStages().length > 0;
  }

  get hasSelectedContent(): boolean {
    if (!this.isDirectory) return false;
    return this.stageResolver.checkChildrenForStages(this.node, this.context);
  }

  /**
   * Identity used to coordinate with sibling/cousin tree nodes so only one
   * "Select Stages" popup is ever open at a time across the whole tree.
   */
  private get nodePath(): string {
    return this.stageResolver.normalizePath(this.node.path || this.node.name || '');
  }

  get isStageSelectorOpen(): boolean {
    return this.stageEditor.isOpen(this.nodePath);
  }

  toggleStageSelector(): void {
    this.stageEditor.toggle(this.nodePath);
  }

  closeStageSelector(): void {
    this.stageEditor.closeAll();
  }

  toggleExpanded(): void {
    if (this.isDirectory) {
      this.isExpanded = !this.isExpanded;
    }
  }

  formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  getDetectedStages(): string[] {
    if (this.isDirectory) {
      return [];
    }
    return this.stageResolver.getAutoDetectedStages(this.nodePath, this.context);
  }

  getStageEvidenceTitle(stage: string): string {
    return this.stageResolver.getStageEvidenceTitle(stage, this.nodePath, this.context);
  }

  get hasMixedContent(): boolean {
    return this.stageResolver.hasMixedContent(this.nodePath, this.context);
  }

  get mixedContentTitle(): string {
    return this.stageResolver.getMixedContentTitle(this.nodePath, this.context);
  }

  getManualMixedContent(): boolean | null {
    return this.stageResolver.getManualMixedContent(this.nodePath, this.context);
  }

  isMixedContentOverridden(): boolean {
    return this.getManualMixedContent() !== null;
  }

  getEffectiveMixedContent(): boolean {
    return this.stageResolver.getEffectiveMixedContent(this.nodePath, this.context);
  }

  toggleMixedContent(): void {
    this.mixedContentChange.emit({
      file: this.node.path || this.node.name,
      mixedContent: !this.getEffectiveMixedContent(),
    });
  }

  formatStageName(stage: string): string {
    return this.stageResolver.formatStageName(stage);
  }

  getStageColor(stage: string): string {
    return this.stageResolver.getStageColor(stage);
  }

  getManualStages(): string[] {
    return this.stageResolver.getManualStages(this.nodePath, this.context);
  }

  getEffectiveStages(): string[] {
    return this.stageResolver.getEffectiveStages(this.nodePath, this.context);
  }

  isStageSelected(stage: string): boolean {
    return this.getEffectiveStages().includes(stage);
  }

  toggleStage(stage: string): void {
    const currentStages = [...this.getEffectiveStages()];
    const index = currentStages.indexOf(stage);

    if (index > -1) {
      currentStages.splice(index, 1);
    } else {
      if (currentStages.length < 5) {
        currentStages.push(stage);
      }
    }

    this.stagesChange.emit({
      file: this.node.path || this.node.name,
      stages: currentStages,
    });
  }
}
