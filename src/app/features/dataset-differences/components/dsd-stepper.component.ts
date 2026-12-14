import { Component, Input } from "@angular/core";
import { DsdStep, DsdStepState } from "../models/dataset-differences.models";

/**
 * Steps of the page (Upload versions -> Compare -> Results), with the look of
 * the stepper of Code Assessment: green circle with a check when done, blue
 * (with a pulse) for the current step, grey for the pending ones, and lines
 * joining them. The page decides the state of each step.
 */
@Component({
  selector: "app-dsd-stepper",
  template: `
    <div class="w-full py-6 px-4 border-b border-gray-200" style="background: linear-gradient(to bottom, #f8fafc 0%, #ffffff 100%);">
      <div class="max-w-3xl mx-auto">
        <ol class="flex items-center justify-between" aria-label="Progress">
          <ng-container *ngFor="let step of steps; let i = index; let last = last">
            <li class="flex flex-col items-center relative"
                [attr.aria-current]="stateOf(i) === 'current' ? 'step' : null">
              <div
                class="w-14 h-14 rounded-full flex items-center justify-center font-bold text-base transition-all duration-300 relative"
                [ngClass]="{
                  'bg-gradient-to-br text-white': stateOf(i) !== 'pending',
                  'from-blue-500 to-blue-700 shadow-xl shadow-blue-500/50 scale-110': stateOf(i) === 'current',
                  'from-green-400 to-green-600 shadow-lg shadow-green-500/30': stateOf(i) === 'done',
                  'bg-white border-2 border-gray-300 text-gray-400': stateOf(i) === 'pending'
                }">
                <span *ngIf="stateOf(i) === 'current'"
                      class="absolute inset-0 rounded-full bg-blue-500 animate-ping opacity-20"></span>
                <span *ngIf="stateOf(i) !== 'done'" class="relative z-10">{{ step.number }}</span>
                <svg *ngIf="stateOf(i) === 'done'"
                     class="w-7 h-7 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>
                </svg>
              </div>
              <span
                class="text-xs font-semibold text-center mt-3 transition-all duration-300 max-w-[96px]"
                [ngClass]="{
                  'text-blue-700 scale-105': stateOf(i) === 'current',
                  'text-green-600': stateOf(i) === 'done',
                  'text-gray-400': stateOf(i) === 'pending'
                }">
                {{ step.label }}
              </span>
            </li>

            <li *ngIf="!last" aria-hidden="true"
                class="flex-1 h-1 mx-3 -mt-6 rounded-full transition-all duration-500 relative overflow-hidden"
                [ngClass]="stateOf(i) === 'done' ? 'bg-gradient-to-r from-blue-500 to-blue-600' : 'bg-gray-200'">
              <div *ngIf="stateOf(i) === 'done'"
                   class="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-40 dsd-shimmer">
              </div>
            </li>
          </ng-container>
        </ol>
      </div>
    </div>
  `,
  styles: [`
    @keyframes dsd-shimmer {
      0% { transform: translateX(-100%); }
      100% { transform: translateX(100%); }
    }
    .dsd-shimmer {
      animation: dsd-shimmer 2s infinite;
    }
  `],
  standalone: false,
})
export class DsdStepperComponent {
  @Input() steps: DsdStep[] = [];
  /** State of each step, in the same order as `steps`. */
  @Input() states: DsdStepState[] = [];

  stateOf(index: number): DsdStepState {
    return this.states[index] || "pending";
  }
}
