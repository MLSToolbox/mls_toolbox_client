import { Component, Input } from "@angular/core";
import { DsdStep, DsdStepState } from "../models/dataset-differences.models";

/**
 * Steps of the page (Upload versions -> Compare -> Results), with the colours
 * of the stepper of Code Assessment: green circle with a check when done, blue
 * (with a pulse) for the current step, grey for the pending ones, and lines
 * joining them. Compact, without a background of its own: it goes inside the
 * header of the page. From lg the label is next to the circle; below lg, under
 * it. The page decides the state of each step.
 */
@Component({
  selector: "app-dsd-stepper",
  template: `
    <ol class="max-w-3xl mx-auto flex items-center justify-between lg:gap-3" aria-label="Progress">
      <ng-container *ngFor="let step of steps; let i = index; let last = last">
        <li class="flex flex-col lg:flex-row items-center gap-2"
            [attr.aria-current]="stateOf(i) === 'current' ? 'step' : null">
          <div
            class="w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 relative"
            [ngClass]="{
              'bg-gradient-to-br text-white': stateOf(i) !== 'pending',
              'from-blue-500 to-blue-700 shadow-md shadow-blue-500/50': stateOf(i) === 'current',
              'from-green-400 to-green-600 shadow-md shadow-green-500/30': stateOf(i) === 'done',
              'bg-white border-2 border-gray-300 text-gray-400': stateOf(i) === 'pending'
            }">
            <span *ngIf="stateOf(i) === 'current'"
                  class="absolute inset-0 rounded-full bg-blue-500 animate-ping opacity-20"></span>
            <span *ngIf="stateOf(i) !== 'done'" class="relative z-10">{{ step.number }}</span>
            <svg *ngIf="stateOf(i) === 'done'"
                 class="w-5 h-5 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <span
            class="text-xs lg:text-sm font-semibold text-center whitespace-nowrap transition-all duration-300"
            [ngClass]="{
              'text-blue-700': stateOf(i) === 'current',
              'text-green-600': stateOf(i) === 'done',
              'text-gray-400': stateOf(i) === 'pending'
            }">
            {{ step.label }}
          </span>
        </li>

        <!-- Below lg the line is raised to the height of the circles (the labels are under them) -->
        <li *ngIf="!last" aria-hidden="true"
            class="flex-1 lg:flex-none lg:w-10 h-1 mx-3 lg:mx-0 -mt-6 lg:mt-0 rounded-full transition-all duration-500 relative overflow-hidden"
            [ngClass]="stateOf(i) === 'done' ? 'bg-gradient-to-r from-blue-500 to-blue-600' : 'bg-gray-200'">
          <div *ngIf="stateOf(i) === 'done'"
               class="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-40 dsd-shimmer">
          </div>
        </li>
      </ng-container>
    </ol>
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
