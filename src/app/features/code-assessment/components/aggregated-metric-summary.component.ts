import { Component, Input } from '@angular/core';
import { FileMetricsAggregatorService } from '../services/file-metrics-aggregator.service';

// Extracted out of AssessmentResultsFinalComponent: the summary shown
// when a directory has no package-level analyzer result of its own, so
// it bubbles up an aggregate of the file-level results found underneath
// it instead of "no metrics data".
@Component({
  selector: 'app-aggregated-metric-summary',
  template: `
    <div class="space-y-4">
      <div class="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
        <div class="text-xs font-semibold text-blue-700 mb-1 uppercase tracking-wide">
          No package-level {{ metricLabel }} result for this folder
        </div>
        <p class="text-sm text-blue-900">
          Showing an aggregate of the {{ data.file_count }} {{ data.unit_label }}(s) found underneath it.
        </p>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div class="rounded-lg p-3 border bg-indigo-50 border-indigo-200 text-center">
          <div class="text-xs font-semibold text-indigo-600 capitalize">Analyzed</div>
          <div class="text-xl font-bold text-indigo-800">{{ data.analyzed_count }}</div>
        </div>
        <div class="rounded-lg p-3 border bg-gray-50 border-gray-200 text-center">
          <div class="text-xs font-semibold text-gray-600 capitalize">Not Applicable</div>
          <div class="text-xl font-bold text-gray-800">{{ data.not_applicable_count }}</div>
        </div>
        <div *ngFor="let entry of getCohesionCountEntries(data.cohesion_counts)"
             class="rounded-lg p-3 border bg-gray-50 border-gray-200 text-center">
          <div class="text-xs font-semibold text-gray-600 capitalize">{{ entry.label.replace('_', ' ').replace('file', 'module') }}</div>
          <div class="text-xl font-bold text-gray-800">{{ entry.count }}</div>
        </div>
      </div>
      <div class="overflow-x-auto rounded-lg border border-gray-200">
        <table class="min-w-full text-xs">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-3 py-2 text-left font-semibold text-gray-600 capitalize">{{ data.unit_label }}</th>
              <th class="px-3 py-2 text-left font-semibold text-gray-600">Cohesion Level</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let file of data.files" class="border-t border-gray-100">
              <td class="px-3 py-2 font-mono text-gray-700">{{ file.path }}</td>
              <td class="px-3 py-2 text-gray-700 capitalize">{{ (file.cohesion_level || 'N/A').replace('_', ' ').replace('file', 'module') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  standalone: false
})
export class AggregatedMetricSummaryComponent {
  @Input() data: any;
  @Input() metricLabel = '';

  getCohesionCountEntries(counts: Record<string, number> | undefined): Array<{ label: string; count: number }> {
    if (!counts) return [];
    return Object.entries(counts)
      .filter(([label]) => !FileMetricsAggregatorService.NOT_APPLICABLE_LEVELS.has(label))
      .map(([label, count]) => ({ label, count }));
  }
}
