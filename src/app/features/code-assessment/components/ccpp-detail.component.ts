import { Component, Input } from '@angular/core';

// Extracted out of AssessmentResultsFinalComponent: the CCPp (package-level
// Conceptual Cohesion) detail body shown for a selected package. Purely
// presentational - all the data it needs comes from the package's own
// `data` object, no shared helper methods from the parent.
@Component({
  selector: 'app-ccpp-detail',
  template: `
    <div class="space-y-4">
      <!-- Primary Metrics -->
      <div class="grid grid-cols-2 gap-4">
        <div class="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
          <div class="text-xs font-semibold text-orange-600 mb-1">COHESION LEVEL</div>
          <div class="text-2xl font-bold capitalize"
               [ngClass]="{
                 'text-emerald-700': data.metrics?.cohesion_level === 'very_high',
                 'text-green-700': data.metrics?.cohesion_level === 'high',
                 'text-yellow-600': data.metrics?.cohesion_level === 'medium',
                 'text-orange-600': data.metrics?.cohesion_level === 'low',
                 'text-red-700': data.metrics?.cohesion_level === 'very_low',
                 'text-gray-700': data.metrics?.cohesion_level === 'non_ml_package'
               }">
            {{ data.metrics?.cohesion_level?.replace('_', ' ') || 'N/A' }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
          <div class="text-xs font-semibold text-indigo-600 mb-1">CCPp SCORE</div>
          <div class="text-2xl font-bold text-indigo-700">
            <ng-container *ngIf="data.metrics?.ccp_level !== null && data.metrics?.ccp_level !== undefined; else ccppScoreNA">
              {{ data.metrics?.ccp_level }}<span class="text-sm font-normal opacity-70"> /5</span>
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
      <div *ngIf="data.metrics?.ccp_level !== null && data.metrics?.ccp_level !== undefined"
           class="bg-gradient-to-r from-slate-50 to-blue-50 rounded-lg p-4 border border-slate-200">
        <div class="text-xs font-semibold text-slate-600 mb-3 uppercase tracking-wide font-mono">
          CCPp = 5 − MP − MS − 2·MPC = {{ data.metrics?.ccp_level }}<span class="font-normal opacity-70">/5</span>
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div class="rounded-lg p-3 border text-center"
               [ngClass]="data.metrics?.mp ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
            <div class="text-xs font-semibold text-gray-600">Multi-phase (MP)</div>
            <div class="text-lg font-bold" [ngClass]="data.metrics?.mp ? 'text-red-700' : 'text-green-700'">
              {{ data.metrics?.mp ? 'Yes' : 'No' }}
            </div>
            <div class="text-xs text-gray-500 mt-1">{{ data.phases_detected?.length || 0 }} detected phase(s)</div>
          </div>
          <div class="rounded-lg p-3 border text-center"
               [ngClass]="data.metrics?.ms ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
            <div class="text-xs font-semibold text-gray-600">Multi-stage (MS)</div>
            <div class="text-lg font-bold" [ngClass]="data.metrics?.ms ? 'text-red-700' : 'text-green-700'">
              {{ data.metrics?.ms ? 'Yes' : 'No' }}
            </div>
            <div class="text-xs text-gray-500 mt-1">{{ data.stages_detected?.length || 0 }} detected stage(s)</div>
          </div>
          <div class="rounded-lg p-3 border text-center"
               [ngClass]="data.metrics?.mpc ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
            <div class="text-xs font-semibold text-gray-600">Non-pipeline Code (MPC)</div>
            <div class="text-lg font-bold" [ngClass]="data.metrics?.mpc ? 'text-red-700' : 'text-green-700'">
              {{ data.metrics?.mpc ? 'Yes' : 'No' }}
            </div>
          </div>
        </div>
      </div>

      <!-- Package composition: not derivable from MP/MS/MPC, kept as supporting detail -->
      <div class="bg-gray-50 rounded-lg px-4 py-3 border border-gray-200 flex items-center justify-between">
        <div class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Modules</div>
        <div class="text-sm font-bold text-gray-700">
          {{ data.metrics?.total_modules || 0 }} total
          <span class="font-normal text-gray-500">· {{ data.metrics?.ml_modules || 0 }} with ML pipelines content</span>
        </div>
      </div>

      <div *ngIf="data.stages_detected && data.stages_detected.length > 0"
           class="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
        <div class="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">Detected Stages</div>
        <div class="flex flex-wrap gap-2">
          <span *ngFor="let stage of data.stages_detected"
                class="px-3 py-1 text-xs font-medium rounded-full bg-white border border-blue-300 text-blue-700">
            {{ stage.replace('_', ' ') }}
          </span>
        </div>
      </div>

      <div *ngIf="data.phases_detected && data.phases_detected.length > 0"
           class="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
        <div class="text-xs font-semibold text-purple-700 mb-2 uppercase tracking-wide">Detected Phases</div>
        <div class="flex flex-wrap gap-2">
          <span *ngFor="let phase of data.phases_detected"
                class="px-3 py-1 text-xs font-medium rounded-full bg-white border border-purple-300 text-purple-700">
            {{ phase.replace('_', ' ') }}
          </span>
        </div>
      </div>
    </div>
  `,
  standalone: false
})
export class CcppDetailComponent {
  @Input() data: any;
}
