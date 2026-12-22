import { Component, Input } from '@angular/core';

// Extracted out of AssessmentResultsFinalComponent: the CCPm (module-level
// Conceptual Cohesion) detail body shown for a selected file. Purely
// presentational - all the data it needs comes from the file's own `data`
// object, no shared helper methods from the parent.
@Component({
  selector: 'app-ccpm-detail',
  template: `
    <div class="space-y-4">
      <!-- Primary Metrics -->
      <div class="grid grid-cols-2 gap-4">
        <div class="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
          <div class="text-xs font-semibold text-orange-600 mb-1">COHESION LEVEL</div>
          <div class="text-2xl font-bold capitalize"
               [ngClass]="{
                 'text-emerald-700': data.cohesion_level === 'very_high',
                 'text-green-700': data.cohesion_level === 'high',
                 'text-yellow-600': data.cohesion_level === 'medium',
                 'text-orange-600': data.cohesion_level === 'low',
                 'text-red-700': data.cohesion_level === 'very_low',
                 'text-gray-700': data.cohesion_level === 'non_ml_file' || data.cohesion_level === 'not_applicable'
               }">
            {{ data.cohesion_level?.replace('_', ' ') || 'N/A' }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
          <div class="text-xs font-semibold text-indigo-600 mb-1">CCPm SCORE</div>
          <div class="text-2xl font-bold text-indigo-700">
            <ng-container *ngIf="data.ccp_level !== null && data.ccp_level !== undefined; else ccpmScoreNA">
              {{ data.ccp_level }}<span class="text-sm font-normal opacity-70"> /5</span>
            </ng-container>
            <ng-template #ccpmScoreNA>N/A</ng-template>
          </div>
        </div>
      </div>

      <!-- CCP_i Formula Breakdown: single source of truth for the cohesion
           level and its 3 binary drivers (MP/MS/MPC), each paired with the
           raw detail that explains it. The qualitative label already shown
           in the header badge above is intentionally not repeated here. -->
      <div *ngIf="data.ccp_level !== null && data.ccp_level !== undefined"
           class="bg-gradient-to-r from-slate-50 to-blue-50 rounded-lg p-4 border border-slate-200">
        <div class="text-xs font-semibold text-slate-600 mb-3 uppercase tracking-wide font-mono">
          CCPm = 5 − MP − MS − 2·MPC = {{ data.ccp_level }}<span class="font-normal opacity-70">/5</span>
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div class="rounded-lg p-3 border text-center"
               [ngClass]="data.mp ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
            <div class="text-xs font-semibold text-gray-600">Multi-phase (MP)</div>
            <div class="text-lg font-bold" [ngClass]="data.mp ? 'text-red-700' : 'text-green-700'">
              {{ data.mp ? 'Yes' : 'No' }}
            </div>
            <div class="text-xs text-gray-500 mt-1">{{ data.unique_phases || 0 }} unique phase(s)</div>
          </div>
          <div class="rounded-lg p-3 border text-center"
               [ngClass]="data.ms ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
            <div class="text-xs font-semibold text-gray-600">Multi-stage (MS)</div>
            <div class="text-lg font-bold" [ngClass]="data.ms ? 'text-red-700' : 'text-green-700'">
              {{ data.ms ? 'Yes' : 'No' }}
            </div>
            <div class="text-xs text-gray-500 mt-1">{{ data.unique_stages || 0 }} unique stage(s)</div>
          </div>
          <div class="rounded-lg p-3 border text-center"
               [ngClass]="data.mpc ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'">
            <div class="text-xs font-semibold text-gray-600">Non-pipeline Code (MPC)</div>
            <div class="text-lg font-bold" [ngClass]="data.mpc ? 'text-red-700' : 'text-green-700'">
              {{ data.mpc ? 'Yes' : 'No' }}
            </div>
            <div class="text-xs text-gray-500 mt-1">{{ data.is_script_file ? 'Script module' : 'Structured module' }}</div>
          </div>
        </div>
      </div>

      <!-- NLOC: informational only per the paper, never affects ccp_level -->
      <div class="bg-gray-50 rounded-lg px-4 py-3 border border-gray-200 flex items-center justify-between">
        <div class="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Module Size (NLOC) <span class="font-normal normal-case text-gray-400">· informational, doesn't affect the level</span>
        </div>
        <div class="text-right">
          <div class="text-lg font-bold text-gray-700">{{ data.nloc || 0 }}</div>
        </div>
      </div>

      <!-- Detected Stages List -->
      <div *ngIf="data.stages_detected && data.stages_detected.length > 0"
           class="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
        <div class="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">Detected Pipeline Stages</div>
        <div class="flex flex-wrap gap-2">
          <span *ngFor="let stage of data.stages_detected"
                class="px-3 py-1 text-xs font-medium rounded-full bg-white border border-blue-300 text-blue-700">
            {{ stage.replace('_', ' ') }}
          </span>
        </div>
      </div>

      <!-- Detected Phases List -->
      <div *ngIf="data.phases_detected && data.phases_detected.length > 0"
           class="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
        <div class="text-xs font-semibold text-purple-700 mb-2 uppercase tracking-wide">Detected Pipeline Phases</div>
        <div class="flex flex-wrap gap-2">
          <span *ngFor="let phase of data.phases_detected"
                class="px-3 py-1 text-xs font-medium rounded-full bg-white border border-purple-300 text-purple-700">
            {{ phase.replace('_', ' ') }}
          </span>
        </div>
      </div>

      <!-- Non-ML Keywords Found (Warning) -->
      <div *ngIf="data.non_ml_keywords_found && data.non_ml_keywords_found.length > 0"
           class="bg-gradient-to-r from-red-50 to-orange-50 rounded-lg p-4 border border-red-200">
        <div class="flex items-start gap-3">
          <svg class="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
          </svg>
          <div class="flex-1">
            <div class="text-xs font-bold text-red-700 mb-2 uppercase tracking-wide">Non-ML Keywords Detected</div>
            <p class="text-xs text-red-800 mb-2">This module contains non-ML code, which affects cohesion:</p>
            <div class="flex flex-wrap gap-2">
              <span *ngFor="let keyword of data.non_ml_keywords_found"
                    class="px-2 py-1 text-xs font-medium rounded bg-white border border-red-300 text-red-700">
                {{ keyword }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  standalone: false
})
export class CcpmDetailComponent {
  @Input() data: any;
}
