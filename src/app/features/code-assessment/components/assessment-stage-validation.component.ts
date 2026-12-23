import { Component, Input, Output, EventEmitter } from '@angular/core';
import {
  TreeStructure,
  AutoDetectedPipeline,
} from '@app/core/models/upload-zip.model';
import { StageEditorCoordinatorService } from '../services/stage-editor-coordinator.service';
import { PipelineStageMergeService } from '../services/pipeline-stage-merge.service';

@Component({
  selector: 'app-assessment-stage-validation',
  providers: [StageEditorCoordinatorService],
  template: `
    <div class="w-full max-w-5xl mx-auto px-4 py-8">
      <div class="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div class="border-b border-gray-200 px-6 py-4">
          <div class="flex items-center gap-3">
            <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <h2 class="text-xl font-bold text-gray-900">Validate Pipeline</h2>
          </div>
          <p class="text-sm text-gray-600 mt-2">
            Review the pipeline stages detected for each module before running the analysis. Hover a stage tag to see why it was detected. Mixed content detection can produce false positives - use Edit to correct it per module.
          </p>
        </div>

        <!-- Summary banner -->
        <div class="px-6 py-4 border-b border-gray-200 bg-gray-50 flex flex-wrap gap-3">
          <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-800">
            <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <span><strong>{{ filesWithStagesCount }}</strong> of <strong>{{ totalFilesAnalyzed }}</strong> modules have a detected stage</span>
          </div>
          <div
            *ngIf="syntaxErrorFiles.length > 0"
            class="flex items-start gap-2 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
          >
            <svg class="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <span>
              <strong>{{ syntaxErrorFiles.length }}</strong> module(s) with a syntax error: detailed cohesion/structure metrics won't be available for them, but module name and keyword evidence is still used where possible.
              <span class="block mt-1 font-mono text-xs text-red-700">{{ syntaxErrorFiles.join(', ') }}</span>
            </span>
          </div>
        </div>

        <div class="p-6 max-h-[500px] overflow-y-auto">
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Project Structure</span>
            <button
              (click)="toggleEditMode()"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex-shrink-0"
              [ngClass]="isEditingPipeline
                ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'"
            >
              <svg *ngIf="!isEditingPipeline" class="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>
              </svg>
              <svg *ngIf="isEditingPipeline" class="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
              </svg>
              {{ isEditingPipeline ? 'Done Editing' : 'Edit Stages' }}
            </button>
          </div>

          <div *ngIf="projectStructure" class="space-y-1">
            <div class="flex items-center gap-2 py-2 px-3 bg-blue-50 rounded-lg font-semibold text-blue-900">
              <svg class="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
              </svg>
              {{ projectStructure.name }}
            </div>

            <div class="ml-4" *ngIf="projectStructure.children">
              <ng-container *ngFor="let child of projectStructure.children">
                <app-tree-node
                  [node]="child"
                  [level]="1"
                  [detectedPipeline]="autoDetectedPipeline"
                  [isEditing]="isEditingPipeline"
                  [manualStages]="manualFileStages"
                  [manualMixedContent]="manualMixedContentOverrides"
                  (stagesChange)="onFileStagesChange($event)"
                  (mixedContentChange)="onMixedContentChange($event)"
                >
                </app-tree-node>
              </ng-container>
            </div>
          </div>

          <div *ngIf="!projectStructure" class="text-center py-12 text-gray-500">
            <p class="font-medium">No structure available</p>
          </div>
        </div>

        <div class="border-t border-gray-200 p-6">
          <div class="flex flex-col sm:flex-row gap-3 sm:justify-between">
            <button
              (click)="onBack()"
              class="px-6 py-3 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200 flex items-center justify-center gap-2"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
              </svg>
              Back to Upload
            </button>
            <button
              (click)="openConfirmModal()"
              [disabled]="!hasAnalyzableFiles"
              class="px-6 py-3 text-sm font-medium text-white rounded-lg transition-all duration-200 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 btn-gradient-primary"
            >
              Confirm stages and continue
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
              </svg>
            </button>
          </div>
          <p *ngIf="!hasAnalyzableFiles" class="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
            Assign at least one valid stage to a module before continuing.
          </p>
        </div>
      </div>
    </div>

    <!-- Confirmation modal -->
    <app-modal-shell *ngIf="showConfirmModal" (closed)="cancelConfirm()">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-lg font-bold text-gray-900">Confirm pipeline stages?</h3>
          <p class="text-sm text-gray-600 mt-1">This is what will be sent to the analysis.</p>
        </div>

        <div class="px-6 py-4 space-y-3">
          <div class="flex items-center justify-between text-sm">
            <span class="text-gray-600">Modules with a stage assigned</span>
            <span class="font-semibold text-gray-900">{{ filesWithStagesCount }}</span>
          </div>
          <div class="flex items-center justify-between text-sm" *ngIf="filesWithoutStageCount > 0">
            <span class="text-gray-600">Modules without a stage (will be skipped)</span>
            <span class="font-semibold text-amber-700">{{ filesWithoutStageCount }}</span>
          </div>
          <div class="flex items-center justify-between text-sm" *ngIf="syntaxErrorFiles.length > 0">
            <span class="text-gray-600">Modules with a syntax error</span>
            <span class="font-semibold text-red-700">{{ syntaxErrorFiles.length }}</span>
          </div>
        </div>

        <div class="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button
            (click)="cancelConfirm()"
            class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            (click)="confirmAndContinue()"
            class="px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors btn-gradient-primary"
          >
            Confirm
          </button>
        </div>
    </app-modal-shell>
  `,
  standalone: false,
})
export class AssessmentStageValidationComponent {
  @Input() projectStructure: TreeStructure | null = null;
  @Input() autoDetectedPipeline: AutoDetectedPipeline | null = null;
  @Output() confirmed = new EventEmitter<{
    manualFileStages: Record<string, string[]>;
    manualMixedContentOverrides: Record<string, boolean>;
  }>();
  @Output() back = new EventEmitter<void>();

  isEditingPipeline = false;
  showConfirmModal = false;
  manualFileStages: { [key: string]: string[] } = {};
  manualMixedContentOverrides: { [key: string]: boolean } = {};

  constructor(
    private readonly stageEditor: StageEditorCoordinatorService,
    private readonly stageMerge: PipelineStageMergeService,
  ) {}

  get totalFilesAnalyzed(): number {
    return this.autoDetectedPipeline?.files_analyzed || 0;
  }

  get filesWithStagesCount(): number {
    return Object.values(this.getMergedFileStages()).filter((stages) => stages.length > 0).length;
  }

  get filesWithoutStageCount(): number {
    return Object.values(this.getMergedFileStages()).filter((stages) => stages.length === 0).length;
  }

  get hasAnalyzableFiles(): boolean {
    return this.filesWithStagesCount > 0;
  }

  get syntaxErrorFiles(): string[] {
    return this.autoDetectedPipeline?.syntax_error_files || [];
  }

  toggleEditMode(): void {
    this.isEditingPipeline = !this.isEditingPipeline;
    if (!this.isEditingPipeline) {
      this.stageEditor.closeAll();
    }
  }

  onFileStagesChange(event: { file: string; stages: string[] }): void {
    const normalizedFile = this.normalizePath(event.file);
    if (!normalizedFile) {
      return;
    }
    this.manualFileStages[normalizedFile] = event.stages;
  }

  onMixedContentChange(event: { file: string; mixedContent: boolean }): void {
    const normalizedFile = this.normalizePath(event.file);
    if (!normalizedFile) {
      return;
    }
    this.manualMixedContentOverrides[normalizedFile] = event.mixedContent;
  }

  openConfirmModal(): void {
    this.showConfirmModal = true;
  }

  cancelConfirm(): void {
    this.showConfirmModal = false;
  }

  confirmAndContinue(): void {
    this.showConfirmModal = false;
    this.confirmed.emit({
      manualFileStages: this.manualFileStages,
      manualMixedContentOverrides: this.manualMixedContentOverrides,
    });
  }

  onBack(): void {
    this.back.emit();
  }

  /**
   * Merges the backend's auto-detected file_stages with any stages the user
   * has edited in this session, so the summary banner and confirmation
   * modal reflect what will actually be sent to the analysis - not just the
   * original upload-time snapshot.
   */
  private getMergedFileStages(): Record<string, string[]> {
    return this.stageMerge.mergeStages(this.autoDetectedPipeline, this.manualFileStages);
  }

  private normalizePath(path: string): string {
    return path.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  }
}
