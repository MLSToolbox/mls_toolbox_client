import { Component, Input, Output, EventEmitter, OnInit, OnChanges } from '@angular/core';
import {
  AnalyzeResponse,
  AnalysisResult,
  MetricDocumentation
} from '@app/core/models';
import { TreeStructure, ChildChild, AutoDetectedPipeline } from '@app/core/models/upload-zip.model';
import { formatUnitScore } from '../utils/score-format.util';
import { FileMetricsAggregatorService, FileMetricsData } from '../services/file-metrics-aggregator.service';

@Component({
  selector: 'app-assessment-results-final',
  template: `
    <div class="flex h-full bg-gray-50">
      <app-project-sidebar
        [projectStructure]="projectStructure"
        [selectedPath]="selectedPath"
        [pathsWithMetrics]="pathsWithMetrics"
        (newAnalysis)="onNewAnalysis()"
        (exportResults)="onExportResults()"
        (projectOverviewRequested)="showProjectOverview()"
        (nodeSelected)="onNodeSelected($event)">
      </app-project-sidebar>

      <div class="flex-1 overflow-y-auto min-h-0">
        <div class="max-w-5xl mx-auto p-8 pb-16">

          <div
            *ngIf="syntaxErrorFiles.length > 0"
            class="mb-6 flex items-start gap-3 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
          >
            <svg class="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <div>
              <p class="font-medium">{{ syntaxErrorFiles.length }} module(s) excluded from detailed metrics due to a syntax error</p>
              <p class="text-xs text-red-700 mt-1 font-mono">{{ syntaxErrorFiles.join(', ') }}</p>
            </div>
          </div>

          <div *ngIf="!selectedPath" class="text-center py-16">
            <div class="w-20 h-20 mx-auto rounded-full bg-blue-100 flex items-center justify-center mb-4">
              <svg class="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"></path>
              </svg>
            </div>
            <h2 class="text-2xl font-bold mb-2" style="color: rgb(0, 32, 96);">Analysis Results Ready</h2>
            <p class="text-gray-600 mb-6">Select a module or folder from the tree to view detailed metrics</p>

            <div class="grid grid-cols-2 gap-4 max-w-md mx-auto">
              <div class="bg-white rounded-lg border border-gray-200 p-4">
                <div class="text-2xl font-bold text-gray-900">{{ getTotalFiles() }}</div>
                <div class="text-xs text-gray-600 mt-1">Modules Analyzed</div>
              </div>
              <div class="bg-white rounded-lg border border-gray-200 p-4">
                <div class="text-2xl font-bold text-gray-900">{{ getTotalPackages() }}</div>
                <div class="text-xs text-gray-600 mt-1">Packages Analyzed</div>
              </div>
            </div>

            <h3 class="text-xs font-bold text-gray-500 uppercase tracking-wide mt-8 mb-3">Project Overview</h3>
            <div class="grid grid-cols-3 gap-4 max-w-2xl mx-auto">
              <div *ngFor="let metric of allMetrics" class="bg-white rounded-lg border border-gray-200 p-4">
                <div class="text-xs font-bold text-blue-700 mb-1">{{ formatMetricLabel(metric.analyzer_id) }}</div>
                <div class="text-xs text-gray-500 mb-2 leading-snug">{{ metric.documentation.name }}</div>
                <div class="text-2xl font-bold text-gray-900">
                  {{ getOverviewScoreDisplay(metric).value }}<span class="text-sm font-normal text-gray-500"> / {{ getOverviewScoreDisplay(metric).max }}</span>
                </div>
              </div>
            </div>
          </div>

          <div *ngIf="selectedPath && selectedFileData">
            
            <div class="mb-8">
              <div class="flex items-center gap-3">
                <svg *ngIf="selectedNodeType === 'directory'" class="w-6 h-6 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
                </svg>
                <svg *ngIf="selectedNodeType === 'file'" class="w-6 h-6 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                </svg>
                <h2 class="text-2xl font-bold truncate" style="color: rgb(0, 32, 96);">
                  <span class="text-sm text-gray-600 font-mono font-normal"><ng-container *ngFor="let segment of getPathSegments(selectedPath)"><span class="text-blue-500">/</span>{{ segment }}</ng-container></span>/{{ getFileName(selectedPath) }}
                </h2>
              </div>
            </div>

            <div *ngIf="Object.keys(selectedFileData).length === 0" class="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
              <svg class="w-12 h-12 mx-auto mb-3 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <p class="text-yellow-800 font-medium">No metrics data available for this {{ selectedNodeType === 'file' ? 'module' : 'folder' }}</p>
              <p class="text-yellow-700 text-sm mt-1">This {{ selectedNodeType === 'file' ? 'module' : 'folder' }} was not analyzed or does not contain Python modules</p>
            </div>


            <div class="space-y-6">
              <div *ngFor="let metricId of getMetricIds()" 
                   class="bg-white rounded-xl border shadow-lg overflow-hidden transition-all"
                   [ngClass]="{
                     'border-emerald-300': getCohesionLevel(metricId) === 'very_high' || getCohesionLevel(metricId) === 'excellent',
                     'border-green-200': getCohesionLevel(metricId) === 'high' || getCohesionLevel(metricId) === 'good',
                     'border-yellow-200': getCohesionLevel(metricId) === 'medium' || getCohesionLevel(metricId) === 'moderate',
                     'border-orange-200': getCohesionLevel(metricId) === 'low',
                     'border-red-200': getCohesionLevel(metricId) === 'very_low',
                     'border-gray-200': !getCohesionLevel(metricId)
                   }">
                
                <app-metric-card-header
                  [metricName]="selectedFileData[metricId].metricName"
                  [score]="selectedFileData[metricId].score"
                  [cohesionLevel]="getCohesionLevel(metricId)"
                  [collapsed]="isMetricCollapsed(metricId)"
                  (toggleCollapse)="toggleMetricCollapse(metricId)">
                </app-metric-card-header>

                
                <!-- Collapsible Content -->
                <div *ngIf="!isMetricCollapsed(metricId)" class="transition-all">
                  <!-- Description and Learn More Button -->
                  <div class="px-6 py-4 bg-gray-50 border-b border-gray-200">
                    <p class="text-sm text-gray-600 mb-3">
                      {{ getMetricDescription(metricId) }}
                    </p>
                    <button 
                      (click)="toggleMetricDetails(metricId); $event.stopPropagation()"
                      class="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                      </svg>
                      {{ isMetricDetailsExpanded(metricId) ? 'Hide Details' : 'Learn More' }}
                    </button>
                  </div>

                <!-- Expanded Metric Documentation -->
                <app-metric-documentation-panel
                  *ngIf="isMetricDetailsExpanded(metricId)"
                  [metricId]="metricId"
                  [documentation]="getMetricDocumentation(metricId)">
                </app-metric-documentation-panel>

                <!-- Detailed Messages (Severity/Diagnosis/Recommendation) - disabled for SCPM: no rule-based messages for this metric -->
                <div *ngIf="metricId !== 'scpm' && selectedFileData[metricId].detailedMessages && selectedFileData[metricId].detailedMessages!.length > 0"
                     class="mx-6 mt-6">
                  <app-detailed-messages [messages]="selectedFileData[metricId].detailedMessages!"></app-detailed-messages>
                </div>

                <!-- Key Metrics Grid -->
                <div class="px-6 py-6">
                  <!-- Aggregated view: this directory has no metric of its own
                       (no package-level analyzer result), so this bubbles up
                       a summary of the file-level results found underneath it
                       instead of showing "no metrics data". -->
                  <app-aggregated-metric-summary
                    *ngIf="selectedFileData[metricId].data.aggregated"
                    [data]="selectedFileData[metricId].data"
                    [metricLabel]="formatMetricLabel(metricId)">
                  </app-aggregated-metric-summary>

                  <ng-container *ngIf="!selectedFileData[metricId].data.aggregated">
                  <app-ccpm-detail *ngIf="metricId === 'ccpm'" [data]="selectedFileData[metricId].data"></app-ccpm-detail>


                  <app-scpm-detail
                    *ngIf="metricId === 'scpm'"
                    [data]="selectedFileData[metricId].data"
                    (compareRequested)="openLegacyComparison($event)">
                  </app-scpm-detail>

                  <!-- CCPP (Package-level Conceptual Cohesion) -->
                  <app-ccpp-detail *ngIf="metricId === 'ccpp'" [data]="selectedFileData[metricId].data"></app-ccpp-detail>
                  </ng-container>

                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Legacy SCPM comparison modal -->
    <app-legacy-comparison-modal
      *ngIf="legacyComparisonOpen && legacyComparisonData"
      [data]="legacyComparisonData"
      (closed)="closeLegacyComparison()">
    </app-legacy-comparison-modal>
  `,
  standalone: false
})
export class AssessmentResultsFinalComponent implements OnInit, OnChanges {
  @Input() results: AnalyzeResponse | null = null;
  @Input() projectStructure: TreeStructure | null = null;
  @Input() autoDetectedPipeline: AutoDetectedPipeline | null = null;
  @Output() newAnalysis = new EventEmitter<void>();
  @Output() exportResults = new EventEmitter<void>();

  get syntaxErrorFiles(): string[] {
    return this.autoDetectedPipeline?.syntax_error_files || [];
  }

  selectedPath: string | null = null;
  selectedNodeType: 'file' | 'directory' | null = null;
  selectedFileData: FileMetricsData = {};
  allMetrics: AnalysisResult[] = [];
  fileMetricsMap: Map<string, FileMetricsData> = new Map();
  pathsWithMetrics: Set<string> = new Set();
  expandedMetricDetails: Set<string> = new Set();
  collapsedMetrics: Set<string> = new Set(); // Track collapsed metrics

  // "Compare with previous version" modal for SCPM
  legacyComparisonOpen = false;
  legacyComparisonData: any = null;

  // Make Object available in template
  Object = Object;

  constructor(private metricsAggregator: FileMetricsAggregatorService) { }

  ngOnInit(): void {
    this.processResults();
  }

  openLegacyComparison(data: any): void {
    this.legacyComparisonData = data;
    this.legacyComparisonOpen = true;
  }

  closeLegacyComparison(): void {
    this.legacyComparisonOpen = false;
  }

  ngOnChanges(): void {
    this.processResults();
  }

  processResults(): void {
    if (!this.results?.results) return;

    const built = this.metricsAggregator.buildFileMetricsMap(this.results, this.projectStructure);
    this.allMetrics = built.allMetrics;
    this.fileMetricsMap = built.fileMetricsMap;
    this.pathsWithMetrics = built.pathsWithMetrics;

    // Initialize all metrics as collapsed by default
    this.collapsedMetrics.clear();
    this.allMetrics.forEach(metric => {
      this.collapsedMetrics.add(metric.analyzer_id);
    });
  }

  onNodeSelected(event: { path: string, type: 'file' | 'directory', node: ChildChild }): void {
    this.selectNode(event.path, event.type, event.node);
  }

  selectNode(path: string, type: 'file' | 'directory', node: ChildChild): void {
    this.selectedPath = path;
    this.selectedNodeType = type;

    if (type === 'file') {
      this.selectedFileData = this.metricsAggregator.lookupFileMetrics(this.fileMetricsMap, path) || {};
    } else {
      // For directories, first check if we have direct metrics (from folder analyzers)
      let directMetrics = this.metricsAggregator.lookupFileMetrics(this.fileMetricsMap, path);

      // Special case for root: if path matches project root, check for '.' or '' in metrics
      if (!directMetrics && this.projectStructure && path === this.projectStructure.path) {
        directMetrics = this.fileMetricsMap.get('.') || this.fileMetricsMap.get('');
      }

      // Try stripping project root path if present
      if (!directMetrics && this.projectStructure) {
        const rootPath = this.projectStructure.path;
        if (path.startsWith(rootPath + '/')) {
          const relativePath = path.substring(rootPath.length + 1);
          directMetrics = this.metricsAggregator.lookupFileMetrics(this.fileMetricsMap, relativePath);
        }
      }

      if (directMetrics && Object.keys(directMetrics).length > 0) {
        this.selectedFileData = directMetrics;
      } else {
        // Fallback to aggregation if no direct metrics
        this.selectedFileData = this.metricsAggregator.aggregateDirectoryMetrics(this.fileMetricsMap, this.allMetrics, node);
      }
    }
  }

  getFileName(path: string): string {
    // For the project root ("/"), there's no name after the last "/" -
    // fall back to "" rather than the raw path, which would duplicate the
    // "/" the header template already prepends to this value.
    return path.split('/').pop() || '';
  }

  // Everything up to and including the last "/", so the path and the
  // emphasized file/folder name can sit on a single line instead of two.
  getPathPrefix(path: string): string {
    const lastSlash = path.lastIndexOf('/');
    return lastSlash >= 0 ? path.slice(0, lastSlash + 1) : '';
  }

  // Directory names in the path prefix, rendered with the template drawing
  // each "/" separator on its own so it can be colored distinctly.
  getPathSegments(path: string): string[] {
    return this.getPathPrefix(path).split('/').filter(segment => segment.length > 0);
  }

  getMetricIds(): string[] {
    return Object.keys(this.selectedFileData);
  }

  formatMetricLabel(metricId: string): string {
    return this.metricsAggregator.formatMetricLabel(metricId);
  }

  // Project Overview card: CCPm/CCPp show their average level out of 5 (an
  // average across modules/packages, not a single whole-number CCP level, so
  // it keeps decimals); SCPm shows its native 0-1 ratio (the card's score is
  // on a 0-10 scale) - not the global API Score, which is intentionally not
  // the same number.
  getOverviewScoreDisplay(metric: AnalysisResult): { value: string; max: string } {
    const idealMax = metric.documentation.ideal_range.max || 1;
    if (metric.analyzer_id === 'scpm') {
      const normalized = metric.score / idealMax;
      return { value: formatUnitScore(normalized, 2), max: '1' };
    }
    return { value: metric.score.toFixed(2), max: String(idealMax) };
  }

  getTotalFiles(): number {
    for (const metric of this.allMetrics) {
      if (metric.analyzer_id === 'ccpm' || metric.analyzer_id === 'scpm') {
        const files = (metric as any).details?.files;
        if (files) return Object.keys(files).length;
      }
    }
    return 0;
  }

  getTotalPackages(): number {
    for (const metric of this.allMetrics) {
      if (metric.analyzer_id === 'ccpp') {
        const packages = (metric as any).details?.packages;
        if (packages) return Object.keys(packages).length;
      }
    }
    return 0;
  }

  onNewAnalysis(): void {
    this.newAnalysis.emit();
  }

  showProjectOverview(): void {
    this.selectedPath = null;
    this.selectedNodeType = null;
    this.selectedFileData = {};
  }

  isMetricDetailsExpanded(metricId: string): boolean {
    return this.expandedMetricDetails.has(metricId);
  }

  toggleMetricDetails(metricId: string): void {
    if (this.expandedMetricDetails.has(metricId)) {
      this.expandedMetricDetails.delete(metricId);
    } else {
      this.expandedMetricDetails.add(metricId);
    }
  }

  isMetricCollapsed(metricId: string): boolean {
    return this.collapsedMetrics.has(metricId);
  }

  toggleMetricCollapse(metricId: string): void {
    if (this.collapsedMetrics.has(metricId)) {
      this.collapsedMetrics.delete(metricId);
    } else {
      this.collapsedMetrics.add(metricId);
    }
  }

  getCohesionLevel(metricId: string): string | null {
    const data = this.selectedFileData[metricId]?.data;
    if (!data) return null;

    // Check for cohesion_level property in the data
    if (data.cohesion_level) {
      return data.cohesion_level;
    }

    // Check for cohesion_level in metrics (for CCPP)
    if (data.metrics?.cohesion_level) {
      return data.metrics.cohesion_level;
    }

    // Check for purity_level in metrics (for PFP)
    if (data.metrics?.purity_level) {
      const level = data.metrics.purity_level.toLowerCase();
      if (level === 'high') return 'high';
      if (level === 'moderate') return 'moderate';
      if (level === 'low') return 'low';
      if (level === 'very low') return 'very_low';
      return level;
    }

    return null;
  }
  onExportResults(): void {
    this.exportResults.emit();
  }
  getMetricDescription(metricId: string): string {
    const metric = this.allMetrics.find(m => m.analyzer_id === metricId);
    return metric?.documentation?.summary || '';
  }
  getMetricDocumentation(metricId: string): MetricDocumentation | null {
    const metric = this.allMetrics.find(m => m.analyzer_id === metricId);
    return metric?.documentation || null;
  }
}
