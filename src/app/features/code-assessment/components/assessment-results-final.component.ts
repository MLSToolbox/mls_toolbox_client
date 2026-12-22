import { Component, Input, Output, EventEmitter, OnInit, OnChanges } from '@angular/core';
import {
  AnalyzeResponse,
  AnalysisResult,
  MetricDocSection,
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
                <div *ngIf="isMetricDetailsExpanded(metricId)" class="mx-6 mt-6 bg-gradient-to-br from-gray-50 to-blue-50 rounded-lg border-2 border-blue-200 overflow-hidden">
                  <div class="px-5 py-3 bg-blue-600 text-white">
                    <h4 class="font-bold text-sm">Metric Documentation</h4>
                  </div>
                  <div *ngIf="getMetricDocumentation(metricId) as doc" class="p-5 space-y-5">
                    <!-- Summary -->
                    <div *ngIf="doc.summary" class="bg-white rounded-lg p-4 border border-gray-200">
                      <div class="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">Summary</div>
                      <p class="text-sm text-gray-800 leading-relaxed">{{ doc.summary }}</p>
                    </div>

                    <!-- Structured Sections -->
                    <div *ngFor="let section of doc.sections" class="bg-white rounded-lg border border-gray-200 overflow-hidden">
                      <div class="px-4 py-2 border-b border-gray-200 bg-gray-50">
                        <h5 class="text-xs font-semibold text-blue-700 uppercase tracking-wide">{{ section.title }}</h5>
                      </div>

                      <div class="p-4" [ngSwitch]="section.type">
                        <div *ngSwitchCase="'formula'" class="bg-gray-50 rounded-lg border border-gray-200 p-3">
                          <pre class="font-mono text-xs text-gray-800 whitespace-pre-wrap leading-relaxed">{{ getFormulaExpression(section) }}</pre>
                        </div>

                        <div *ngSwitchCase="'list'" class="space-y-2">
                          <div *ngFor="let item of getSectionItems(section)" class="flex gap-2 text-sm text-gray-800">
                            <span class="text-blue-600 mt-0.5">•</span>
                            <span>{{ item }}</span>
                          </div>
                        </div>

                        <div *ngSwitchCase="'steps'" class="space-y-2">
                          <div *ngFor="let step of getSectionItems(section); let idx = index" class="flex gap-3 text-sm text-gray-800">
                            <span class="w-5 h-5 flex items-center justify-center rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex-shrink-0 mt-0.5">{{ idx + 1 }}</span>
                            <span>{{ step }}</span>
                          </div>
                        </div>

                        <div *ngSwitchCase="'table'" class="overflow-x-auto">
                          <table *ngIf="getSectionTable(section) as table" class="min-w-full text-xs border border-gray-200 rounded-lg overflow-hidden">
                            <thead class="bg-blue-50">
                              <tr>
                                <th *ngFor="let col of table.columns" class="px-3 py-2 text-left font-semibold text-blue-700 border-b border-gray-200">{{ col }}</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr *ngFor="let row of table.rows" class="border-b border-gray-100 last:border-b-0">
                                <td *ngFor="let cell of row" class="px-3 py-2 text-gray-700 align-top">{{ cell }}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        <div *ngSwitchCase="'note'" class="rounded-lg border p-3 text-sm"
                             [ngClass]="getNoteToneClass(section)">
                          {{ getNoteText(section) }}
                        </div>

                        <div *ngSwitchDefault class="space-y-2">
                          <p *ngFor="let paragraph of getSectionParagraphs(section)" class="text-sm text-gray-800 leading-relaxed">{{ paragraph }}</p>
                        </div>
                      </div>
                    </div>

                    <!-- Ideal Range -->
                    <div *ngIf="getIdealRangeEntries(doc, metricId).length > 0">
                      <div class="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">Ideal Range</div>
                      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div *ngFor="let entry of getIdealRangeEntries(doc, metricId)"
                             class="rounded-lg p-3 border"
                             [ngClass]="entry.toneClass">
                          <div class="text-xs font-medium mb-1"
                               [ngClass]="entry.labelToneClass">{{ entry.label }}</div>
                          <div class="text-sm font-bold"
                               [ngClass]="entry.valueToneClass">{{ entry.value }}</div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                <!-- Detailed Messages (Severity/Diagnosis/Recommendation) - disabled for SCPM: no rule-based messages for this metric -->
                <div *ngIf="metricId !== 'scpm' && selectedFileData[metricId].detailedMessages && selectedFileData[metricId].detailedMessages!.length > 0"
                     class="mx-6 mt-6 space-y-4">
                  <div *ngFor="let detailedMsg of selectedFileData[metricId].detailedMessages" 
                       class="rounded-lg overflow-hidden border-2"
                       [ngClass]="{
                         'border-red-300': detailedMsg.severity === 'high' || detailedMsg.severity === 'error',
                         'border-yellow-300': detailedMsg.severity === 'medium' || detailedMsg.severity === 'warning',
                         'border-blue-300': detailedMsg.severity === 'low' || detailedMsg.severity === 'info',
                         'border-green-300': detailedMsg.severity === 'success'
                       }">
                    
                    <!-- Severity Badge -->
                    <div class="px-4 py-2 flex items-center justify-between"
                         [ngClass]="{
                           'bg-red-100': detailedMsg.severity === 'high' || detailedMsg.severity === 'error',
                           'bg-yellow-100': detailedMsg.severity === 'medium' || detailedMsg.severity === 'warning',
                           'bg-blue-100': detailedMsg.severity === 'low' || detailedMsg.severity === 'info',
                           'bg-green-100': detailedMsg.severity === 'success'
                         }">
                      <span class="text-xs font-bold uppercase tracking-wide"
                            [ngClass]="{
                              'text-red-700': detailedMsg.severity === 'high' || detailedMsg.severity === 'error',
                              'text-yellow-700': detailedMsg.severity === 'medium' || detailedMsg.severity === 'warning',
                              'text-blue-700': detailedMsg.severity === 'low' || detailedMsg.severity === 'info',
                              'text-green-700': detailedMsg.severity === 'success'
                            }">
                        {{ detailedMsg.severity }} Severity
                      </span>
                      <span *ngIf="detailedMsg.rule_id" class="text-xs font-mono text-gray-600">
                        Rule #{{ detailedMsg.rule_id }}
                      </span>
                    </div>

                    <!-- Diagnosis -->
                    <div class="px-4 py-3 bg-white border-t border-gray-200">
                      <div class="flex items-start gap-3">
                        <svg class="w-5 h-5 flex-shrink-0 mt-0.5"
                             [ngClass]="{
                               'text-red-600': detailedMsg.severity === 'high' || detailedMsg.severity === 'error',
                               'text-yellow-600': detailedMsg.severity === 'medium' || detailedMsg.severity === 'warning',
                               'text-blue-600': detailedMsg.severity === 'low' || detailedMsg.severity === 'info',
                               'text-green-600': detailedMsg.severity === 'success'
                             }"
                             fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                        </svg>
                        <div class="flex-1">
                          <div class="text-xs font-bold text-gray-500 mb-1 uppercase tracking-wide">Diagnosis</div>
                          <p class="text-sm text-gray-800">{{ detailedMsg.diagnosis }}</p>
                        </div>
                      </div>
                    </div>

                    <!-- Recommendation -->
                    <div *ngIf="detailedMsg.recommendation" class="px-4 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 border-t border-gray-200">
                      <div class="flex items-start gap-3">
                        <svg class="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                        </svg>
                        <div class="flex-1">
                          <div class="text-xs font-bold text-blue-700 mb-1 uppercase tracking-wide">Recommendation</div>
                          <p class="text-sm text-blue-900 font-medium">{{ detailedMsg.recommendation }}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Key Metrics Grid -->
                <div class="px-6 py-6">
                  <!-- Aggregated view: this directory has no metric of its own
                       (no package-level analyzer result), so this bubbles up
                       a summary of the file-level results found underneath it
                       instead of showing "no metrics data". -->
                  <div *ngIf="selectedFileData[metricId].data.aggregated" class="space-y-4">
                    <div class="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
                      <div class="text-xs font-semibold text-blue-700 mb-1 uppercase tracking-wide">
                        No package-level {{ formatMetricLabel(metricId) }} result for this folder
                      </div>
                      <p class="text-sm text-blue-900">
                        Showing an aggregate of the {{ selectedFileData[metricId].data.file_count }} {{ selectedFileData[metricId].data.unit_label }}(s) found underneath it.
                      </p>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div class="rounded-lg p-3 border bg-indigo-50 border-indigo-200 text-center">
                        <div class="text-xs font-semibold text-indigo-600 capitalize">Analyzed</div>
                        <div class="text-xl font-bold text-indigo-800">{{ selectedFileData[metricId].data.analyzed_count }}</div>
                      </div>
                      <div class="rounded-lg p-3 border bg-gray-50 border-gray-200 text-center">
                        <div class="text-xs font-semibold text-gray-600 capitalize">Not Applicable</div>
                        <div class="text-xl font-bold text-gray-800">{{ selectedFileData[metricId].data.not_applicable_count }}</div>
                      </div>
                      <div *ngFor="let entry of getCohesionCountEntries(selectedFileData[metricId].data.cohesion_counts)"
                           class="rounded-lg p-3 border bg-gray-50 border-gray-200 text-center">
                        <div class="text-xs font-semibold text-gray-600 capitalize">{{ entry.label.replace('_', ' ').replace('file', 'module') }}</div>
                        <div class="text-xl font-bold text-gray-800">{{ entry.count }}</div>
                      </div>
                    </div>
                    <div class="overflow-x-auto rounded-lg border border-gray-200">
                      <table class="min-w-full text-xs">
                        <thead class="bg-gray-50">
                          <tr>
                            <th class="px-3 py-2 text-left font-semibold text-gray-600 capitalize">{{ selectedFileData[metricId].data.unit_label }}</th>
                            <th class="px-3 py-2 text-left font-semibold text-gray-600">Cohesion Level</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr *ngFor="let file of selectedFileData[metricId].data.files" class="border-t border-gray-100">
                            <td class="px-3 py-2 font-mono text-gray-700">{{ file.path }}</td>
                            <td class="px-3 py-2 text-gray-700 capitalize">{{ (file.cohesion_level || 'N/A').replace('_', ' ').replace('file', 'module') }}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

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

  getCohesionCountEntries(counts: Record<string, number> | undefined): Array<{ label: string; count: number }> {
    if (!counts) return [];
    return Object.entries(counts)
      .filter(([label]) => !FileMetricsAggregatorService.NOT_APPLICABLE_LEVELS.has(label))
      .map(([label, count]) => ({ label, count }));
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

  getCategoryClass(category: string): string {
    const classes: { [key: string]: string } = {
      'cohesion': 'bg-purple-100 text-purple-800',
      'complexity': 'bg-blue-100 text-blue-800',
      'maintainability': 'bg-green-100 text-green-800',
      'quality': 'bg-yellow-100 text-yellow-800',
      'structure': 'bg-orange-100 text-orange-800',
      'detection': 'bg-gray-100 text-gray-800'
    };
    return classes[category] || 'bg-gray-100 text-gray-800';
  }

  getScoreTextClass(score: number): string {
    if (score >= 7) return 'text-green-600';
    if (score >= 4) return 'text-yellow-600';
    return 'text-red-600';
  }

  getTotalMetrics(): number {
    return this.allMetrics.length;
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

  getCallGraphEntries(callGraph: { [method: string]: string[] }): Array<[string, string[]]> {
    return Object.entries(callGraph) as Array<[string, string[]]>;
  }

  getMetricDescription(metricId: string): string {
    const metric = this.allMetrics.find(m => m.analyzer_id === metricId);
    return metric?.documentation?.summary || '';
  }

  getMetricDocumentation(metricId: string): MetricDocumentation | null {
    const metric = this.allMetrics.find(m => m.analyzer_id === metricId);
    return metric?.documentation || null;
  }

  getFormulaExpression(section: MetricDocSection): string {
    return section?.content?.expression || '';
  }

  getSectionParagraphs(section: MetricDocSection): string[] {
    const paragraphs = section?.content?.paragraphs;
    if (!Array.isArray(paragraphs)) return [];
    return paragraphs.filter((paragraph: unknown): paragraph is string => typeof paragraph === 'string');
  }

  getSectionItems(section: MetricDocSection): string[] {
    const items = section?.content?.items;
    if (!Array.isArray(items)) return [];
    return items.filter((item: unknown): item is string => typeof item === 'string');
  }

  getSectionTable(section: MetricDocSection): { columns: string[]; rows: string[][] } | null {
    const table = section?.content;
    if (!table || !Array.isArray(table.columns) || !Array.isArray(table.rows)) return null;

    const columns = table.columns.filter((column: unknown): column is string => typeof column === 'string');
    const rows = table.rows
      .filter((row: unknown): row is unknown[] => Array.isArray(row))
      .map((row: unknown[]) =>
        row.map((cell) => (typeof cell === 'string' ? cell : String(cell ?? '')))
      );

    if (columns.length === 0 || rows.length === 0) return null;
    return { columns, rows };
  }

  getNoteText(section: MetricDocSection): string {
    return section?.content?.text || '';
  }

  getNoteToneClass(section: MetricDocSection): string {
    const tone = section?.content?.tone;
    if (tone === 'warning') return 'bg-yellow-50 border-yellow-200 text-yellow-800';
    if (tone === 'success') return 'bg-green-50 border-green-200 text-green-800';
    return 'bg-blue-50 border-blue-200 text-blue-800';
  }

  getIdealRangeEntries(doc: MetricDocumentation, metricId: string): Array<{
    label: string;
    value: string;
    toneClass: string;
    labelToneClass: string;
    valueToneClass: string;
  }> {
    // SCPm's ideal_range.max is stored as 10 (the internal 0-10 API-score
    // scale used to normalize the Project Overview card), but SCPm is always
    // displayed on its native 0-1 ratio scale, so show that scale here too.
    const idealRange = metricId === 'scpm'
      ? { ...(doc?.ideal_range || {}), min: 0, max: 1 }
      : (doc?.ideal_range || {});
    const entries: Array<{
      label: string;
      value: string;
      toneClass: string;
      labelToneClass: string;
      valueToneClass: string;
    }> = [];

    const addEntry = (
      label: string,
      value: unknown,
      toneClass: string,
      labelToneClass: string,
      valueToneClass: string,
    ): void => {
      if (value === undefined || value === null || value === '') return;
      entries.push({
        label,
        value: String(value),
        toneClass,
        labelToneClass,
        valueToneClass,
      });
    };

    addEntry(
      'Min',
      idealRange.min,
      'bg-blue-50 border-blue-200',
      'text-blue-600',
      'text-blue-700',
    );
    addEntry(
      'Max',
      idealRange.max,
      'bg-indigo-50 border-indigo-200',
      'text-indigo-600',
      'text-indigo-700',
    );

    return entries;
  }


}
