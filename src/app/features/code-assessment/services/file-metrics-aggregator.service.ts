import { Injectable } from '@angular/core';
import {
  AnalyzeResponse,
  AnalysisResult,
  CCPMResult,
  SCPMResult,
  CCPPResult
} from '@app/core/models';
import { TreeStructure, ChildChild } from '@app/core/models/upload-zip.model';

export interface DetailedMessage {
  diagnosis: string;
  recommendation?: string;
  severity: string;
  rule_id?: number;
}

export interface FileMetricsData {
  [metricId: string]: {
    metricName: string;
    category: string;
    data: any;
    score?: number;
    severity?: 'error' | 'warning' | 'info' | 'success';
    messages?: string[];
    detailedMessages?: DetailedMessage[];
  };
}

export interface BuiltFileMetrics {
  allMetrics: AnalysisResult[];
  fileMetricsMap: Map<string, FileMetricsData>;
  pathsWithMetrics: Set<string>;
}

// Extracted out of AssessmentResultsFinalComponent: turns an analysis
// response into the per-path metric lookups the results view needs
// (fileMetricsMap/pathsWithMetrics), plus the lookup/aggregation helpers
// that read them. Stateless - callers own the map/allMetrics and pass them
// into every call.
@Injectable({
  providedIn: 'root'
})
export class FileMetricsAggregatorService {
  // Cohesion levels that mean "no score computable" per metric (CCPm/SCPm
  // use non_ml_file/not_applicable; CCPp uses non_ml_package) - counted as
  // a dedicated "Not Applicable" card instead of mixed into the Very
  // High..Very Low breakdown.
  static readonly NOT_APPLICABLE_LEVELS = new Set(['not_applicable', 'non_ml_file', 'non_ml_package']);

  buildFileMetricsMap(results: AnalyzeResponse, projectStructure: TreeStructure | null): BuiltFileMetrics {
    const allMetrics = Object.values(results.results);
    const fileMetricsMap = new Map<string, FileMetricsData>();

    allMetrics.forEach(metric => {
      const metricId = metric.analyzer_id;
      const metricName = metric.documentation.name;
      const category = metric.documentation.category;

      if (metricId === 'ccpm') {
        this.processCCPMMetric(metric as CCPMResult, metricName, category, fileMetricsMap);
      } else if (metricId === 'scpm') {
        this.processSCPMMetric(metric as SCPMResult, metricName, category, fileMetricsMap);
      } else if (metricId === 'ccpp') {
        this.processCCPPMetric(metric as CCPPResult, metricName, category, fileMetricsMap, projectStructure);
      }
    });

    const pathsWithMetrics = new Set<string>();
    fileMetricsMap.forEach((_, path) => pathsWithMetrics.add(path));

    return { allMetrics, fileMetricsMap, pathsWithMetrics };
  }

  // fileMetricsMap keys aren't consistently slash-prefixed (depends on
  // whether the path came from the tree or from the analyzer response), so
  // every lookup/registration tries both variants.
  private slashVariant(path: string): string {
    return path.startsWith('/') ? path.substring(1) : '/' + path;
  }

  lookupFileMetrics(fileMetricsMap: Map<string, FileMetricsData>, path: string): FileMetricsData | undefined {
    return fileMetricsMap.get(path) || fileMetricsMap.get(this.slashVariant(path));
  }

  /**
   * A directory with no package-level analyzer result of its own (no
   * direct entry under details.packages) used to show "no metrics data"
   * even when files underneath it had rich module-level results. This
   * bubbles up a summary of the file-level (ccpm/scpm) results found
   * anywhere beneath this node instead.
   */
  aggregateDirectoryMetrics(
    fileMetricsMap: Map<string, FileMetricsData>,
    allMetrics: AnalysisResult[],
    node: ChildChild
  ): FileMetricsData {
    const aggregated: FileMetricsData = {};
    const filePaths = this.collectFilePaths(node);
    const packagePaths = this.collectPackagePaths(node);
    if (filePaths.length === 0 && packagePaths.length === 0) {
      return aggregated;
    }

    for (const metricId of ['ccpm', 'scpm', 'ccpp']) {
      const unitLabel = metricId === 'ccpp' ? 'package' : 'module';
      const paths = metricId === 'ccpp' ? packagePaths : filePaths;
      const entries: Array<{ path: string; data: any }> = [];
      for (const path of paths) {
        const fileMetrics = this.lookupFileMetrics(fileMetricsMap, path);
        const entry = fileMetrics?.[metricId];
        if (entry) {
          entries.push({ path, data: entry.data });
        }
      }
      if (entries.length === 0) continue;

      const metricMeta = allMetrics.find(m => m.analyzer_id === metricId);
      const cohesionCounts: Record<string, number> = {};
      let notApplicableCount = 0;
      entries.forEach(({ data }) => {
        const level = data?.cohesion_level || 'unknown';
        cohesionCounts[level] = (cohesionCounts[level] || 0) + 1;
        if (FileMetricsAggregatorService.NOT_APPLICABLE_LEVELS.has(level)) notApplicableCount++;
      });
      const hasVeryLow = (cohesionCounts['very_low'] || 0) > 0;
      const hasLow = (cohesionCounts['low'] || 0) > 0;
      const severity: 'error' | 'warning' | 'info' | 'success' =
        hasVeryLow ? 'error' : hasLow ? 'warning' : 'success';

      aggregated[metricId] = {
        metricName: metricMeta?.documentation.name || this.formatMetricLabel(metricId),
        category: metricMeta?.documentation.category || 'cohesion',
        data: {
          aggregated: true,
          unit_label: unitLabel,
          file_count: entries.length,
          analyzed_count: entries.length - notApplicableCount,
          not_applicable_count: notApplicableCount,
          cohesion_counts: cohesionCounts,
          files: entries.map(({ path, data }) => ({
            path,
            cohesion_level: data?.cohesion_level,
            ccp_level: data?.ccp_level,
          })),
        },
        severity,
        messages: [`${entries.length} ${unitLabel}(s) under this folder have ${this.formatMetricLabel(metricId)} data.`],
        detailedMessages: [],
      };
    }

    return aggregated;
  }

  private collectFilePaths(node: ChildChild): string[] {
    const paths: string[] = [];
    const walk = (n: ChildChild | undefined): void => {
      if (!n) return;
      if (n.type === 'file' && n.path) {
        paths.push(n.path);
      }
      if (n.children) {
        n.children.forEach((child: ChildChild) => walk(child));
      }
    };
    walk(node);
    return paths;
  }

  private collectPackagePaths(node: ChildChild): string[] {
    const paths: string[] = [];
    const walk = (n: ChildChild | undefined): void => {
      if (!n) return;
      if (n.type === 'directory' && n.path) {
        paths.push(n.path);
      }
      if (n.children) {
        n.children.forEach((child: ChildChild) => walk(child));
      }
    };
    walk(node);
    return paths;
  }

  // Metric acronyms follow the paper's own notation: CCPm/CCPp (module vs.
  // package-level Conceptual Cohesion) and SCPm (Structural Cohesion,
  // module-level only) - not a plain uppercase of the metric id.
  formatMetricLabel(metricId: string): string {
    if (metricId === 'ccpm') return 'CCPm';
    if (metricId === 'scpm') return 'SCPm';
    if (metricId === 'ccpp') return 'CCPp';
    return metricId.toUpperCase();
  }

  private registerMetric(
    path: string,
    metricId: string,
    metricData: any,
    fileMetricsMap: Map<string, FileMetricsData>,
    projectStructure: TreeStructure | null
  ): void {
    const paths = new Set<string>();
    paths.add(path);
    paths.add(this.slashVariant(path));

    // Handle root path variations
    if (path === '.' || path === '' || path === '/') {
      paths.add('.');
      paths.add('');
      paths.add('/');
      if (projectStructure?.path) {
        paths.add(projectStructure.path);
      }
    } else if (projectStructure?.path) {
      // If we have project root, try to construct absolute path
      const root = projectStructure.path.endsWith('/')
        ? projectStructure.path.slice(0, -1)
        : projectStructure.path;

      // If path is relative (doesn't start with root), add absolute version
      if (!path.startsWith(root)) {
        const cleanPath = path.startsWith('/') ? path.slice(1) : path;
        paths.add(`${root}/${cleanPath}`);
      }
    }

    paths.forEach(p => {
      if (!fileMetricsMap.has(p)) {
        fileMetricsMap.set(p, {});
      }
      const metrics = fileMetricsMap.get(p)!;
      metrics[metricId] = metricData;
    });
  }

  // Shared by the 3 process*Metric methods below: turns a raw rule-evaluator
  // message list (diagnosis/recommendation/severity per rule) into the
  // simple message strings, detailed messages, and overall severity (highest
  // wins) that each metric card needs. CCPm's own rule severities never
  // include "critical" (only SCPm/CCPp's do), hence includeCritical.
  private extractMessages(
    rawMessages: any[],
    options: { includeCritical?: boolean } = {}
  ): { messages: string[]; detailedMessages: DetailedMessage[]; severity: 'error' | 'warning' | 'info' | 'success' } {
    const messages: string[] = [];
    const detailedMessages: DetailedMessage[] = [];
    let severity: 'error' | 'warning' | 'info' | 'success' = 'info';

    rawMessages.forEach((msg: any) => {
      detailedMessages.push({
        diagnosis: msg.diagnosis || '',
        recommendation: msg.recommendation || '',
        severity: msg.severity || 'info',
        rule_id: msg.rule_id
      });

      const diagnosisText = msg.diagnosis || '';
      const recommendationText = msg.recommendation || '';
      messages.push(`${diagnosisText} ${recommendationText}`.trim());

      // Determine overall severity (highest wins)
      const isError = msg.severity === 'high' || msg.severity === 'error' ||
        (options.includeCritical && msg.severity === 'critical');
      if (isError) {
        severity = 'error';
      } else if (msg.severity === 'medium' && severity !== 'error') {
        severity = 'warning';
      } else if (msg.severity === 'low' && severity === 'info') {
        severity = 'info';
      }
    });

    return { messages, detailedMessages, severity };
  }

  private processCCPMMetric(metric: CCPMResult, metricName: string, category: string, fileMetricsMap: Map<string, FileMetricsData>): void {
    Object.entries(metric.details?.files || {}).forEach(([filePath, fileData]) => {
      // Normalize path - add leading slash if not present
      const normalizedPath = filePath.startsWith('/') ? filePath : '/' + filePath;

      if (!fileMetricsMap.has(normalizedPath)) {
        fileMetricsMap.set(normalizedPath, {});
      }

      const fileMetrics = fileMetricsMap.get(normalizedPath)!;

      // Get messages from metric.messages.by_file (standardized format)
      // Try with and without leading slash
      const fileMessages = (metric.messages as any)?.by_file?.[filePath] ||
        (metric.messages as any)?.by_file?.[normalizedPath] || [];

      const { messages, detailedMessages, severity: extractedSeverity } = this.extractMessages(fileMessages);
      let severity = extractedSeverity;

      // Fallback to cohesion_level if no messages
      if (messages.length === 0) {
        if (fileData.cohesion_level === 'very_high') {
          severity = 'success';
          messages.push('Very high cohesion - Perfect SRP (Single Responsibility Principle)');
        } else if (fileData.cohesion_level === 'high') {
          severity = 'success';
          messages.push('High cohesion - Well-organized code');
        } else if (fileData.cohesion_level === 'medium') {
          severity = 'warning';
          messages.push('Medium cohesion - Consider splitting into separate stages');
        } else if (fileData.cohesion_level === 'low') {
          severity = 'error';
          messages.push('Low cohesion - Multiple phases, needs refactoring');
        } else if (fileData.cohesion_level === 'very_low') {
          severity = 'error';
          messages.push('Very low cohesion - Multiple phases with non-ML code, critical refactoring needed');
        } else if (fileData.cohesion_level === 'non_ml_file') {
          severity = 'info';
          messages.push('Non-ML module detected');
        }
      }

      fileMetrics['ccpm'] = {
        metricName,
        category,
        data: fileData,
        severity,
        messages,
        detailedMessages
      };
    });
  }

  private processSCPMMetric(metric: SCPMResult, metricName: string, category: string, fileMetricsMap: Map<string, FileMetricsData>): void {
    Object.entries(metric.details?.files || {}).forEach(([filePath, fileData]) => {
      const normalizedPath = filePath.startsWith('/') ? filePath : '/' + filePath;
      if (!fileMetricsMap.has(normalizedPath)) {
        fileMetricsMap.set(normalizedPath, {});
      }

      const fileMetrics = fileMetricsMap.get(normalizedPath)!;

      // Get messages from metric.messages.by_file (standardized format)
      const fileMessages = (metric.messages as any)?.by_file?.[filePath] ||
        (metric.messages as any)?.by_file?.[normalizedPath] || [];

      const { messages, detailedMessages, severity: extractedSeverity } = this.extractMessages(fileMessages, { includeCritical: true });
      let severity = extractedSeverity;

      // Fallback to cohesion_level if no messages
      if (messages.length === 0) {
        if (fileData.cohesion_level === 'very_high') {
          severity = 'success';
          messages.push('Very high structural cohesion - Excellent variable sharing');
        } else if (fileData.cohesion_level === 'high') {
          severity = 'success';
          messages.push('High structural cohesion - Strong data connections');
        } else if (fileData.cohesion_level === 'medium') {
          severity = 'info';
          messages.push('Medium structural cohesion - Acceptable variable sharing');
        } else if (fileData.cohesion_level === 'low') {
          severity = 'warning';
          messages.push('Low structural cohesion - Few shared variables/files');
        } else if (fileData.cohesion_level === 'very_low') {
          severity = 'error';
          messages.push('Very low structural cohesion - Critical refactoring needed');
        } else if (fileData.cohesion_level === 'not_applicable') {
          severity = 'info';
          messages.push('SCPm not applicable (single method module)');
        }
      }

      fileMetrics['scpm'] = {
        metricName,
        category,
        data: fileData,
        // No numeric score badge for SCPM - shows the cohesion-level label badge instead (same as CCPM)
        severity,
        messages,
        detailedMessages
      };
    });
  }

  private processCCPPMetric(
    metric: CCPPResult,
    metricName: string,
    category: string,
    fileMetricsMap: Map<string, FileMetricsData>,
    projectStructure: TreeStructure | null
  ): void {
    Object.entries(metric.details?.packages || {}).forEach(([packagePath, packageData]) => {
      // Get messages from metric.messages.by_package
      const packageMessages = (metric.messages as any)?.by_package?.[packagePath] || [];

      // Same severity taxonomy as CCPM's rules (critical/high/medium/low/info)
      const { messages, detailedMessages, severity: extractedSeverity } = this.extractMessages(packageMessages, { includeCritical: true });
      let severity = extractedSeverity;

      // Fallback to cohesion level if no messages
      if (messages.length === 0 && packageData.metrics?.cohesion_level) {
        const cohesionLevel = packageData.metrics.cohesion_level;
        if (cohesionLevel === 'very_high' || cohesionLevel === 'high') {
          severity = 'success';
          messages.push('High conceptual cohesion - Well-focused ML package');
        } else if (cohesionLevel === 'medium') {
          severity = 'info';
          messages.push('Moderate conceptual cohesion - Acceptable ML stage focus');
        } else if (cohesionLevel === 'low') {
          severity = 'warning';
          messages.push('Low conceptual cohesion - Multiple ML stages mixed');
        } else if (cohesionLevel === 'very_low') {
          severity = 'error';
          messages.push('Very low conceptual cohesion - Package needs reorganization');
        } else if (cohesionLevel === 'non_ml_package') {
          severity = 'info';
          messages.push('No pipeline stage detected in this package');
        }
      }

      // Use registerMetric to handle all path variations
      // No numeric `score` here, same as CCPM: CCP_i is on a 1-5 scale, not
      // 0-10, so this card shows the qualitative Cohesion Badge instead of
      // the numeric Score Badge (see getCohesionLevel()). The exact CCP_i
      // level (1-5) is still shown inside the card's Key Metrics Grid.
      this.registerMetric(packagePath, 'ccpp', {
        metricName,
        category,
        data: packageData,
        severity,
        messages,
        detailedMessages
      }, fileMetricsMap, projectStructure);
    });
  }
}
