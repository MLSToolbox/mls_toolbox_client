import { Component, Input, Output, EventEmitter } from '@angular/core';
import { formatUnitScore } from '../utils/score-format.util';

// Extracted out of AssessmentResultsFinalComponent: the SCPm (module-level
// Structural Cohesion) detail body shown for a selected file. The legacy
// comparison modal itself stays owned by the parent (it's shared page
// state, not per-card), so opening it is an @Output event instead.
@Component({
  selector: 'app-scpm-detail',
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
                 'text-gray-700': data.cohesion_level === 'not_applicable'
               }">
            {{ data.cohesion_level?.replace('_', ' ') || 'N/A' }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
          <div class="text-xs font-semibold text-indigo-600 mb-1">SCPm SCORE</div>
          <div class="text-2xl font-bold text-indigo-700">
            <ng-container *ngIf="data.scpm !== null && data.scpm !== undefined; else scpmScoreNA">
              {{ formatUnitScore(data.scpm) }}<span class="text-sm font-normal opacity-70"> /1</span>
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
      <div *ngIf="data.legacy" class="flex justify-end">
        <button
          (click)="compareRequested.emit(data)"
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
            {{ data.n_methods || 0 }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-4 border border-teal-200">
          <div class="text-xs font-semibold text-teal-600 mb-1">POSSIBLE PAIRS</div>
          <div class="text-2xl font-bold text-teal-700">
            {{ data.n_possible_pairs || 0 }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
          <div class="text-xs font-semibold text-green-600 mb-1">CONNECTED PAIRS</div>
          <div class="text-2xl font-bold text-green-700">
            {{ data.n_shared_pairs || 0 }}
          </div>
          <div class="text-xs text-green-600 mt-1">
            {{ data.n_possible_pairs > 0
               ? ((data.n_shared_pairs / data.n_possible_pairs) * 100).toFixed(0) + '%'
               : '0%' }} connected
          </div>
        </div>

        <div class="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
          <div class="text-xs font-semibold text-purple-600 mb-1">COMPONENTS</div>
          <div class="text-2xl font-bold text-purple-700">
            {{ data.n_components || 0 }}
          </div>
          <div class="text-xs text-purple-600 mt-1">Structural groups</div>
        </div>
      </div>

      <!-- SCPM Formula Breakdown: the union-of-5-relations ratio, with the
           5 values that build the union (below, in formula order) and the
           resulting ratio for this module plugged in. -->
      <div *ngIf="data.scpm !== null && data.scpm !== undefined"
           class="bg-gradient-to-r from-slate-50 to-blue-50 rounded-lg p-4 border border-slate-200">
        <div class="text-xs font-semibold text-slate-600 uppercase tracking-wide font-mono">
          SCPm = |Mv ∪ Mf ∪ Ml ∪ Mc ∪ Md| / (n·(n−1)/2) = {{ data.n_shared_pairs || 0 }} / {{ data.n_possible_pairs || 0 }} = {{ data.scpm.toFixed(2) }}<span class="font-normal opacity-70">/1</span>
        </div>
      </div>

      <!-- Breakdown Metrics: connected pairs contributed by each relation
           type (after that type's own transitive closure - see SCPM
           formula note above). A pair can appear in more than one type's
           count, since the final score is the union across all 5. Shown
           first (right under the formula) since these pair counts are
           what the SCPM result is actually built from. -->
      <div *ngIf="data.breakdown" class="grid grid-cols-5 gap-4">
        <div class="bg-gradient-to-br from-violet-50 to-violet-100 rounded-lg p-4 border border-violet-200">
          <div class="text-xs font-semibold text-violet-600 mb-1">PAIRS VIA VARIABLES (MV)</div>
          <div class="text-2xl font-bold text-violet-700">
            {{ data.breakdown.pairs_via_variables || 0 }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-rose-50 to-rose-100 rounded-lg p-4 border border-rose-200">
          <div class="text-xs font-semibold text-rose-600 mb-1">PAIRS VIA FILES (MF)</div>
          <div class="text-2xl font-bold text-rose-700">
            {{ data.breakdown.pairs_via_files || 0 }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-4 border border-teal-200">
          <div class="text-xs font-semibold text-teal-600 mb-1">PAIRS VIA LIBRARY CALLS (ML)</div>
          <div class="text-2xl font-bold text-teal-700">
            {{ data.breakdown.pairs_via_library_calls || 0 }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg p-4 border border-pink-200">
          <div class="text-xs font-semibold text-pink-600 mb-1">PAIRS VIA CONFIG (MC)</div>
          <div class="text-2xl font-bold text-pink-700">
            {{ data.breakdown.pairs_via_config || 0 }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
          <div class="text-xs font-semibold text-indigo-600 mb-1">PAIRS VIA DATA COLUMNS (MD)</div>
          <div class="text-2xl font-bold text-indigo-700">
            {{ data.breakdown.pairs_via_data_columns || 0 }}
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
            {{ data.shared_variable_count || 0 }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-rose-50 to-rose-100 rounded-lg p-4 border border-rose-200">
          <div class="text-xs font-semibold text-rose-600 mb-1">SHARED FILES</div>
          <div class="text-2xl font-bold text-rose-700">
            {{ data.shared_file_count || 0 }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-4 border border-teal-200">
          <div class="text-xs font-semibold text-teal-600 mb-1">SHARED ML LIBRARY CALLS</div>
          <div class="text-2xl font-bold text-teal-700">
            {{ data.shared_library_call_count || 0 }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg p-4 border border-pink-200">
          <div class="text-xs font-semibold text-pink-600 mb-1">SHARED CONFIG KEYS</div>
          <div class="text-2xl font-bold text-pink-700">
            {{ data.shared_config_key_count || 0 }}
          </div>
        </div>

        <div class="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
          <div class="text-xs font-semibold text-indigo-600 mb-1">SHARED DATA COLUMNS</div>
          <div class="text-2xl font-bold text-indigo-700">
            {{ data.shared_data_column_count || 0 }}
          </div>
        </div>
      </div>

      <!-- Disconnected Methods Warning -->
      <div *ngIf="data.disconnected_methods && data.disconnected_methods.length > 0"
           class="bg-gradient-to-r from-red-50 to-orange-50 rounded-lg p-4 border border-red-200">
        <div class="flex items-start gap-3">
          <svg class="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
          </svg>
          <div class="flex-1">
            <div class="text-xs font-bold text-red-700 mb-2 uppercase tracking-wide">Disconnected Methods ({{ data.n_disconnected_methods }})</div>
            <p class="text-xs text-red-800 mb-2">These methods don't share variables, files, ML library calls, configuration keys, or data columns with others:</p>
            <div class="flex flex-wrap gap-2">
              <span *ngFor="let method of data.disconnected_methods"
                    class="px-2 py-1 text-xs font-mono rounded bg-white border border-red-300 text-red-700">
                {{ method }}()
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Shared Variables List -->
      <div *ngIf="data.shared_vars && data.shared_vars.length > 0"
           class="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border border-green-200">
        <div class="text-xs font-semibold text-green-700 mb-2 uppercase tracking-wide">Shared Variables</div>
        <div class="flex flex-wrap gap-2">
          <span *ngFor="let variable of data.shared_vars"
                class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-green-300 text-green-700">
            {{ variable }}
          </span>
        </div>
      </div>

      <!-- Shared Files List -->
      <div *ngIf="data.shared_files && data.shared_files.length > 0"
           class="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg p-4 border border-blue-200">
        <div class="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">Shared Files</div>
        <div class="flex flex-wrap gap-2">
          <span *ngFor="let file of data.shared_files"
                class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-blue-300 text-blue-700">
            {{ file }}
          </span>
        </div>
      </div>

      <!-- Shared ML Library Calls List -->
      <div *ngIf="data.shared_library_calls && data.shared_library_calls.length > 0"
           class="bg-gradient-to-r from-cyan-50 to-teal-50 rounded-lg p-4 border border-cyan-200">
        <div class="text-xs font-semibold text-cyan-700 mb-2 uppercase tracking-wide">Shared ML Library Calls</div>
        <div class="flex flex-wrap gap-2">
          <span *ngFor="let call of data.shared_library_calls"
                class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-cyan-300 text-cyan-700">
            {{ call }}
          </span>
        </div>
      </div>

      <!-- Shared Configuration Keys List -->
      <div *ngIf="data.shared_config_keys && data.shared_config_keys.length > 0"
           class="bg-gradient-to-r from-fuchsia-50 to-pink-50 rounded-lg p-4 border border-fuchsia-200">
        <div class="text-xs font-semibold text-fuchsia-700 mb-2 uppercase tracking-wide">Shared Configuration Keys</div>
        <div class="flex flex-wrap gap-2">
          <span *ngFor="let key of data.shared_config_keys"
                class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-fuchsia-300 text-fuchsia-700">
            {{ key }}
          </span>
        </div>
      </div>

      <!-- Shared Data Columns List -->
      <div *ngIf="data.shared_data_columns && data.shared_data_columns.length > 0"
           class="bg-gradient-to-r from-sky-50 to-indigo-50 rounded-lg p-4 border border-sky-200">
        <div class="text-xs font-semibold text-sky-700 mb-2 uppercase tracking-wide">Shared Data Columns</div>
        <div class="flex flex-wrap gap-2">
          <span *ngFor="let col of data.shared_data_columns"
                class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-sky-300 text-sky-700">
            {{ col }}
          </span>
        </div>
      </div>

      <!-- Shared Pairs List -->
      <div *ngIf="data.shared_pairs && data.shared_pairs.length > 0"
           class="bg-gray-50 rounded-lg p-4 border border-gray-200">
        <div class="text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">Connected Method Pairs</div>
        <div class="flex flex-wrap gap-2">
          <span *ngFor="let pair of data.shared_pairs; let i = index"
                class="px-3 py-1 text-xs font-mono rounded-full bg-white border border-gray-300 text-gray-700">
            {{ pair[0] }}() ↔ {{ pair[1] }}()
            <ng-container *ngIf="data.shared_pairs_relations?.[i]?.length">
              (<ng-container *ngFor="let rel of data.shared_pairs_relations[i]; let last = last"><span [ngClass]="relationColorClass(rel)">{{ rel }}</span>{{ last ? '' : ', ' }}</ng-container>)
            </ng-container>
          </span>
        </div>
      </div>
    </div>
  `,
  standalone: false
})
export class ScpmDetailComponent {
  @Input() data: any;
  @Output() compareRequested = new EventEmitter<any>();

  readonly formatUnitScore = formatUnitScore;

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
}
