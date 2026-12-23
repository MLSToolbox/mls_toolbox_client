import { Component, Input, Output, EventEmitter } from '@angular/core';

// Shared backdrop/centering/click-outside-to-close plumbing for this
// feature's modals (legacy comparison, confirm pipeline stages, confirm
// new assessment) - previously hand-rolled identically in each of them.
// Each caller still owns its own header/body/footer markup via content
// projection; `cardClass` controls the card's own width/rounding/shadow
// since that's the one thing that genuinely varies between them.
@Component({
  selector: 'app-modal-shell',
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
         (click)="closed.emit()">
      <div [ngClass]="cardClass" (click)="$event.stopPropagation()">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  standalone: false
})
export class ModalShellComponent {
  @Input() cardClass = 'bg-white rounded-lg shadow-xl max-w-md w-full';
  @Output() closed = new EventEmitter<void>();
}
