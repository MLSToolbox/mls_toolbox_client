import { Component, Input } from '@angular/core';
import { DetailedMessage } from '../services/file-metrics-aggregator.service';

// Extracted out of AssessmentResultsFinalComponent: the severity-colored
// diagnosis/recommendation cards shown per rule-evaluator message. Pure
// presentational - the parent decides which metrics get this list at
// all (SCPm has no rule-based messages).
@Component({
  selector: 'app-detailed-messages',
  template: `
    <div class="space-y-4">
      <div *ngFor="let detailedMsg of messages"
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
  `,
  standalone: false
})
export class DetailedMessagesComponent {
  @Input() messages: DetailedMessage[] = [];
}
