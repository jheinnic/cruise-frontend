import {Directive, ElementRef, EventEmitter, NgZone, OnDestroy, OnInit, Output} from '@angular/core';

// TypeScript 3.1's DOM library predates ResizeObserver, so declare only the part used here.
interface ObservedSize {
  readonly contentRect: { readonly width: number, readonly height: number };
}

interface SizeObserver {
  observe(target: Element): void;
  disconnect(): void;
}

declare const ResizeObserver: {
  new (callback: (entries: ReadonlyArray<ObservedSize>) => void): SizeObserver;
};

export interface ElementSize {
  readonly width: number;
  readonly height: number;
}

/**
 * Reports the content size of its host element: once after the first layout, then on every
 * change.  Typical use is a container measuring the space it gives a child component and
 * passing it down by property binding:
 *
 *   <div caiObserveSize (widthChange)="areaWidth = $event">
 *     <cai-child [availableWidth]="areaWidth"></cai-child>
 *   </div>
 *
 * widthChange and heightChange fire only when their own dimension changes; sizeChange fires
 * when either does.  Measure an element whose size the layout decides (a flex item, say), not
 * one sized by the very content that reacts to the measurement, or the two can chase each other.
 *
 * ResizeObserver reports after layout and outside change detection, so the first value can't
 * cause ExpressionChangedAfterItHasBeenChecked.  zone.js 0.8 doesn't patch ResizeObserver
 * unless its optional bundle is loaded, so emissions are brought back into the Angular zone
 * here.
 */
@Directive({
  selector: '[caiObserveSize]'
})
export class ObserveSizeDirective implements OnInit, OnDestroy
{
  @Output() public readonly widthChange = new EventEmitter<number>();

  @Output() public readonly heightChange = new EventEmitter<number>();

  @Output() public readonly sizeChange = new EventEmitter<ElementSize>();

  private observer: SizeObserver | undefined;

  private lastSize: ElementSize | undefined;

  constructor(private readonly element: ElementRef<HTMLElement>, private readonly zone: NgZone) { }

  public ngOnInit()
  {
    if (typeof ResizeObserver === 'undefined') {
      console.warn('ResizeObserver is unavailable; reporting the initial size only.');
      setTimeout(() => {
        const host = this.element.nativeElement;
        this.report(host.clientWidth, host.clientHeight);
      });
      return;
    }

    this.observer = new ResizeObserver((entries: ReadonlyArray<ObservedSize>) => {
      if (entries.length > 0) {
        const latest = entries[entries.length - 1].contentRect;
        this.report(latest.width, latest.height);
      }
    });
    this.observer.observe(this.element.nativeElement);
  }

  public ngOnDestroy()
  {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = undefined;
    }
  }

  private report(rawWidth: number, rawHeight: number)
  {
    const size: ElementSize = { width: Math.floor(rawWidth), height: Math.floor(rawHeight) };
    const previous = this.lastSize;
    const widthChanged = !previous || previous.width !== size.width;
    const heightChanged = !previous || previous.height !== size.height;
    if (!widthChanged && !heightChanged) {
      return;
    }

    this.lastSize = size;
    this.zone.run(() => {
      if (widthChanged) {
        this.widthChange.emit(size.width);
      }
      if (heightChanged) {
        this.heightChange.emit(size.height);
      }
      this.sizeChange.emit(size);
    });
  }
}
