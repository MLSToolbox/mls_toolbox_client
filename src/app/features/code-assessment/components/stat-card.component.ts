import { Component, Input } from '@angular/core';

export type StatCardColor =
  | 'blue' | 'teal' | 'green' | 'purple' | 'indigo' | 'violet' | 'rose' | 'pink';

interface StatCardPalette {
  container: string;
  label: string;
  value: string;
}

// Shared "label + big number" stat tile repeated ~20 times across the
// CCPm/CCPp/SCPm detail cards, with only the color and label text
// actually varying. The Tailwind classes below are spelled out in full
// (not built from `color` at runtime), so the build's content scanner
// can still find and keep them - a runtime-concatenated class name like
// `text-${color}-600` would silently get purged in production.
const PALETTE: Record<StatCardColor, StatCardPalette> = {
  blue: { container: 'bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200', label: 'text-blue-600', value: 'text-blue-700' },
  teal: { container: 'bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-4 border border-teal-200', label: 'text-teal-600', value: 'text-teal-700' },
  green: { container: 'bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200', label: 'text-green-600', value: 'text-green-700' },
  purple: { container: 'bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200', label: 'text-purple-600', value: 'text-purple-700' },
  indigo: { container: 'bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200', label: 'text-indigo-600', value: 'text-indigo-700' },
  violet: { container: 'bg-gradient-to-br from-violet-50 to-violet-100 rounded-lg p-4 border border-violet-200', label: 'text-violet-600', value: 'text-violet-700' },
  rose: { container: 'bg-gradient-to-br from-rose-50 to-rose-100 rounded-lg p-4 border border-rose-200', label: 'text-rose-600', value: 'text-rose-700' },
  pink: { container: 'bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg p-4 border border-pink-200', label: 'text-pink-600', value: 'text-pink-700' },
};

@Component({
  selector: 'app-stat-card',
  template: `
    <div [class]="palette.container">
      <div class="text-xs font-semibold mb-1" [class]="palette.label">{{ label }}</div>
      <div class="text-2xl font-bold" [class]="palette.value">
        <ng-content></ng-content>
      </div>
      <ng-content select="[statSubtitle]"></ng-content>
    </div>
  `,
  standalone: false
})
export class StatCardComponent {
  @Input() color: StatCardColor = 'blue';
  @Input() label = '';

  get palette(): StatCardPalette {
    return PALETTE[this.color];
  }
}
