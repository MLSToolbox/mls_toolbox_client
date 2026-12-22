import { Component, Input, Output, EventEmitter } from '@angular/core';

// Extracted out of AssessmentResultsFinalComponent: the collapsible header
// rendered once per metric card (ccpm/scpm/ccpp) - expand/expand icon,
// metric title, and the score-or-cohesion badge. Pure markup move: the
// parent still owns which metrics are collapsed and the cohesion-level
// lookup.
@Component({
  selector: 'app-metric-card-header',
  template: `
    <div
      class="px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200 cursor-pointer hover:from-blue-100 hover:to-indigo-100 transition-colors"
      (click)="toggleCollapse.emit()">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-4 flex-1">
          <!-- Collapse/Expand Icon -->
          <svg class="w-5 h-5 text-gray-600 transition-transform"
               [class.rotate-90]="!collapsed"
               fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
          </svg>

          <div class="flex-1">
            <div class="flex items-center gap-3">
              <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
              </svg>
              <h3 class="text-xl font-bold text-gray-900">{{ metricName }}</h3>
            </div>
          </div>
        </div>

        <!-- Score/Cohesion Badge -->
        <div class="flex items-center gap-3">
          <!-- Score Badge (if available) -->
          <div *ngIf="score !== undefined"
               class="flex items-center gap-2 px-4 py-2 rounded-lg shadow-md bg-gradient-to-br"
               [ngClass]="{
                 'from-red-500 to-red-700': score! < 3,
                 'from-orange-400 to-orange-600': score! >= 3 && score! < 5,
                 'from-yellow-400 to-yellow-600': score! >= 5 && score! < 7,
                 'from-green-400 to-green-600': score! >= 7 && score! < 9,
                 'from-emerald-500 to-emerald-700': score! >= 9
               }">
            <div class="text-2xl font-bold text-white">
              {{ score!.toFixed(1) }}
            </div>
            <div class="text-xs text-white opacity-90">/10</div>
          </div>

          <!-- Cohesion Badge (if available and no score) -->
          <div *ngIf="score === undefined && cohesionLevel"
               class="px-4 py-2 rounded-lg shadow-md font-bold text-white capitalize bg-gradient-to-br"
               [ngClass]="{
                 'from-emerald-500 to-emerald-700': cohesionLevel === 'very_high' || cohesionLevel === 'excellent',
                 'from-green-400 to-green-600': cohesionLevel === 'high' || cohesionLevel === 'good',
                 'from-yellow-400 to-yellow-600': cohesionLevel === 'medium' || cohesionLevel === 'moderate',
                 'from-orange-400 to-orange-600': cohesionLevel === 'low',
                 'from-red-500 to-red-700': cohesionLevel === 'very_low',
                 'from-gray-600 to-gray-800': cohesionLevel === 'not_applicable' || cohesionLevel === 'non_ml_file' || cohesionLevel === 'non_ml_package' || cohesionLevel === 'small_file' || cohesionLevel === 'no_class'
               }">
            {{ cohesionLevel.replace('_', ' ').replace('file', 'module') }}
          </div>
        </div>
      </div>
    </div>
  `,
  standalone: false
})
export class MetricCardHeaderComponent {
  @Input() metricName = '';
  @Input() score: number | undefined;
  @Input() cohesionLevel: string | null = null;
  @Input() collapsed = false;
  @Output() toggleCollapse = new EventEmitter<void>();
}
