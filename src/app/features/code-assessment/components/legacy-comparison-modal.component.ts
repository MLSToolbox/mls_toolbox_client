import { Component, Input, Output, EventEmitter } from '@angular/core';

// Extracted out of AssessmentResultsFinalComponent: shows the legacy
// (pre-rework, direct-pairs-only) SCPm result for a module side by side
// with the current LCC+_ML-based result, for the "Compare SCPm with
// LCCml" button. Rendered via *ngIf on the host tag, so this component's
// own template doesn't need to re-check that `data` is present.
@Component({
  selector: 'app-legacy-comparison-modal',
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
         (click)="closed.emit()">
      <div class="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto" (click)="$event.stopPropagation()">
        <div class="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-xl">
          <div>
            <h3 class="text-lg font-bold text-gray-900">SCPm: Previous vs Current Version</h3>
            <p class="text-xs text-gray-500 mt-0.5">Same module, both algorithms. The current (right) column is what's reported in this result.</p>
          </div>
          <button (click)="closed.emit()" class="text-gray-400 hover:text-gray-600 p-1">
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
                {{ data.legacy.scpm !== null ? data.legacy.scpm.toFixed(2) : 'N/A' }}
              </div>
              <div class="text-xs text-gray-500 capitalize mt-1">{{ data.legacy.cohesion_level?.replace('_', ' ') }}</div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <div class="text-xs text-gray-500">Connected Pairs</div>
                <div class="text-sm font-bold text-gray-800">{{ data.legacy.n_shared_pairs }} / {{ data.legacy.n_possible_pairs }}</div>
              </div>
              <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <div class="text-xs text-gray-500">Components</div>
                <div class="text-sm font-bold text-gray-800">{{ data.legacy.n_components }}</div>
              </div>
              <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <div class="text-xs text-gray-500">Shared variables</div>
                <div class="text-sm font-bold text-gray-800">{{ data.legacy.shared_variable_count }}</div>
              </div>
              <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <div class="text-xs text-gray-500">Shared files</div>
                <div class="text-sm font-bold text-gray-800">{{ data.legacy.shared_file_count }}</div>
              </div>
            </div>
            <div class="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <div class="text-xs text-gray-500">Predominant shared type</div>
              <div class="text-sm font-bold text-gray-800 capitalize">{{ data.legacy.shared_type?.replace('_', ' ') || 'None' }}</div>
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
                {{ data.scpm !== null ? data.scpm.toFixed(2) : 'N/A' }}
              </div>
              <div class="text-xs text-indigo-500 capitalize mt-1">{{ data.cohesion_level?.replace('_', ' ') }}</div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Connected Pairs</div>
                <div class="text-sm font-bold text-indigo-800">{{ data.n_shared_pairs }} / {{ data.n_possible_pairs }}</div>
              </div>
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Components</div>
                <div class="text-sm font-bold text-indigo-800">{{ data.n_components }}</div>
              </div>
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Shared variables</div>
                <div class="text-sm font-bold text-indigo-800">{{ data.shared_variable_count }}</div>
              </div>
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Shared files</div>
                <div class="text-sm font-bold text-indigo-800">{{ data.shared_file_count }}</div>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Shared ML library calls</div>
                <div class="text-sm font-bold text-indigo-800">{{ data.shared_library_call_count }}</div>
              </div>
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
                <div class="text-xs text-indigo-500">Shared config keys</div>
                <div class="text-sm font-bold text-indigo-800">{{ data.shared_config_key_count }}</div>
              </div>
              <div class="bg-indigo-50 rounded-lg p-3 border border-indigo-200 col-span-2">
                <div class="text-xs text-indigo-500">Shared data columns</div>
                <div class="text-sm font-bold text-indigo-800">{{ data.shared_data_column_count }}</div>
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
export class LegacyComparisonModalComponent {
  @Input() data: any = null;
  @Output() closed = new EventEmitter<void>();
}
