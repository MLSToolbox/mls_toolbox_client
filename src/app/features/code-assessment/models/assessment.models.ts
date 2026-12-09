import { UploadZipResponse, AnalyzeResponse } from '@app/core/models';

export interface AssessmentStep {
  number: number;
  label: string;
  completed: boolean;
  icon?: string;
}

export interface UploadedFile {
  name: string;
  size: number;
  type: string;
  file: File;
}

export interface AssessmentState {
  currentStep: number;
  uploadedFile: UploadedFile | null;
  uploadSource?: 'zip' | 'git'; // Track which upload method was used
  gitUrl?: string; // Store Git URL if using Git upload
  sessionId: string | null;
  uploadResponse: UploadZipResponse | null;
  analysisResponse: AnalyzeResponse | null;
  isUploading: boolean;
  isAnalyzing: boolean;
  error: AssessmentError | null;
  selectedMetrics: string[];
  manualFileStages: Record<string, string[]>;
  excludedFiles: string[];
  manualMixedContentOverrides: Record<string, boolean>;
}

export interface AssessmentError {
  message: string;
  code?: string;
  details?: any;
}

export enum AssessmentStepEnum {
  UPLOAD = 1,
  STAGE_VALIDATION = 2,
  STRUCTURE = 3,
  ANALYSIS = 4,
  RESULTS = 5
}

export interface PipelineOverrides {
  file_stages: Record<string, string[]>;
  excluded_files: string[];
  mixed_content_overrides?: Record<string, boolean>;
}

export interface SCPMOverrides {
  // Whether a function whose body is just "define a nested class and
  // return it" (e.g. a model builder) should be excluded from SCPM's
  // method count instead of counted alongside that class's own methods.
  exclude_class_factory_functions: boolean;
}

export interface RunAnalysisOptions {
  metrics: string[];
  pipeline_overrides?: PipelineOverrides;
  scpm_overrides?: SCPMOverrides;
}
