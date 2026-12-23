import { Injectable } from '@angular/core';
import { AutoDetectedPipeline } from '@app/core/models/upload-zip.model';

// Extracted out of AssessmentStructureComponent: reconciles the
// auto-detected pipeline stages with the manual overrides confirmed in
// the Validate Pipeline step into one per-file stage map, and builds the
// pipeline_overrides payload sent to /api/analyze. Pure data
// transformation - no rendering, no component state.
@Injectable({
  providedIn: 'root'
})
export class PipelineStageMergeService {
  mergeStages(
    autoDetectedPipeline: AutoDetectedPipeline | null,
    manualFileStages: { [key: string]: string[] }
  ): { [key: string]: string[] } {
    const merged: { [key: string]: string[] } = {};

    // 1. Populate with auto-detected stages (prefer file-centric map when available)
    if (autoDetectedPipeline?.file_stages) {
      Object.entries(autoDetectedPipeline.file_stages).forEach(
        ([file, stages]) => {
          const normalizedFile = this.normalizePath(file);
          if (!normalizedFile) {
            return;
          }
          merged[normalizedFile] = Array.isArray(stages)
            ? [...new Set(stages)]
            : [];
        },
      );
    } else if (autoDetectedPipeline?.detected_stages) {
      const detectedStages = autoDetectedPipeline.detected_stages as any;
      Object.entries(detectedStages).forEach(([stage, files]) => {
        if (files && Array.isArray(files)) {
          files.forEach((f: any) => {
            const filePath = this.normalizePath(String(f.file || ""));
            if (!filePath) {
              return;
            }
            if (!merged[filePath]) {
              merged[filePath] = [];
            }
            if (!merged[filePath].includes(stage)) {
              merged[filePath].push(stage);
            }
          });
        }
      });
    }

    // 2. Apply manual overrides confirmed in the Validate Pipeline step.
    // This will overwrite auto-detected stages for files that have been manually edited.
    // Keeping an empty array in manualFileStages effectively removes the file from analysis.
    Object.entries(manualFileStages || {}).forEach(([file, stages]) => {
      const normalizedFile = this.normalizePath(file);
      if (!normalizedFile) {
        return;
      }
      merged[normalizedFile] = [...stages];
    });
    return merged;
  }

  hasManualOverrides(
    manualFileStages: { [key: string]: string[] },
    manualMixedContentOverrides: { [key: string]: boolean }
  ): boolean {
    return (
      Object.keys(manualFileStages || {}).length > 0 ||
      Object.keys(manualMixedContentOverrides || {}).length > 0
    );
  }

  buildManualOverrides(manualFileStages: { [key: string]: string[] }): { [key: string]: string[] } {
    const overrides: { [key: string]: string[] } = {};

    Object.entries(manualFileStages || {}).forEach(([file, stages]) => {
      const normalizedFile = this.normalizePath(file);
      if (!normalizedFile) {
        return;
      }
      overrides[normalizedFile] = Array.isArray(stages) ? [...new Set(stages)] : [];
    });

    return overrides;
  }

  buildManualMixedContentOverrides(manualMixedContentOverrides: { [key: string]: boolean }): { [key: string]: boolean } {
    const overrides: { [key: string]: boolean } = {};

    Object.entries(manualMixedContentOverrides || {}).forEach(([file, value]) => {
      const normalizedFile = this.normalizePath(file);
      if (!normalizedFile) {
        return;
      }
      overrides[normalizedFile] = value;
    });

    return overrides;
  }

  private normalizePath(path: string): string {
    return path.replace(/\\/g, "/").replace(/^\/+/, "").trim();
  }
}
