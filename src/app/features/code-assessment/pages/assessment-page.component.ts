import { Component, OnInit, OnDestroy } from '@angular/core';
import { saveAs } from "file-saver";
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { CodeAssessmentService } from '../services/code-assessment.service';
import {
  AssessmentState,
  AssessmentStep,
  AssessmentStepEnum,
  RunAnalysisOptions,
} from "../models/assessment.models";
import { buildResultsCsvExportArtifact } from "../utils/results-csv-export.util";

@Component({
  selector: "app-assessment-page",
  templateUrl: "./assessment-page.component.html",
  standalone: false,
})
export class AssessmentPageComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  state: AssessmentState = {
    currentStep: AssessmentStepEnum.UPLOAD,
    uploadedFile: null,
    sessionId: null,
    uploadResponse: null,
    analysisResponse: null,
    isUploading: false,
    isAnalyzing: false,
    error: null,
    selectedMetrics: [],
    manualFileStages: {},
    excludedFiles: [],
    manualMixedContentOverrides: {},
  };

  steps: AssessmentStep[] = [
    { number: 1, label: "Upload Code", completed: false, icon: "upload" },
    { number: 2, label: "Validate Pipeline", completed: false, icon: "check-circle" },
    { number: 3, label: "Project & Metrics", completed: false, icon: "folder" },
    { number: 4, label: "Analysis", completed: false, icon: "activity" },
    { number: 5, label: "Results", completed: false, icon: "check-circle" },
  ];

  // Expose enum to template
  readonly StepEnum = AssessmentStepEnum;

  constructor(private assessmentService: CodeAssessmentService) {}

  ngOnInit(): void {
    console.log(
      "🎬 AssessmentPageComponent initialized with steps:",
      this.steps,
    );
    console.log("🎬 Initial state:", this.state);

    this.assessmentService.state$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state) => {
        console.log("📊 Assessment State Updated:", {
          currentStep: state.currentStep,
          stepName: this.getStepName(state.currentStep),
          hasFile: !!state.uploadedFile,
          sessionId: state.sessionId,
          isUploading: state.isUploading,
          isAnalyzing: state.isAnalyzing,
          hasError: !!state.error,
        });
        console.log("📊 Stepper will receive:", {
          steps: this.steps,
          currentStep: state.currentStep,
        });
        this.state = state;
        this.updateSteps(state.currentStep);
      });
  }

  private getStepName(step: number): string {
    const names: { [key: number]: string } = {
      1: "UPLOAD",
      2: "STAGE_VALIDATION",
      3: "METRICS",
      4: "ANALYSIS",
      5: "RESULTS",
    };
    return names[step] || "UNKNOWN";
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Handle source upload (file or Git URL)
   */
  onFileSelected(source: File | string): void {
    this.assessmentService
      .uploadFile(source)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          console.log("Source uploaded successfully");
        },
        error: (error) => {
          console.error("Upload failed:", error);
        },
      });
  }

  /**
   * Handle upload reset
   */
  onUploadReset(): void {
    this.assessmentService.resetAssessment();
  }

  /**
   * Handle back navigation to upload step
   */
  onBackToUpload(): void {
    this.assessmentService.setStep(AssessmentStepEnum.UPLOAD);
  }

  /**
   * Handle back navigation to the pipeline stage validation step
   */
  onBackToStageValidation(): void {
    this.assessmentService.setStep(AssessmentStepEnum.STAGE_VALIDATION);
  }

  /**
   * Handle confirmation of the pipeline stage validation step
   */
  onStageValidationConfirmed(event: {
    manualFileStages: { [key: string]: string[] };
    manualMixedContentOverrides: { [key: string]: boolean };
  }): void {
    this.assessmentService.confirmPipelineValidation(
      event.manualFileStages,
      event.manualMixedContentOverrides,
    );
  }

  /**
   * Handle metrics selection and run analysis
   */
  onRunAnalysis(options: RunAnalysisOptions): void {
    console.log("🚀 assessment-page RECEIVED options:", options);
    console.log("🚀 options.metrics:", options.metrics);
    console.log("🚀 Starting analysis with options:", options);
    this.assessmentService
      .runAnalysis(options)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          console.log("✅ Analysis completed successfully");
        },
        error: (error) => {
          console.error("❌ Analysis failed:", error);
        },
      });
  }

  /**
   * Handle step navigation
   */
  onStepChange(step: number): void {
    this.assessmentService.setStep(step as AssessmentStepEnum);
  }

  /**
   * Whether the stepper should let the user click directly into `step`,
   * regardless of whether it's before or after the current step.
   */
  canNavigateToStep(step: number): boolean {
    return this.assessmentService.canNavigateToStep(step as AssessmentStepEnum);
  }

  /**
   * Fill width (%) for the stepper's progress bar. The bar spans the middle
   * 80% of the row (10%-90%) so its ends land under the center of the first
   * and last circles regardless of container width - see the grid-cols-5
   * layout in the template, where each circle sits centered in an equal
   * fifth of the row.
   */
  getProgressWidthPercent(): number {
    const lastStep = this.steps.length;
    if (lastStep <= 1) {
      return 0;
    }
    const fraction = (this.state.currentStep - 1) / (lastStep - 1);
    return Math.max(0, Math.min(1, fraction)) * 80;
  }

  /**
   * Clear current error
   */
  onClearError(): void {
    this.assessmentService.clearError();
  }

  /**
   * Reset entire assessment - confirmed via the modal below, not a native
   * browser confirm() dialog.
   */
  showResetConfirmModal = false;

  onResetAssessment(): void {
    this.showResetConfirmModal = true;
  }

  confirmResetAssessment(): void {
    this.showResetConfirmModal = false;
    this.assessmentService.resetAssessment();
  }

  cancelResetAssessment(): void {
    this.showResetConfirmModal = false;
  }

  /**
   * Export results as CSV files packed into a ZIP archive.
   */
  async onExportResults(): Promise<void> {
    if (!this.state.analysisResponse) {
      console.warn("No results to export");
      return;
    }

    const exportArtifact = await buildResultsCsvExportArtifact(
      this.state.analysisResponse,
    );
    saveAs(exportArtifact.blob, exportArtifact.fileName);

    console.log("📥 Results exported successfully as ZIP/CSV");
  }

  /**
   * Update steps based on current state
   */
  private updateSteps(currentStep: number): void {
    this.steps = this.steps.map((step) => ({
      ...step,
      completed: step.number < currentStep,
    }));
  }

  /**
   * Get readable file size
   */
  getFileSize(): string | null {
    if (!this.state?.uploadedFile) return null;
    return this.assessmentService.getReadableFileSize(
      this.state.uploadedFile.size,
    );
  }

  /**
   * Get upload error message
   */
  getUploadErrorMessage(): string | null {
    if (!this.state?.error) return null;
    const errorCode = this.state.error.code;
    if (errorCode === "UPLOAD_ERROR" || errorCode === "VALIDATION_ERROR") {
      return this.state.error.message;
    }
    return null;
  }

  /**
   * Get step description
   */
  getStepDescription(): string {
    if (!this.state) return "";

    switch (this.state.currentStep) {
      case AssessmentStepEnum.UPLOAD:
        return "Upload your Python project as a ZIP file";
      case AssessmentStepEnum.STAGE_VALIDATION:
        return "Review and confirm the detected pipeline stages";
      case AssessmentStepEnum.STRUCTURE:
        return "Review project structure and select metrics";
      case AssessmentStepEnum.ANALYSIS:
        return "Running quality assessment on your code";
      case AssessmentStepEnum.RESULTS:
        return "View detailed analysis results";
      default:
        return "";
    }
  }
}
