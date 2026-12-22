import { Component, Input } from "@angular/core";
import { DsdStep, DsdStepState } from "../models/dataset-differences.models";

/**
 * Steps of the page (Upload versions -> Compare -> Results), with the look of
 * the stepper of the Code Assessment page: one continuous track that fills up
 * to the current step, navy circle (with a pulse) for the current step, green
 * with a check when done, white for the pending ones, and the labels below.
 * That stepper is written inside its page, so it cannot be reused. The band
 * around it belongs to the page, which also decides the state of each step.
 */
@Component({
  selector: "app-dsd-stepper",
  template: `
    <!-- Narrower from lg to xl: the name of the tool is on the left of the band -->
    <div class="relative max-w-4xl lg:max-w-xl xl:max-w-4xl mx-auto">
      <!-- The columns are equal and each circle is centred in its own, so the track goes from the centre of the first
           circle to the centre of the last one -->
      <div class="absolute top-6 h-1 bg-gray-200 rounded-full" [style.left.%]="trackInset" [style.right.%]="trackInset"></div>
      <div class="absolute top-6 h-1 rounded-full transition-all duration-700 ease-out"
           style="background: linear-gradient(90deg, rgb(0, 32, 96), rgb(0, 71, 171));"
           [style.left.%]="trackInset" [style.width.%]="progressWidth"></div>

      <ol class="relative flex list-none m-0 p-0" aria-label="Progress">
        <li *ngFor="let step of steps; let i = index" class="flex-1 basis-0 flex flex-col items-center"
            [attr.aria-current]="stateOf(i) === 'current' ? 'step' : null">
          <div
            class="w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 relative"
            [ngClass]="{
              'text-white': stateOf(i) !== 'pending',
              'scale-110 shadow-xl': stateOf(i) === 'current',
              'bg-gradient-to-br from-green-400 to-green-600 shadow-lg shadow-green-500/30': stateOf(i) === 'done',
              'bg-white border-2 border-gray-300 text-gray-400': stateOf(i) === 'pending'
            }"
            [style.background]="stateOf(i) === 'current' ? 'linear-gradient(135deg, rgb(0, 32, 96) 0%, rgb(0, 71, 171) 100%)' : null">
            <span *ngIf="stateOf(i) === 'current'"
                  class="absolute inset-0 rounded-full animate-ping opacity-20" style="background: rgb(0, 32, 96);"></span>
            <span *ngIf="stateOf(i) !== 'done'" class="relative z-10">{{ step.number }}</span>
            <svg *ngIf="stateOf(i) === 'done'"
                 class="w-6 h-6 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="3" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <span
            class="text-xs font-semibold text-center mt-2 transition-all duration-300 max-w-[80px]"
            [ngClass]="{
              'scale-105': stateOf(i) === 'current',
              'text-green-600': stateOf(i) === 'done',
              'text-gray-400': stateOf(i) === 'pending'
            }"
            [style.color]="stateOf(i) === 'current' ? 'rgb(0, 32, 96)' : null">
            {{ step.label }}
          </span>
        </li>
      </ol>
    </div>
  `,
  standalone: false,
})
export class DsdStepperComponent {
  @Input() steps: DsdStep[] = [];
  /** State of each step, in the same order as `steps`. */
  @Input() states: DsdStepState[] = [];

  /** Distance (%) from each side to the centre of the first and last circles: half a column. */
  get trackInset(): number {
    return this.steps.length ? 50 / this.steps.length : 0;
  }

  /** Width (%) of the filled part of the track: up to the centre of the current circle. */
  get progressWidth(): number {
    return this.steps.length ? (Math.max(0, this.states.indexOf("current")) * 100) / this.steps.length : 0;
  }

  stateOf(index: number): DsdStepState {
    return this.states[index] || "pending";
  }
}
