import { Component, EventEmitter, Input, Output } from "@angular/core";
import { DsdSelectedVersion } from "../models/dataset-differences.models";

/**
 * One version of the dataset: a .zip chosen by drag and drop or with the file
 * picker, plus an optional name (by default, the zip name without .zip).
 */
@Component({
  selector: "app-dsd-zip-dropzone",
  template: `
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-6 h-full flex flex-col">
      <div class="flex items-center gap-3 mb-4">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold"
             style="background-color: rgb(0, 32, 96);">{{ letter }}</div>
        <div>
          <h3 class="text-lg font-bold" style="color: rgb(0, 32, 96);">{{ label }}</h3>
          <p class="text-xs text-gray-500">{{ hint }}</p>
        </div>
      </div>

      <!-- Drop zone -->
      <div
        class="border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 flex-1 flex flex-col items-center justify-center"
        [ngClass]="{
          'border-gray-300 bg-white hover:border-blue-400 hover:bg-blue-50/50 cursor-pointer': !isDragging && !value.file && !disabled,
          'border-blue-500 bg-blue-50': isDragging && !disabled,
          'border-green-500 bg-green-50': value.file && !isDragging,
          'cursor-pointer': value.file && !disabled,
          'opacity-60 cursor-not-allowed': disabled
        }"
        (click)="!disabled && fileInput.click()"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)">

        <svg *ngIf="!value.file" class="w-12 h-12 text-blue-600 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
        </svg>
        <svg *ngIf="value.file" class="w-12 h-12 text-green-500 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>

        <ng-container *ngIf="!value.file">
          <p class="text-sm font-medium text-gray-700 mb-1">Drag your .zip file here or click to select</p>
          <p class="text-xs text-gray-500">ZIP files only</p>
        </ng-container>
        <ng-container *ngIf="value.file">
          <p class="text-sm font-medium text-green-700 break-all mb-1">{{ value.file.name }}</p>
          <p class="text-xs text-gray-600">{{ readableSize(value.file.size) }} &middot; click to choose another</p>
        </ng-container>

        <input
          #fileInput
          type="file"
          accept=".zip,application/zip,application/x-zip-compressed"
          class="hidden"
          [disabled]="disabled"
          (change)="onFileSelected($event)">
      </div>

      <p *ngIf="localError" class="mt-3 text-sm text-red-700">{{ localError }}</p>

      <!-- Optional name -->
      <label class="block text-sm font-medium text-gray-700 mt-4 mb-1" [attr.for]="inputId">
        Name <span class="text-gray-400 font-normal">(optional)</span>
      </label>
      <input
        type="text"
        class="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
        [id]="inputId"
        maxlength="100"
        [disabled]="disabled"
        [placeholder]="defaultName() || 'Name of the zip without .zip'"
        [ngModel]="value.name"
        (ngModelChange)="onNameChange($event)">

      <div *ngIf="value.file && !disabled" class="mt-3 flex justify-end">
        <button
          type="button"
          (click)="clear()"
          class="text-sm text-gray-500 hover:text-red-600 transition-colors flex items-center gap-1">
          <i class="pi pi-times text-xs"></i> Remove
        </button>
      </div>
    </div>
  `,
  standalone: false,
})
export class DsdZipDropzoneComponent {
  @Input() letter = "A";
  @Input() label = "";
  @Input() hint = "";
  @Input() inputId = "dsd-name";
  @Input() disabled = false;
  @Input() value: DsdSelectedVersion = { file: null, name: "" };
  @Output() valueChange = new EventEmitter<DsdSelectedVersion>();

  isDragging = false;
  localError: string | null = null;

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.handleFile(input.files[0]);
    }
    // Allow choosing the same file again.
    input.value = "";
  }

  onDragOver(event: DragEvent): void {
    if (this.disabled) return;
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    if (this.disabled) return;
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  onDrop(event: DragEvent): void {
    if (this.disabled) return;
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
    if (event.dataTransfer?.files && event.dataTransfer.files[0]) {
      this.handleFile(event.dataTransfer.files[0]);
    }
  }

  onNameChange(name: string): void {
    this.valueChange.emit({ ...this.value, name });
  }

  clear(): void {
    this.localError = null;
    this.valueChange.emit({ file: null, name: "" });
  }

  /** Name the service will use when the field is empty. */
  defaultName(): string {
    return this.value.file ? this.value.file.name.replace(/\.zip$/i, "") : "";
  }

  readableSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const units = ["KB", "MB", "GB"];
    let size = bytes / 1024;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
      size /= 1024;
      unit++;
    }
    return `${Math.round(size * 10) / 10} ${units[unit]}`;
  }

  private handleFile(file: File): void {
    if (!file.name.toLowerCase().endsWith(".zip")) {
      this.localError = "Please choose a .zip file.";
      return;
    }
    this.localError = null;
    // The name defaults to the zip name; a name typed by the user is kept.
    const previousDefault = this.defaultName();
    const keepName = !!this.value.name && this.value.name !== previousDefault;
    this.valueChange.emit({
      file,
      name: keepName ? this.value.name : file.name.replace(/\.zip$/i, ""),
    });
  }
}
