import { Injectable } from '@angular/core';
import { ChildChild, AutoDetectedPipeline } from '@app/core/models/upload-zip.model';

export interface TreeStageContext {
  detectedPipeline: AutoDetectedPipeline | null;
  manualStages: Record<string, string[]>;
  manualMixedContent: Record<string, boolean>;
}

// Extracted out of TreeNodeComponent: resolves which pipeline stages and
// mixed-content flag apply to a tree node, reconciling the backend's
// auto-detected pipeline with the manual overrides the user has set in
// this session. Pure data lookup - no rendering, no component state.
@Injectable({
  providedIn: 'root'
})
export class TreeStageResolverService {
  normalizePath(path: string): string {
    return path.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  }

  // Match on path-segment boundaries only - a plain endsWith() would wrongly
  // match e.g. "very_high.py" against "high.py", since the former's string
  // suffix (not path suffix) happens to contain the latter.
  pathsMatch(pathA: string, pathB: string): boolean {
    if (!pathA || !pathB) {
      return false;
    }
    return pathA === pathB || pathA.endsWith('/' + pathB) || pathB.endsWith('/' + pathA);
  }

  getManualStages(nodePath: string, context: TreeStageContext): string[] {
    for (const [path, stages] of Object.entries(context.manualStages)) {
      if (this.pathsMatch(nodePath, this.normalizePath(path))) {
        return stages;
      }
    }
    return [];
  }

  getAutoDetectedStages(nodePath: string, context: TreeStageContext): string[] {
    const detectedPipeline = context.detectedPipeline;
    if (!detectedPipeline) {
      return [];
    }

    if (detectedPipeline.file_stages) {
      const exact = detectedPipeline.file_stages[nodePath];
      if (exact) {
        return [...exact];
      }

      for (const [filePath, stages] of Object.entries(detectedPipeline.file_stages)) {
        if (this.pathsMatch(nodePath, this.normalizePath(filePath))) {
          return [...stages];
        }
      }
    }

    if (!detectedPipeline.detected_stages) {
      return [];
    }

    const stages: string[] = [];
    const detectedStages = detectedPipeline.detected_stages as any;
    Object.entries(detectedStages).forEach(([stage, files]) => {
      if (files && Array.isArray(files)) {
        if (
          files.some((f: any) =>
            this.pathsMatch(nodePath, this.normalizePath(String(f.file || ''))),
          )
        ) {
          stages.push(stage);
        }
      }
    });
    return stages;
  }

  getEffectiveStages(nodePath: string, context: TreeStageContext): string[] {
    const manual = this.getManualStages(nodePath, context);
    if (manual.length > 0) return manual;

    const hasManual = Object.keys(context.manualStages).some((path) =>
      this.pathsMatch(nodePath, this.normalizePath(path)),
    );
    if (hasManual) {
      return this.getManualStages(nodePath, context);
    }

    return this.getAutoDetectedStages(nodePath, context);
  }

  getStagesForNode(node: ChildChild, context: TreeStageContext): string[] {
    const nodePath = this.normalizePath(node.path || node.name || '');
    const manual = this.getManualStages(nodePath, context);
    if (manual.length > 0) return manual;
    return this.getAutoDetectedStages(nodePath, context);
  }

  checkChildrenForStages(node: ChildChild, context: TreeStageContext): boolean {
    if (node.type === 'file') {
      return this.getStagesForNode(node, context).length > 0;
    }

    if (node.children) {
      return node.children.some((child) => this.checkChildrenForStages(child, context));
    }

    return false;
  }

  /**
   * Builds a human-readable explanation of why `stage` was detected for this
   * file, from the backend's per-stage evidence list (filename/keyword/import
   * matches). Falls back to a generic label when no evidence is found (e.g.
   * the stage was assigned manually).
   */
  getStageEvidenceTitle(stage: string, nodePath: string, context: TreeStageContext): string {
    const entries = (context.detectedPipeline?.detected_stages as any)?.[stage];

    if (Array.isArray(entries)) {
      const match = entries.find((entry: any) =>
        this.pathsMatch(nodePath, this.normalizePath(String(entry.file || ''))),
      );
      if (match?.evidences?.length) {
        const reasons = match.evidences.map((e: any) => this.describeEvidence(e));
        return `${this.formatStageName(stage)} detected because: ${reasons.join('; ')}`;
      }
    }

    return `${this.formatStageName(stage)} (manually assigned)`;
  }

  private describeEvidence(evidence: { method: string; value: string }): string {
    switch (evidence.method) {
      case 'filename':
        return `module name contains "${evidence.value}"`;
      case 'keyword':
        return `code contains "${evidence.value}"`;
      case 'import':
        return `imports "${evidence.value}"`;
      default:
        return `${evidence.method}: "${evidence.value}"`;
    }
  }

  getNonMlIndicators(nodePath: string, context: TreeStageContext): string[] {
    const map = context.detectedPipeline?.non_ml_keywords_found;
    if (!map) {
      return [];
    }

    const exact = map[nodePath];
    if (exact) {
      return exact;
    }

    for (const [filePath, found] of Object.entries(map)) {
      if (this.pathsMatch(nodePath, this.normalizePath(filePath))) {
        return found;
      }
    }

    return [];
  }

  /**
   * True only when the file has BOTH pipeline stage evidence (it's genuinely
   * part of the ML pipeline) AND non-ML keywords/imports (web API, UI, logs,
   * or other utility code foreign to the pipeline). A file with non-ML
   * indicators but no ML evidence at all isn't "mixed" - it's simply not an
   * ML file, which this intentionally does not flag.
   */
  hasMixedContent(nodePath: string, context: TreeStageContext): boolean {
    return this.getEffectiveStages(nodePath, context).length > 0
      && this.getNonMlIndicators(nodePath, context).length > 0;
  }

  /**
   * The manual override for this file, if the user has set one in this
   * session - null means "defer to the algorithm's detection".
   */
  getManualMixedContent(nodePath: string, context: TreeStageContext): boolean | null {
    for (const [path, value] of Object.entries(context.manualMixedContent)) {
      if (this.pathsMatch(nodePath, this.normalizePath(path))) {
        return value;
      }
    }
    return null;
  }

  /**
   * Mixed-content detection can produce false positives/negatives, so the
   * manual override (when set) always wins over the algorithm's own
   * `hasMixedContent` detection.
   */
  getEffectiveMixedContent(nodePath: string, context: TreeStageContext): boolean {
    const manual = this.getManualMixedContent(nodePath, context);
    return manual !== null ? manual : this.hasMixedContent(nodePath, context);
  }

  getMixedContentTitle(nodePath: string, context: TreeStageContext): string {
    const manual = this.getManualMixedContent(nodePath, context);
    if (manual !== null) {
      return this.getEffectiveMixedContent(nodePath, context)
        ? 'Manually marked as mixed content (overrides automatic detection).'
        : 'Manually marked as NOT mixed content (overrides automatic detection).';
    }
    if (!this.hasMixedContent(nodePath, context)) {
      return 'No mixed content detected. Click Edit to override if this looks wrong.';
    }
    const reasons = this.getNonMlIndicators(nodePath, context).map((entry) => this.describeNonMlIndicator(entry));
    return `Mixes ML code with non-pipeline code (web API, UI, logs, utilities): ${reasons.join('; ')}`;
  }

  private describeNonMlIndicator(entry: string): string {
    const [type, value] = entry.split(':');
    if (type === 'import') {
      return `imports "${value}"`;
    }
    if (type === 'keyword') {
      return `code contains "${value}"`;
    }
    return entry;
  }

  formatStageName(stage: string): string {
    return stage
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  getStageColor(stage: string): string {
    const colors: { [key: string]: string } = {
      data_collection: 'bg-blue-100 text-blue-800',
      data_cleaning: 'bg-green-100 text-green-800',
      feature_engineering: 'bg-purple-100 text-purple-800',
      model_training: 'bg-orange-100 text-orange-800',
      model_evaluation: 'bg-pink-100 text-pink-800',
    };
    return colors[stage] || 'bg-gray-100 text-gray-800';
  }
}
