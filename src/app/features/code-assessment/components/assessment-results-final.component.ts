import { Component, Input, Output, EventEmitter, OnInit, OnChanges } from '@angular/core';
import {
  AnalyzeResponse,
  AnalysisResult,
  CCPMResult,
  SCPMResult,
  CCPPResult,
  MetricDocSection,
  MetricDocumentation
} from '@app/core/models';
import { TreeStructure, ChildChild, AutoDetectedPipeline } from '@app/core/models/upload-zip.model';

interface DetailedMessage {
  diagnosis: string;
  recommendation?: string;
  severity: string;
  rule_id?: number;
}

interface FileMetricsData {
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

@Component({
  selector: 'app-assessment-results-final',
  template: `
    <div class="flex h-full bg-gray-50">
      
      <div class="w-80 bg-white border-r border-gray-200 flex flex-col flex-shrink-0">
        <div class="border-b border-gray-200 px-4 py-3 bg-gradient-to-r from-blue-50 to-indigo-50">
          <!-- New Analysis Button -->
          <button
            (click)="onNewAnalysis()"
            class="w-full px-3 py-2 mb-3 text-sm font-medium text-white rounded-lg transition-all hover:shadow-lg flex items-center justify-center gap-2"
            style="background: linear-gradient(135deg, rgb(0, 32, 96) 0%, rgb(0, 50, 120) 100%);">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
            </svg>
            New Analysis
          </button>
          
          <!-- Download Results Button -->
          <button
            (click)="onExportResults()"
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
            (click)="showProjectOverview()"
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
              (click)="selectNode(projectStructure.path, 'directory', projectStructure)">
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
                  (nodeSelected)="onNodeSelected($event)">
                </app-tree-node-clickable>
              </ng-container>
            </div>
          </div>
        </div>
      </div>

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
                
                <!-- Collapsible Header -->
                <div 
                  class="px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200 cursor-pointer hover:from-blue-100 hover:to-indigo-100 transition-colors"
                  (click)="toggleMetricCollapse(metricId)">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-4 flex-1">
                      <!-- Collapse/Expand Icon -->
                      <svg class="w-5 h-5 text-gray-600 transition-transform" 
                           [class.rotate-90]="!isMetricCollapsed(metricId)"
                           fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                      </svg>
                      
                      <div class="flex-1">
                        <div class="flex items-center gap-3">
                          <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
                          </svg>
                          <h3 class="text-xl font-bold text-gray-900">{{ selectedFileData[metricId].metricName }}</h3>
                        </div>
                      </div>
                    </div>
                    
                    <!-- Score/Cohesion Badge -->
                    <div class="flex items-center gap-3">
                      <!-- Score Badge (if available) -->
                      <div *ngIf="selectedFileData[metricId].score !== undefined"
                           class="flex items-center gap-2 px-4 py-2 rounded-lg shadow-md bg-gradient-to-br"
                           [ngClass]="{
                             'from-red-500 to-red-700': selectedFileData[metricId].score! < 3,
                             'from-orange-400 to-orange-600': selectedFileData[metricId].score! >= 3 && selectedFileData[metricId].score! < 5,
                             'from-yellow-400 to-yellow-600': selectedFileData[metricId].score! >= 5 && selectedFileData[metricId].score! < 7,
                             'from-green-400 to-green-600': selectedFileData[metricId].score! >= 7 && selectedFileData[metricId].score! < 9,
                             'from-emerald-500 to-emerald-700': selectedFileData[metricId].score! >= 9
                           }">
                        <div class="text-2xl font-bold text-white">
                          {{ selectedFileData[metricId].score!.toFixed(1) }}
                        </div>
                        <div class="text-xs text-white opacity-90">/10</div>
                      </div>
                      
                      <!-- Cohesion Badge (if available and no score) -->
                      <div *ngIf="selectedFileData[metricId].score === undefined && getCohesionLevel(metricId)"
                           class="px-4 py-2 rounded-lg shadow-md font-bold text-white capitalize bg-gradient-to-br"
                           [ngClass]="{
                             'from-emerald-500 to-emerald-700': getCohesionLevel(metricId) === 'very_high' || getCohesionLevel(metricId) === 'excellent',
                             'from-green-400 to-green-600': getCohesionLevel(metricId) === 'high' || getCohesionLevel(metricId) === 'good',
                             'from-yellow-400 to-yellow-600': getCohesionLevel(metricId) === 'medium' || getCohesionLevel(metricId) === 'moderate',
                             'from-orange-400 to-orange-600': getCohesionLevel(metricId) === 'low',
                             'from-red-500 to-red-700': getCohesionLevel(metricId) === 'very_low',
                             'from-gray-600 to-gray-800': getCohesionLevel(metricId) === 'not_applicable' || getCohesionLevel(metricId) === 'non_ml_file' || getCohesionLevel(metricId) === 'non_ml_package' || getCohesionLevel(metricId) === 'small_file' || getCohesionLevel(metricId) === 'no_class'
                           }">
                        {{ getCohesionLevel(metricId)?.replace('_', ' ')?.replace('file', 'module') }}
                      </div>
                    </div>
                  </div>
                </div>

                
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
                  <div *ngIf="metricId === 'ccpm'" class="space-y-4">
                    <!-- Primary Metrics -->
                    <div class="grid grid-cols-2 gap-4">
                      <div class="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
                        <div class="text-xs font-semibold text-orange-600 mb-1">COHESION LEVEL</div>
                        <div class="text-2xl font-bold capitalize"
                             [ngClass]="{
                               'text-emerald-700': selectedFileData[metricId].data.cohesion_level === 'very_high',
                               'text-green-700': selectedFileData[metricId].data.cohesion_level === 'high',
                               'text-yellow-600': selectedFileData[metricId].data.cohesion_level === 'medium',
                               'text-orange-600': selectedFileData[metricId].data.cohesion_level === 'low',
                               'text-red-700': selectedFileData[metricId].data.cohesion_level === 'very_low',
                               'text-gray-700': selectedFileData[metricId].data.cohesion_level === 'non_ml_file' || selectedFileData[metricId].data.cohesion_level === 'not_applicable'
                             }">
                          {{ selectedFileData[metricId].data.cohesion_level?.replace('_', ' ') || 'N/A' }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
                        <div class="text-xs font-semibold text-indigo-600 mb-1">CCPm SCORE</div>
                        <div class="text-2xl font-bold text-indigo-700">
                          <ng-container *ngIf="selectedFileData[metricId].data.ccp_level !== null && selectedFileData[metricId].data.ccp_level !== undefined; else ccpmScoreNA">
                            {{ selectedFileData[metricId].data.ccp_level }}<span class="text-sm font-normal opacity-70"> /5</span>
                          </ng-container>
                          <ng-template #ccpmScoreNA>N/A</ng-template>
                        </div>
                      </div>
                    </div>

                    <!-- CCP_i Formula Breakdown: single source of truth for the cohesion
                         level and its 3 binary drivers (MP/MS/MPC), each paired with the
                         raw detail that explains it. The qualitative label already shown
                         in the header badge above is intentionally not repeated here. -->
                    <div *ngIf="selectedFileData[metricId].data.ccp_level !== null && selectedFileData[metricId].data.ccp_level !== undefined"
                         class="bg-gradient-to-r from-slate-50 to-blue-50 rounded-lg p-4 border border-slate-200">
                      <div class="text-xs font-semibold text-slate-600 mb-3 uppercase tracking-wide font-mono">
                        CCPm = 5 − MP − MS − 2·MPC = {{ selectedFileData[metricId].data.ccp_level }}<span class="font-normal opacity-70">/5</span>
                      </div>
                      <div class="grid grid-cols-3 gap-3">
                        <div class="rounded-lg p-3 border text-center"
                             [ngClass]="selectedFileData[metricId].data.mp ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
                          <div class="text-xs font-semibold text-gray-600">Multi-phase (MP)</div>
                          <div class="text-lg font-bold" [ngClass]="selectedFileData[metricId].data.mp ? 'text-red-700' : 'text-green-700'">
                            {{ selectedFileData[metricId].data.mp ? 'Yes' : 'No' }}
                          </div>
                          <div class="text-xs text-gray-500 mt-1">{{ selectedFileData[metricId].data.unique_phases || 0 }} unique phase(s)</div>
                        </div>
                        <div class="rounded-lg p-3 border text-center"
                             [ngClass]="selectedFileData[metricId].data.ms ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
                          <div class="text-xs font-semibold text-gray-600">Multi-stage (MS)</div>
                          <div class="text-lg font-bold" [ngClass]="selectedFileData[metricId].data.ms ? 'text-red-700' : 'text-green-700'">
                            {{ selectedFileData[metricId].data.ms ? 'Yes' : 'No' }}
                          </div>
                          <div class="text-xs text-gray-500 mt-1">{{ selectedFileData[metricId].data.unique_stages || 0 }} unique stage(s)</div>
                        </div>
                        <div class="rounded-lg p-3 border text-center"
                             [ngClass]="selectedFileData[metricId].data.mpc ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
                          <div class="text-xs font-semibold text-gray-600">Non-pipeline Code (MPC)</div>
                          <div class="text-lg font-bold" [ngClass]="selectedFileData[metricId].data.mpc ? 'text-red-700' : 'text-green-700'">
                            {{ selectedFileData[metricId].data.mpc ? 'Yes' : 'No' }}
                          </div>
                          <div class="text-xs text-gray-500 mt-1">{{ selectedFileData[metricId].data.is_script_file ? 'Script module' : 'Structured module' }}</div>
                        </div>
                      </div>
                    </div>

                    <!-- NLOC: informational only per the paper, never affects ccp_level -->
                    <div class="bg-gray-50 rounded-lg px-4 py-3 border border-gray-200 flex items-center justify-between">
                      <div class="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Module Size (NLOC) <span class="font-normal normal-case text-gray-400">· informational, doesn't affect the level</span>
                      </div>
                      <div class="text-right">
                        <div class="text-lg font-bold text-gray-700">{{ selectedFileData[metricId].data.nloc || 0 }}</div>
                      </div>
                    </div>

                    <!-- Detected Stages List -->
                    <div *ngIf="selectedFileData[metricId].data.stages_detected && selectedFileData[metricId].data.stages_detected.length > 0"
                         class="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
                      <div class="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">Detected Pipeline Stages</div>
                      <div class="flex flex-wrap gap-2">
                        <span *ngFor="let stage of selectedFileData[metricId].data.stages_detected"
                              class="px-3 py-1 text-xs font-medium rounded-full bg-white border border-blue-300 text-blue-700">
                          {{ stage.replace('_', ' ') }}
                        </span>
                      </div>
                    </div>

                    <!-- Detected Phases List -->
                    <div *ngIf="selectedFileData[metricId].data.phases_detected && selectedFileData[metricId].data.phases_detected.length > 0"
                         class="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
                      <div class="text-xs font-semibold text-purple-700 mb-2 uppercase tracking-wide">Detected Pipeline Phases</div>
                      <div class="flex flex-wrap gap-2">
                        <span *ngFor="let phase of selectedFileData[metricId].data.phases_detected"
                              class="px-3 py-1 text-xs font-medium rounded-full bg-white border border-purple-300 text-purple-700">
                          {{ phase.replace('_', ' ') }}
                        </span>
                      </div>
                    </div>

                    <!-- Non-ML Keywords Found (Warning) -->
                    <div *ngIf="selectedFileData[metricId].data.non_ml_keywords_found && selectedFileData[metricId].data.non_ml_keywords_found.length > 0"
                         class="bg-gradient-to-r from-red-50 to-orange-50 rounded-lg p-4 border border-red-200">
                      <div class="flex items-start gap-3">
                        <svg class="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                        </svg>
                        <div class="flex-1">
                          <div class="text-xs font-bold text-red-700 mb-2 uppercase tracking-wide">Non-ML Keywords Detected</div>
                          <p class="text-xs text-red-800 mb-2">This module contains non-ML code, which affects cohesion:</p>
                          <div class="flex flex-wrap gap-2">
                            <span *ngFor="let keyword of selectedFileData[metricId].data.non_ml_keywords_found"
                                  class="px-2 py-1 text-xs font-medium rounded bg-white border border-red-300 text-red-700">
                              {{ keyword }}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>

                  <!-- LCCML TEMPLATE REMOVED - Metric no longer used -->

                  <div *ngIf="metricId === 'scpm'" class="space-y-4">
                    <!-- Primary Metrics -->
                    <div class="grid grid-cols-2 gap-4">
                      <div class="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
                        <div class="text-xs font-semibold text-orange-600 mb-1">COHESION LEVEL</div>
                        <div class="text-2xl font-bold capitalize"
                             [ngClass]="{
                               'text-emerald-700': selectedFileData[metricId].data.cohesion_level === 'very_high',
                               'text-green-700': selectedFileData[metricId].data.cohesion_level === 'high',
                               'text-yellow-600': selectedFileData[metricId].data.cohesion_level === 'medium',
                               'text-orange-600': selectedFileData[metricId].data.cohesion_level === 'low',
                               'text-red-700': selectedFileData[metricId].data.cohesion_level === 'very_low',
                               'text-gray-700': selectedFileData[metricId].data.cohesion_level === 'not_applicable'
                             }">
                          {{ selectedFileData[metricId].data.cohesion_level?.replace('_', ' ') || 'N/A' }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
                        <div class="text-xs font-semibold text-indigo-600 mb-1">SCPm SCORE</div>
                        <div class="text-2xl font-bold text-indigo-700">
                          <ng-container *ngIf="selectedFileData[metricId].data.scpm !== null && selectedFileData[metricId].data.scpm !== undefined; else scpmScoreNA">
                            {{ formatUnitScore(selectedFileData[metricId].data.scpm) }}<span class="text-sm font-normal opacity-70"> /1</span>
                          </ng-container>
                          <ng-template #scpmScoreNA>N/A</ng-template>
                        </div>
                      </div>
                    </div>

                    <!-- Para quitar la modal de comparacion borrar desde aqui -->
                    <!-- Compare with previous version: opens a modal with the
                         pre-rework (single shared_type, direct pairs only)
                         SCPM result for this same module, side by side with
                         the current LCC+_ML result above. -->
                    <div *ngIf="selectedFileData[metricId].data.legacy" class="flex justify-end">
                      <button
                        (click)="openLegacyComparison(selectedFileData[metricId].data)"
                        class="px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors flex items-center gap-1.5">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4M16 17H4m0 0l4 4m-4-4l4-4"></path>
                        </svg>
                        Compare SCPm with LCCml
                      </button>
                    </div>
                    <!-- Hasta aqui -->

                    <!-- Connection Metrics -->
                    <div class="grid grid-cols-4 gap-4">
                      <div class="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                        <div class="text-xs font-semibold text-blue-600 mb-1">METHODS</div>
                        <div class="text-2xl font-bold text-blue-700">
                          {{ selectedFileData[metricId].data.n_methods || 0 }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-4 border border-teal-200">
                        <div class="text-xs font-semibold text-teal-600 mb-1">POSSIBLE PAIRS</div>
                        <div class="text-2xl font-bold text-teal-700">
                          {{ selectedFileData[metricId].data.n_possible_pairs || 0 }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
                        <div class="text-xs font-semibold text-green-600 mb-1">CONNECTED PAIRS</div>
                        <div class="text-2xl font-bold text-green-700">
                          {{ selectedFileData[metricId].data.n_shared_pairs || 0 }}
                        </div>
                        <div class="text-xs text-green-600 mt-1">
                          {{ selectedFileData[metricId].data.n_possible_pairs > 0
                             ? ((selectedFileData[metricId].data.n_shared_pairs / selectedFileData[metricId].data.n_possible_pairs) * 100).toFixed(0) + '%'
                             : '0%' }} connected
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                        <div class="text-xs font-semibold text-purple-600 mb-1">COMPONENTS</div>
                        <div class="text-2xl font-bold text-purple-700">
                          {{ selectedFileData[metricId].data.n_components || 0 }}
                        </div>
                        <div class="text-xs text-purple-600 mt-1">Structural groups</div>
                      </div>
                    </div>

                    <!-- SCPM Formula Breakdown: the union-of-5-relations ratio, with the
                         5 values that build the union (below, in formula order) and the
                         resulting ratio for this module plugged in. -->
                    <div *ngIf="selectedFileData[metricId].data.scpm !== null && selectedFileData[metricId].data.scpm !== undefined"
                         class="bg-gradient-to-r from-slate-50 to-blue-50 rounded-lg p-4 border border-slate-200">
                      <div class="text-xs font-semibold text-slate-600 uppercase tracking-wide font-mono">
                        SCPm = |Mv ∪ Mf ∪ Ml ∪ Mc ∪ Md| / (n·(n−1)/2) = {{ selectedFileData[metricId].data.n_shared_pairs || 0 }} / {{ selectedFileData[metricId].data.n_possible_pairs || 0 }} = {{ selectedFileData[metricId].data.scpm.toFixed(2) }}<span class="font-normal opacity-70">/1</span>
                      </div>
                    </div>

                    <!-- Breakdown Metrics: connected pairs contributed by each relation
                         type (after that type's own transitive closure - see SCPM
                         formula note above). A pair can appear in more than one type's
                         count, since the final score is the union across all 5. Shown
                         first (right under the formula) since these pair counts are
                         what the SCPM result is actually built from. -->
                    <div *ngIf="selectedFileData[metricId].data.breakdown" class="grid grid-cols-5 gap-4">
                      <div class="bg-gradient-to-br from-violet-50 to-violet-100 rounded-lg p-4 border border-violet-200">
                        <div class="text-xs font-semibold text-violet-600 mb-1">PAIRS VIA VARIABLES (MV)</div>
                        <div class="text-2xl font-bold text-violet-700">
                          {{ selectedFileData[metricId].data.breakdown.pairs_via_variables || 0 }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-rose-50 to-rose-100 rounded-lg p-4 border border-rose-200">
                        <div class="text-xs font-semibold text-rose-600 mb-1">PAIRS VIA FILES (MF)</div>
                        <div class="text-2xl font-bold text-rose-700">
                          {{ selectedFileData[metricId].data.breakdown.pairs_via_files || 0 }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-4 border border-teal-200">
                        <div class="text-xs font-semibold text-teal-600 mb-1">PAIRS VIA LIBRARY CALLS (ML)</div>
                        <div class="text-2xl font-bold text-teal-700">
                          {{ selectedFileData[metricId].data.breakdown.pairs_via_library_calls || 0 }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg p-4 border border-pink-200">
                        <div class="text-xs font-semibold text-pink-600 mb-1">PAIRS VIA CONFIG (MC)</div>
                        <div class="text-2xl font-bold text-pink-700">
                          {{ selectedFileData[metricId].data.breakdown.pairs_via_config || 0 }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
                        <div class="text-xs font-semibold text-indigo-600 mb-1">PAIRS VIA DATA COLUMNS (MD)</div>
                        <div class="text-2xl font-bold text-indigo-700">
                          {{ selectedFileData[metricId].data.breakdown.pairs_via_data_columns || 0 }}
                        </div>
                      </div>
                    </div>

                    <!-- Shared Resources Summary: one card per LCC+_ML relation type
                         (M_v/M_f/M_l/M_c/M_d), same order and color per type as the
                         Pairs-via row above, so both rows line up visually. This counts
                         shared items (distinct variables/files/etc.), not pairs - shown
                         second as supporting detail, not what the score is built from. -->
                    <div class="grid grid-cols-5 gap-4">
                      <div class="bg-gradient-to-br from-violet-50 to-violet-100 rounded-lg p-4 border border-violet-200">
                        <div class="text-xs font-semibold text-violet-600 mb-1">SHARED VARIABLES</div>
                        <div class="text-2xl font-bold text-violet-700">
                          {{ selectedFileData[metricId].data.shared_variable_count || 0 }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-rose-50 to-rose-100 rounded-lg p-4 border border-rose-200">
                        <div class="text-xs font-semibold text-rose-600 mb-1">SHARED FILES</div>
                        <div class="text-2xl font-bold text-rose-700">
                          {{ selectedFileData[metricId].data.shared_file_count || 0 }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-4 border border-teal-200">
                        <div class="text-xs font-semibold text-teal-600 mb-1">SHARED ML LIBRARY CALLS</div>
                        <div class="text-2xl font-bold text-teal-700">
                          {{ selectedFileData[metricId].data.shared_library_call_count || 0 }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg p-4 border border-pink-200">
                        <div class="text-xs font-semibold text-pink-600 mb-1">SHARED CONFIG KEYS</div>
                        <div class="text-2xl font-bold text-pink-700">
                          {{ selectedFileData[metricId].data.shared_config_key_count || 0 }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
                        <div class="text-xs font-semibold text-indigo-600 mb-1">SHARED DATA COLUMNS</div>
                        <div class="text-2xl font-bold text-indigo-700">
                          {{ selectedFileData[metricId].data.shared_data_column_count || 0 }}
                        </div>
                      </div>
                    </div>

                    <!-- Disconnected Methods Warning -->
                    <div *ngIf="selectedFileData[metricId].data.disconnected_methods && selectedFileData[metricId].data.disconnected_methods.length > 0"
                         class="bg-gradient-to-r from-red-50 to-orange-50 rounded-lg p-4 border border-red-200">
                      <div class="flex items-start gap-3">
                        <svg class="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                        </svg>
                        <div class="flex-1">
                          <div class="text-xs font-bold text-red-700 mb-2 uppercase tracking-wide">Disconnected Methods ({{ selectedFileData[metricId].data.n_disconnected_methods }})</div>
                          <p class="text-xs text-red-800 mb-2">These methods don't share variables, files, ML library calls, configuration keys, or data columns with others:</p>
                          <div class="flex flex-wrap gap-2">
                            <span *ngFor="let method of selectedFileData[metricId].data.disconnected_methods"
                                  class="px-2 py-1 text-xs font-mono rounded bg-white border border-red-300 text-red-700">
                              {{ method }}()
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- Shared Variables List -->
                    <div *ngIf="selectedFileData[metricId].data.shared_vars && selectedFileData[metricId].data.shared_vars.length > 0"
                         class="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border border-green-200">
                      <div class="text-xs font-semibold text-green-700 mb-2 uppercase tracking-wide">Shared Variables</div>
                      <div class="flex flex-wrap gap-2">
                        <span *ngFor="let variable of selectedFileData[metricId].data.shared_vars"
                              class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-green-300 text-green-700">
                          {{ variable }}
                        </span>
                      </div>
                    </div>

                    <!-- Shared Files List -->
                    <div *ngIf="selectedFileData[metricId].data.shared_files && selectedFileData[metricId].data.shared_files.length > 0"
                         class="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg p-4 border border-blue-200">
                      <div class="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">Shared Files</div>
                      <div class="flex flex-wrap gap-2">
                        <span *ngFor="let file of selectedFileData[metricId].data.shared_files"
                              class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-blue-300 text-blue-700">
                          {{ file }}
                        </span>
                      </div>
                    </div>

                    <!-- Shared ML Library Calls List -->
                    <div *ngIf="selectedFileData[metricId].data.shared_library_calls && selectedFileData[metricId].data.shared_library_calls.length > 0"
                         class="bg-gradient-to-r from-cyan-50 to-teal-50 rounded-lg p-4 border border-cyan-200">
                      <div class="text-xs font-semibold text-cyan-700 mb-2 uppercase tracking-wide">Shared ML Library Calls</div>
                      <div class="flex flex-wrap gap-2">
                        <span *ngFor="let call of selectedFileData[metricId].data.shared_library_calls"
                              class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-cyan-300 text-cyan-700">
                          {{ call }}
                        </span>
                      </div>
                    </div>

                    <!-- Shared Configuration Keys List -->
                    <div *ngIf="selectedFileData[metricId].data.shared_config_keys && selectedFileData[metricId].data.shared_config_keys.length > 0"
                         class="bg-gradient-to-r from-fuchsia-50 to-pink-50 rounded-lg p-4 border border-fuchsia-200">
                      <div class="text-xs font-semibold text-fuchsia-700 mb-2 uppercase tracking-wide">Shared Configuration Keys</div>
                      <div class="flex flex-wrap gap-2">
                        <span *ngFor="let key of selectedFileData[metricId].data.shared_config_keys"
                              class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-fuchsia-300 text-fuchsia-700">
                          {{ key }}
                        </span>
                      </div>
                    </div>

                    <!-- Shared Data Columns List -->
                    <div *ngIf="selectedFileData[metricId].data.shared_data_columns && selectedFileData[metricId].data.shared_data_columns.length > 0"
                         class="bg-gradient-to-r from-sky-50 to-indigo-50 rounded-lg p-4 border border-sky-200">
                      <div class="text-xs font-semibold text-sky-700 mb-2 uppercase tracking-wide">Shared Data Columns</div>
                      <div class="flex flex-wrap gap-2">
                        <span *ngFor="let col of selectedFileData[metricId].data.shared_data_columns"
                              class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-sky-300 text-sky-700">
                          {{ col }}
                        </span>
                      </div>
                    </div>

                    <!-- Shared Pairs List -->
                    <div *ngIf="selectedFileData[metricId].data.shared_pairs && selectedFileData[metricId].data.shared_pairs.length > 0"
                         class="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div class="text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">Connected Method Pairs</div>
                      <div class="flex flex-wrap gap-2">
                        <span *ngFor="let pair of selectedFileData[metricId].data.shared_pairs; let i = index"
                              class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-gray-300 text-gray-700">
                          {{ pair[0] }}() ↔ {{ pair[1] }}()
                          <ng-container *ngIf="selectedFileData[metricId].data.shared_pairs_relations?.[i]?.length">
                            (<ng-container *ngFor="let rel of selectedFileData[metricId].data.shared_pairs_relations[i]; let last = last"><span [ngClass]="relationColorClass(rel)">{{ rel }}</span>{{ last ? '' : ', ' }}</ng-container>)
                          </ng-container>
                        </span>
                      </div>
                    </div>
                  </div>

                  <!-- CCPP (Package-level Conceptual Cohesion) -->
                  <div *ngIf="metricId === 'ccpp'" class="space-y-4">
                    <!-- Primary Metrics -->
                    <div class="grid grid-cols-2 gap-4">
                      <div class="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
                        <div class="text-xs font-semibold text-orange-600 mb-1">COHESION LEVEL</div>
                        <div class="text-2xl font-bold capitalize"
                             [ngClass]="{
                               'text-emerald-700': selectedFileData[metricId].data.metrics?.cohesion_level === 'very_high',
                               'text-green-700': selectedFileData[metricId].data.metrics?.cohesion_level === 'high',
                               'text-yellow-600': selectedFileData[metricId].data.metrics?.cohesion_level === 'medium',
                               'text-orange-600': selectedFileData[metricId].data.metrics?.cohesion_level === 'low',
                               'text-red-700': selectedFileData[metricId].data.metrics?.cohesion_level === 'very_low',
                               'text-gray-700': selectedFileData[metricId].data.metrics?.cohesion_level === 'non_ml_package'
                             }">
                          {{ selectedFileData[metricId].data.metrics?.cohesion_level?.replace('_', ' ') || 'N/A' }}
                        </div>
                      </div>

                      <div class="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
                        <div class="text-xs font-semibold text-indigo-600 mb-1">CCPp SCORE</div>
                        <div class="text-2xl font-bold text-indigo-700">
                          <ng-container *ngIf="selectedFileData[metricId].data.metrics?.ccp_level !== null && selectedFileData[metricId].data.metrics?.ccp_level !== undefined; else ccppScoreNA">
                            {{ selectedFileData[metricId].data.metrics?.ccp_level }}<span class="text-sm font-normal opacity-70"> /5</span>
                          </ng-container>
                          <ng-template #ccppScoreNA>N/A</ng-template>
                        </div>
                      </div>
                    </div>

                    <!-- CCP_i Formula Breakdown: single source of truth for the cohesion
                         level and its 3 binary drivers (MP/MS/MPC), each paired with the
                         raw detail that explains it. The qualitative label already shown
                         in the header badge above is intentionally not repeated here, and
                         "needs refactoring" is dropped since it was a pure ccp_level < 3
                         threshold with no information beyond the level itself. -->
                    <div *ngIf="selectedFileData[metricId].data.metrics?.ccp_level !== null && selectedFileData[metricId].data.metrics?.ccp_level !== undefined"
                         class="bg-gradient-to-r from-slate-50 to-blue-50 rounded-lg p-4 border border-slate-200">
                      <div class="text-xs font-semibold text-slate-600 mb-3 uppercase tracking-wide font-mono">
                        CCPp = 5 − MP − MS − 2·MPC = {{ selectedFileData[metricId].data.metrics?.ccp_level }}<span class="font-normal opacity-70">/5</span>
                      </div>
                      <div class="grid grid-cols-3 gap-3">
                        <div class="rounded-lg p-3 border text-center"
                             [ngClass]="selectedFileData[metricId].data.metrics?.mp ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
                          <div class="text-xs font-semibold text-gray-600">Multi-phase (MP)</div>
                          <div class="text-lg font-bold" [ngClass]="selectedFileData[metricId].data.metrics?.mp ? 'text-red-700' : 'text-green-700'">
                            {{ selectedFileData[metricId].data.metrics?.mp ? 'Yes' : 'No' }}
                          </div>
                          <div class="text-xs text-gray-500 mt-1">{{ selectedFileData[metricId].data.phases_detected?.length || 0 }} detected phase(s)</div>
                        </div>
                        <div class="rounded-lg p-3 border text-center"
                             [ngClass]="selectedFileData[metricId].data.metrics?.ms ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
                          <div class="text-xs font-semibold text-gray-600">Multi-stage (MS)</div>
                          <div class="text-lg font-bold" [ngClass]="selectedFileData[metricId].data.metrics?.ms ? 'text-red-700' : 'text-green-700'">
                            {{ selectedFileData[metricId].data.metrics?.ms ? 'Yes' : 'No' }}
                          </div>
                          <div class="text-xs text-gray-500 mt-1">{{ selectedFileData[metricId].data.stages_detected?.length || 0 }} detected stage(s)</div>
                        </div>
                        <div class="rounded-lg p-3 border text-center"
                             [ngClass]="selectedFileData[metricId].data.metrics?.mpc ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
                          <div class="text-xs font-semibold text-gray-600">Non-pipeline Code (MPC)</div>
                          <div class="text-lg font-bold" [ngClass]="selectedFileData[metricId].data.metrics?.mpc ? 'text-red-700' : 'text-green-700'">
                            {{ selectedFileData[metricId].data.metrics?.mpc ? 'Yes' : 'No' }}
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- Package composition: not derivable from MP/MS/MPC, kept as supporting detail -->
                    <div class="bg-gray-50 rounded-lg px-4 py-3 border border-gray-200 flex items-center justify-between">
                      <div class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Modules</div>
                      <div class="text-sm font-bold text-gray-700">
                        {{ selectedFileData[metricId].data.metrics?.total_modules || 0 }} total
                        <span class="font-normal text-gray-500">· {{ selectedFileData[metricId].data.metrics?.ml_modules || 0 }} with ML pipelines content</span>
                      </div>
                    </div>

                    <div *ngIf="selectedFileData[metricId].data.stages_detected && selectedFileData[metricId].data.stages_detected.length > 0"
                         class="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
                      <div class="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">Detected Stages</div>
                      <div class="flex flex-wrap gap-2">
                        <span *ngFor="let stage of selectedFileData[metricId].data.stages_detected"
                              class="px-3 py-1 text-xs font-medium rounded-full bg-white border border-blue-300 text-blue-700">
                          {{ stage.replace('_', ' ') }}
                        </span>
                      </div>
                    </div>

                    <div *ngIf="selectedFileData[metricId].data.phases_detected && selectedFileData[metricId].data.phases_detected.length > 0"
                         class="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
                      <div class="text-xs font-semibold text-purple-700 mb-2 uppercase tracking-wide">Detected Phases</div>
                      <div class="flex flex-wrap gap-2">
                        <span *ngFor="let phase of selectedFileData[metricId].data.phases_detected"
                              class="px-3 py-1 text-xs font-medium rounded-full bg-white border border-purple-300 text-purple-700">
                          {{ phase.replace('_', ' ') }}
                        </span>
                      </div>
                    </div>
                  </div>
                  </ng-container>

                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Legacy SCPM comparison modal -->
    <div *ngIf="legacyComparisonOpen && legacyComparisonData"
         class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
         (click)="closeLegacyComparison()">
      <div class="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto" (click)="$event.stopPropagation()">
        <div class="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-xl">
          <div>
            <h3 class="text-lg font-bold text-gray-900">SCPm: Previous vs Current Version</h3>
            <p class="text-xs text-gray-500 mt-0.5">Same module, both algorithms. The current (right) column is what's reported in this result.</p>
          </div>
          <button (click)="closeLegacyComparison()" class="text-gray-400 hover:text-gray-600 p-1">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <div class="p-6 grid grid-cols-2 gap-4">
          <!-- Previous version -->
          <div class="space-y-3">
            <div class="text-xs font-bold text-gray-500 uppercase tracking-wide">Previous version</div>
            <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <div class="text-xs text-gray-500 mb-1">LCCml Score</div>
              <div class="text-xl font-bold text-gray-800">
                {{ legacyComparisonData.legacy.scpm !== null ? legacyComparisonData.legacy.scpm.toFixed(2) : 'N/A' }}
              </div>
              <div class="text-xs text-gray-500 capitalize mt-1">{{ legacyComparisonData.legacy.cohesion_level?.replace('_', ' ') }}</div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <div class="text-xs text-gray-500">Connected Pairs</div>
                <div class="text-sm font-bold text-gray-800">{{ legacyComparisonData.legacy.n_shared_pairs }} / {{ legacyComparisonData.legacy.n_possible_pairs }}</div>
              </div>
              <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <div class="text-xs text-gray-500">Components</div>
                <div class="text-sm font-bold text-gray-800">{{ legacyComparisonData.legacy.n_components }}</div>
              </div>
              <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <div class="text-xs text-gray-500">Shared variables</div>
                <div class="text-sm font-bold text-gray-800">{{ legacyComparisonData.legacy.shared_variable_count }}</div>
              </div>
              <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <div class="text-xs text-gray-500">Shared files</div>
                <div class="text-sm font-bold text-gray-800">{{ legacyComparisonData.legacy.shared_file_count }}</div>
              </div>
            </div>
            <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <div class="text-xs text-gray-500">Predominant shared type</div>
              <div class="text-sm font-bold text-gray-800 capitalize">{{ legacyComparisonData.legacy.shared_type?.replace('_', ' ') || 'None' }}</div>
            </div>
            <div class="text-xs text-gray-400 leading-relaxed">
              Direct variable/file sharing only - no transitive closure, and library calls, configuration keys and data columns weren't considered.
            </div>
          </div>

          <!-- Current version -->
          <div class="space-y-3">
            <div class="text-xs font-bold text-indigo-600 uppercase tracking-wide">Current version</div>
            <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
              <div class="text-xs text-indigo-500 mb-1">SCPm Score</div>
              <div class="text-xl font-bold text-indigo-800">
                {{ legacyComparisonData.scpm !== null ? legacyComparisonData.scpm.toFixed(2) : 'N/A' }}
              </div>
              <div class="text-xs text-indigo-500 capitalize mt-1">{{ legacyComparisonData.cohesion_level?.replace('_', ' ') }}</div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Connected Pairs</div>
                <div class="text-sm font-bold text-indigo-800">{{ legacyComparisonData.n_shared_pairs }} / {{ legacyComparisonData.n_possible_pairs }}</div>
              </div>
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Components</div>
                <div class="text-sm font-bold text-indigo-800">{{ legacyComparisonData.n_components }}</div>
              </div>
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Shared variables</div>
                <div class="text-sm font-bold text-indigo-800">{{ legacyComparisonData.shared_variable_count }}</div>
              </div>
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Shared files</div>
                <div class="text-sm font-bold text-indigo-800">{{ legacyComparisonData.shared_file_count }}</div>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Shared ML library calls</div>
                <div class="text-sm font-bold text-indigo-800">{{ legacyComparisonData.shared_library_call_count }}</div>
              </div>
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Shared config keys</div>
                <div class="text-sm font-bold text-indigo-800">{{ legacyComparisonData.shared_config_key_count }}</div>
              </div>
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200 col-span-2">
                <div class="text-xs text-indigo-500">Shared data columns</div>
                <div class="text-sm font-bold text-indigo-800">{{ legacyComparisonData.shared_data_column_count }}</div>
              </div>
            </div>
            <div class="text-xs text-gray-400 leading-relaxed">
              SCPm: each of the 5 relation types (variables, files, ML library calls, config keys, data columns) is closed transitively on its own, then unioned.
            </div>
          </div>
        </div>
      </div>
    </div>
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

    this.allMetrics = Object.values(this.results.results);
    this.fileMetricsMap.clear();
    this.pathsWithMetrics.clear();

    // Initialize all metrics as collapsed by default
    this.collapsedMetrics.clear();
    this.allMetrics.forEach(metric => {
      this.collapsedMetrics.add(metric.analyzer_id);
    });

    this.allMetrics.forEach(metric => {
      const metricId = metric.analyzer_id;
      const metricName = metric.documentation.name;
      const category = metric.documentation.category;

      if (metricId === 'ccpm') {
        this.processCCPMMetric(metric as CCPMResult, metricName, category);
      } else if (metricId === 'scpm') {
        this.processSCPMMetric(metric as SCPMResult, metricName, category);
      } else if (metricId === 'ccpp') {
        this.processCCPPMetric(metric as CCPPResult, metricName, category);
      }
    });

    // Populate pathsWithMetrics from fileMetricsMap (ALL variations are already in the map thanks to registerMetric)
    this.fileMetricsMap.forEach((_, path) => {
      this.pathsWithMetrics.add(path);
    });
  }

  processCCPMMetric(metric: CCPMResult, metricName: string, category: string): void {
    Object.entries(metric.details?.files || {}).forEach(([filePath, fileData]) => {
      // Normalize path - add leading slash if not present
      const normalizedPath = filePath.startsWith('/') ? filePath : '/' + filePath;

      if (!this.fileMetricsMap.has(normalizedPath)) {
        this.fileMetricsMap.set(normalizedPath, {});
      }

      const fileMetrics = this.fileMetricsMap.get(normalizedPath)!;
      const messages: string[] = [];
      const detailedMessages: DetailedMessage[] = [];
      let severity: 'error' | 'warning' | 'info' | 'success' = 'info';

      // Get messages from metric.messages.by_file (standardized format)
      // Try with and without leading slash
      const fileMessages = (metric.messages as any)?.by_file?.[filePath] ||
        (metric.messages as any)?.by_file?.[normalizedPath] || [];

      fileMessages.forEach((msg: any) => {
        // Store detailed message with diagnosis and recommendation separated
        detailedMessages.push({
          diagnosis: msg.diagnosis || '',
          recommendation: msg.recommendation || '',
          severity: msg.severity || 'info',
          rule_id: msg.rule_id
        });

        // Also create simple message for backward compatibility
        const diagnosisText = msg.diagnosis || '';
        const recommendationText = msg.recommendation || '';
        messages.push(`${diagnosisText} ${recommendationText}`.trim());

        // Determine overall severity (highest wins)
        if (msg.severity === 'high' || msg.severity === 'error') {
          severity = 'error';
        } else if (msg.severity === 'medium' && severity !== 'error') {
          severity = 'warning';
        } else if (msg.severity === 'low' && severity === 'info') {
          severity = 'info';
        }
      });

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











  processSCPMMetric(metric: SCPMResult, metricName: string, category: string): void {
    Object.entries(metric.details?.files || {}).forEach(([filePath, fileData]) => {
      const normalizedPath = filePath.startsWith('/') ? filePath : '/' + filePath;
      if (!this.fileMetricsMap.has(normalizedPath)) {
        this.fileMetricsMap.set(normalizedPath, {});
      }

      const fileMetrics = this.fileMetricsMap.get(normalizedPath)!;
      const messages: string[] = [];
      const detailedMessages: DetailedMessage[] = [];
      let severity: 'error' | 'warning' | 'info' | 'success' = 'info';

      // Get messages from metric.messages.by_file (standardized format)
      const fileMessages = (metric.messages as any)?.by_file?.[filePath] ||
        (metric.messages as any)?.by_file?.[normalizedPath] || [];

      fileMessages.forEach((msg: any) => {
        // Store detailed message with diagnosis and recommendation separated
        detailedMessages.push({
          diagnosis: msg.diagnosis || '',
          recommendation: msg.recommendation || '',
          severity: msg.severity || 'info',
          rule_id: msg.rule_id
        });

        // Also create simple message for backward compatibility
        const diagnosisText = msg.diagnosis || '';
        const recommendationText = msg.recommendation || '';
        messages.push(`${diagnosisText} ${recommendationText}`.trim());

        // Determine overall severity (highest wins)
        if (msg.severity === 'high' || msg.severity === 'error' || msg.severity === 'critical') {
          severity = 'error';
        } else if (msg.severity === 'medium' && severity !== 'error') {
          severity = 'warning';
        } else if (msg.severity === 'low' && severity === 'info') {
          severity = 'info';
        }
      });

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


  processCCPPMetric(metric: CCPPResult, metricName: string, category: string): void {
    Object.entries(metric.details?.packages || {}).forEach(([packagePath, packageData]) => {
      const messages: string[] = [];
      const detailedMessages: DetailedMessage[] = [];
      let severity: 'error' | 'warning' | 'info' | 'success' = 'info';

      // Get messages from metric.messages.by_package
      const packageMessages = (metric.messages as any)?.by_package?.[packagePath] || [];

      packageMessages.forEach((msg: any) => {
        detailedMessages.push({
          diagnosis: msg.diagnosis || '',
          recommendation: msg.recommendation || '',
          severity: msg.severity || 'info'
        });

        messages.push(`${msg.diagnosis || ''} ${msg.recommendation || ''}`.trim());

        // Same severity taxonomy as CCPM's rules (critical/high/medium/low/info)
        if (msg.severity === 'critical' || msg.severity === 'high' || msg.severity === 'error') {
          severity = 'error';
        } else if (msg.severity === 'medium' && severity !== 'error') {
          severity = 'warning';
        } else if (msg.severity === 'low' && severity === 'info') {
          severity = 'info';
        }
      });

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
      });
    });
  }

  private registerMetric(path: string, metricId: string, metricData: any): void {
    const paths = new Set<string>();
    paths.add(path);

    // Add variations with/without leading slash
    if (!path.startsWith('/')) paths.add('/' + path);
    if (path.startsWith('/')) paths.add(path.substring(1));

    // Handle root path variations
    if (path === '.' || path === '' || path === '/') {
      paths.add('.');
      paths.add('');
      paths.add('/');
      if (this.projectStructure?.path) {
        paths.add(this.projectStructure.path);
      }
    } else if (this.projectStructure?.path) {
      // If we have project root, try to construct absolute path
      const root = this.projectStructure.path.endsWith('/')
        ? this.projectStructure.path.slice(0, -1)
        : this.projectStructure.path;

      // If path is relative (doesn't start with root), add absolute version
      if (!path.startsWith(root)) {
        const cleanPath = path.startsWith('/') ? path.slice(1) : path;
        paths.add(`${root}/${cleanPath}`);
      }
    }

    paths.forEach(p => {
      if (!this.fileMetricsMap.has(p)) {
        this.fileMetricsMap.set(p, {});
      }
      const metrics = this.fileMetricsMap.get(p)!;
      metrics[metricId] = metricData;
    });
  }




  onNodeSelected(event: { path: string, type: 'file' | 'directory', node: any }): void {
    this.selectNode(event.path, event.type, event.node);
  }

  selectNode(path: string, type: 'file' | 'directory', node: any): void {
    this.selectedPath = path;
    this.selectedNodeType = type;

    if (type === 'file') {
      // Try exact match, then with leading slash, then without
      let metrics = this.fileMetricsMap.get(path);
      if (!metrics && !path.startsWith('/')) metrics = this.fileMetricsMap.get('/' + path);
      if (!metrics && path.startsWith('/')) metrics = this.fileMetricsMap.get(path.substring(1));

      this.selectedFileData = metrics || {};
    } else {
      // For directories, first check if we have direct metrics (from folder analyzers)
      let directMetrics = this.fileMetricsMap.get(path);
      if (!directMetrics && !path.startsWith('/')) directMetrics = this.fileMetricsMap.get('/' + path);
      if (!directMetrics && path.startsWith('/')) directMetrics = this.fileMetricsMap.get(path.substring(1));

      // Special case for root: if path matches project root, check for '.' or '' in metrics
      if (!directMetrics && this.projectStructure && path === this.projectStructure.path) {
        directMetrics = this.fileMetricsMap.get('.') || this.fileMetricsMap.get('');
      }

      // Try stripping project root path if present
      if (!directMetrics && this.projectStructure) {
        const rootPath = this.projectStructure.path;
        if (path.startsWith(rootPath + '/')) {
          const relativePath = path.substring(rootPath.length + 1);
          directMetrics = this.fileMetricsMap.get(relativePath);
          if (!directMetrics) directMetrics = this.fileMetricsMap.get('/' + relativePath);
        }
      }

      if (directMetrics && Object.keys(directMetrics).length > 0) {
        this.selectedFileData = directMetrics;
      } else {
        // Fallback to aggregation if no direct metrics
        this.selectedFileData = this.aggregateDirectoryMetrics(node);
      }
    }
  }

  /**
   * A directory with no package-level analyzer result of its own (no
   * direct entry under details.packages) used to show "no metrics data"
   * even when files underneath it had rich module-level results. This
   * bubbles up a summary of the file-level (ccpm/scpm) results found
   * anywhere beneath this node instead.
   */
  // Cohesion levels that mean "no score computable" per metric (CCPm/SCPm
  // use non_ml_file/not_applicable; CCPp uses non_ml_package) - counted as
  // a dedicated "Not Applicable" card instead of mixed into the Very
  // High..Very Low breakdown.
  private static readonly NOT_APPLICABLE_LEVELS = new Set(['not_applicable', 'non_ml_file', 'non_ml_package']);

  aggregateDirectoryMetrics(node: any): FileMetricsData {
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
        const fileMetrics = this.lookupFileMetrics(path);
        const entry = fileMetrics?.[metricId];
        if (entry) {
          entries.push({ path, data: entry.data });
        }
      }
      if (entries.length === 0) continue;

      const metricMeta = this.allMetrics.find(m => m.analyzer_id === metricId);
      const cohesionCounts: Record<string, number> = {};
      let notApplicableCount = 0;
      entries.forEach(({ data }) => {
        const level = data?.cohesion_level || 'unknown';
        cohesionCounts[level] = (cohesionCounts[level] || 0) + 1;
        if (AssessmentResultsFinalComponent.NOT_APPLICABLE_LEVELS.has(level)) notApplicableCount++;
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

  private collectFilePaths(node: any): string[] {
    const paths: string[] = [];
    const walk = (n: any): void => {
      if (!n) return;
      if (n.type === 'file' && n.path) {
        paths.push(n.path);
      }
      if (n.children) {
        n.children.forEach((child: any) => walk(child));
      }
    };
    walk(node);
    return paths;
  }

  private collectPackagePaths(node: any): string[] {
    const paths: string[] = [];
    const walk = (n: any): void => {
      if (!n) return;
      if (n.type === 'directory' && n.path) {
        paths.push(n.path);
      }
      if (n.children) {
        n.children.forEach((child: any) => walk(child));
      }
    };
    walk(node);
    return paths;
  }

  private lookupFileMetrics(path: string): FileMetricsData | undefined {
    let metrics = this.fileMetricsMap.get(path);
    if (!metrics && !path.startsWith('/')) metrics = this.fileMetricsMap.get('/' + path);
    if (!metrics && path.startsWith('/')) metrics = this.fileMetricsMap.get(path.substring(1));
    return metrics;
  }

  getCohesionCountEntries(counts: Record<string, number> | undefined): Array<{ label: string; count: number }> {
    if (!counts) return [];
    return Object.entries(counts)
      .filter(([label]) => !AssessmentResultsFinalComponent.NOT_APPLICABLE_LEVELS.has(label))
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

  getDataItems(data: any): Array<{ label: string, value: any }> {
    if (!data) return [];

    return Object.entries(data)
      .filter(([key]) => !['recommendation', 'severity', 'messages', 'error_count', 'warning_count'].includes(key))
      .map(([key, value]) => ({
        label: this.formatLabel(key),
        value
      }));
  }

  formatLabel(key: string): string {
    return key.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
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

  // SCPm is a 0-1 ratio; CCPm/CCPp are whole levels (0-5). A ratio that lands
  // exactly on 0 or 1 reads cleaner without trailing zeros ("1" vs "1.00").
  formatUnitScore(value: number, decimals = 2): string {
    const rounded = Number(value.toFixed(decimals));
    return rounded === 0 || rounded === 1 ? String(rounded) : value.toFixed(decimals);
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
      return { value: this.formatUnitScore(normalized, 2), max: '1' };
    }
    return { value: metric.score.toFixed(2), max: String(idealMax) };
  }

  // Same color per relation type as its "Pairs via ..." breakdown card.
  relationColorClass(relation: string): string {
    switch (relation) {
      case 'MV': return 'text-violet-600';
      case 'MF': return 'text-rose-600';
      case 'ML': return 'text-teal-600';
      case 'MC': return 'text-pink-600';
      case 'MD': return 'text-indigo-600';
      default: return 'text-gray-600';
    }
  }

  formatValue(value: any): string {
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'number') return value.toFixed(2);
    if (value === null) return 'N/A';
    return String(value);
  }

  formatObject(obj: any): string {
    return JSON.stringify(obj, null, 2);
  }

  isArray(value: any): boolean {
    return Array.isArray(value);
  }

  isObject(value: any): boolean {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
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

  getMetricIdealRange(metricId: string): any {
    const metric = this.allMetrics.find(m => m.analyzer_id === metricId);
    return metric?.documentation?.ideal_range || null;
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

@Component({
  selector: 'app-tree-node-clickable',
  template: `
    <div>
      <div 
        class="flex items-center gap-2 py-1.5 px-3 rounded-lg transition-colors cursor-pointer group"
        [class.bg-blue-100]="node.path === selectedPath"
        [class.hover:bg-gray-100]="node.path !== selectedPath"
        [style.padding-left.px]="level * 16 + 12"
        (click)="onNodeClick()">
        
        <svg *ngIf="isDirectory" 
             class="w-4 h-4 text-gray-400 transition-transform flex-shrink-0"
             [class.rotate-90]="isExpanded"
             fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
        </svg>
        
        <div class="w-4 h-4 flex-shrink-0" *ngIf="!isDirectory"></div>

        <svg *ngIf="isDirectory" 
             class="w-5 h-5 flex-shrink-0"
             [class.text-blue-500]="isExpanded || node.path === selectedPath"
             [class.text-gray-400]="!isExpanded && node.path !== selectedPath"
             fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
        </svg>

        <svg *ngIf="!isDirectory && isPythonFile" 
             class="w-5 h-5 text-blue-600 flex-shrink-0" 
             fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
        </svg>

        <svg *ngIf="!isDirectory && !isPythonFile" 
             class="w-5 h-5 text-gray-400 flex-shrink-0" 
             fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
        </svg>

        <span class="text-sm flex-1 min-w-0 truncate"
              [class.font-medium]="isDirectory"
              [class.text-blue-900]="node.path === selectedPath"
              [class.text-gray-900]="isDirectory && node.path !== selectedPath"
              [class.text-gray-700]="!isDirectory && node.path !== selectedPath">
          {{ node.name }}
        </span>

        <!-- Orange dot for folders with metrics, blue for files -->
        <div *ngIf="hasMetrics" 
             class="w-2 h-2 rounded-full ml-2" 
             [class.bg-orange-500]="isDirectory"
             [class.bg-blue-500]="!isDirectory"
             title="Has metrics"></div>
      </div>

      <div *ngIf="isDirectory && isExpanded && node.children">
        <ng-container *ngFor="let child of node.children">
          <app-tree-node-clickable 
            [node]="child" 
            [level]="level + 1"
            [selectedPath]="selectedPath"
            [pathsWithMetrics]="pathsWithMetrics"
            (nodeSelected)="nodeSelected.emit($event)">
          </app-tree-node-clickable>
        </ng-container>
      </div>
    </div>
  `,
  standalone: false
})
export class TreeNodeClickableComponent {
  @Input() node!: ChildChild;
  @Input() level = 0;
  @Input() selectedPath: string | null = null;
  @Input() pathsWithMetrics: Set<string> = new Set();
  @Output() nodeSelected = new EventEmitter<{ path: string, type: 'file' | 'directory', node: any }>();

  isExpanded = false;

  get isDirectory(): boolean {
    return this.node.type === 'directory';
  }

  get isPythonFile(): boolean {
    return this.node.name.endsWith('.py');
  }

  get hasMetrics(): boolean {
    return (
      this.pathsWithMetrics.has(this.node.path) ||
      this.pathsWithMetrics.has('/' + this.node.path) ||
      this.pathsWithMetrics.has(this.node.path.replace(/^\//, ''))
    );
  }

  onNodeClick(): void {
    if (this.isDirectory) {
      this.isExpanded = !this.isExpanded;
    }
    this.nodeSelected.emit({
      path: this.node.path,
      type: this.isDirectory ? 'directory' : 'file',
      node: this.node
    });
  }
}
