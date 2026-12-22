import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  ViewChild,
} from "@angular/core";

/**
 * Length from which a text is shown clamped before it can be measured (for
 * example, before the first layout or without ResizeObserver).
 */
export const LONG_TEXT_CHARS = 180;

/** One ResizeObserver for every text of the page (the table can have many cells). */
const onResize = new WeakMap<Element, () => void>();
let sharedObserver: ResizeObserver | null = null;

function resizeObserver(): ResizeObserver | null {
  if (typeof ResizeObserver === "undefined") {
    return null;
  }
  if (!sharedObserver) {
    sharedObserver = new ResizeObserver((entries) => entries.forEach((entry) => onResize.get(entry.target)?.()));
  }
  return sharedObserver;
}

let nextId = 0;

/**
 * A text that is clamped to 3 lines when it takes more, with a small
 * "Show more" / "Show less" button. The whole text is always in the DOM
 * (search in the page and copy work); only its height is limited. The state
 * is per text: opening one does not open the others.
 */
@Component({
  selector: "app-dsd-expandable-text",
  template: `
    <span class="block" [ngClass]="boxClass">
      <!-- line-clamp-3 sets display: -webkit-box, so "block" only when open -->
      <span #text [id]="textId" class="break-words" [class.line-clamp-3]="!expanded" [class.block]="expanded" [ngClass]="textClass">{{ value }}</span>
    </span>
    <button
      *ngIf="clampable"
      type="button"
      (click)="expanded = !expanded"
      [attr.aria-expanded]="expanded"
      [attr.aria-controls]="textId"
      class="mt-1 font-sans text-xs font-medium text-blue-700 hover:text-blue-900 hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
      {{ expanded ? 'Show less' : 'Show more' }}
    </button>
  `,
  host: { class: "block min-w-0" },
  standalone: false,
})
export class DsdExpandableTextComponent implements OnChanges, AfterViewInit, OnDestroy {
  @Input() text: string | null | undefined = "";
  /** Classes of the box around the text (background, padding, rounded corners). */
  @Input() boxClass = "";
  /** Classes of the text itself (font, colour, wrapping). */
  @Input() textClass = "";

  @ViewChild("text") private textRef?: ElementRef<HTMLElement>;

  readonly textId = `dsd-text-${nextId++}`;
  value = "";
  expanded = false;
  /** True when the text does not fit in 3 lines (then the button is shown). */
  clampable = false;

  constructor(private zone: NgZone) {}

  ngOnChanges(): void {
    this.value = this.text ?? "";
    this.expanded = false;
    this.clampable = this.value.length > LONG_TEXT_CHARS;
    // measure again once the new text is in the DOM
    Promise.resolve().then(() => this.measure());
  }

  ngAfterViewInit(): void {
    const element = this.textRef?.nativeElement;
    const observer = resizeObserver();
    if (element && observer) {
      onResize.set(element, () => this.measure());
      observer.observe(element);
    }
  }

  ngOnDestroy(): void {
    const element = this.textRef?.nativeElement;
    if (element) {
      onResize.delete(element);
      sharedObserver?.unobserve(element);
    }
  }

  /** While clamped, the text overflows its 3 lines when it is taller than its box. */
  private measure(): void {
    const element = this.textRef?.nativeElement;
    if (!element || this.expanded || !element.isConnected || element.clientHeight === 0) {
      return;
    }
    const overflows = element.scrollHeight > element.clientHeight + 1;
    if (overflows !== this.clampable) {
      this.zone.run(() => (this.clampable = overflows));
    }
  }
}
