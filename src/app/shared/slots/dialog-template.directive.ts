import {
  Directive, EventEmitter, Input, OnChanges, Output, SimpleChanges, TemplateRef, ViewContainerRef
} from '@angular/core';
import {Store} from '@ngrx/store';

import {DismissibleContent, DismissReason} from './dismissible-content';
import {SlotContentDirective} from './slot-content.directive';
import {SlotContentRegistry} from './slot-content-registry.service';
import {DIALOG_SLOT} from './slot-names';

/**
 * Registers a template as a modal dialog.  A dialog is driven one of two ways.
 *
 * Opened and closed by calls, for dialogs the user opens:
 *
 *   <ng-template caiDialogTemplate="tile-details" #details="caiDialog"> ... </ng-template>
 *   <button (click)="details.open()">Details</button>
 *
 * Bound to its owner's state, for dialogs that show something about the model:
 *
 *   <ng-template caiDialogTemplate="game-over" [caiDialogOpen]="gameOver$ | async"
 *                (dismissRequested)="acknowledgeOutcome()"> ... </ng-template>
 *
 * Whoever opens a dialog decides when it closes.  Escape or a click on the backdrop only asks:
 * the dialog emits dismissRequested, then closes itself if it was opened by a call.  A bound
 * dialog stays open until its binding turns false, and refuses open() and close().
 *
 * The layout's dialog layer centers whatever dialog is on top of the dialog slot's stack, so
 * the dialog's own CSS decides its size.  Opening a second dialog stacks it on the first, and
 * closing it reveals the first again.
 */
@Directive({
  selector: '[caiDialogTemplate]',
  exportAs: 'caiDialog'
})
export class DialogTemplateDirective extends SlotContentDirective implements OnChanges, DismissibleContent
{
  @Input('caiDialogTemplate')
  public set dialogName(value: string) {
    this.caiSlotContentName = value;
  }

  /** Whether the dialog shows.  Once this is bound, only the binding opens or closes it. */
  @Input() public caiDialogOpen: boolean | null | undefined;

  /** Escape or a click on the backdrop asked this dialog to close while it was on top. */
  @Output() public readonly dismissRequested = new EventEmitter<DismissReason>();

  private bound = false;

  constructor(
    templateRef: TemplateRef<any>,
    viewContainerRef: ViewContainerRef,
    registry: SlotContentRegistry,
    store: Store<any>)
  {
    super(templateRef, viewContainerRef, registry, store);
    this.slot = DIALOG_SLOT;
    this.caiSlotContentShowOnInit = false;
  }

  /** True when [caiDialogOpen] is bound, so the owner's state decides whether it shows. */
  public get isBound(): boolean
  {
    return this.bound;
  }

  public ngOnChanges(changes: SimpleChanges): void
  {
    if (! changes.caiDialogOpen) {
      return;
    }

    this.bound = true;
    const shouldShow = !! this.caiDialogOpen;
    if (this.registeredAs === undefined) {
      // The first change arrives before ngOnInit registers the dialog; ngOnInit shows it.
      this.caiSlotContentShowOnInit = shouldShow;
    } else if (shouldShow) {
      this.show();
    } else {
      this.hide();
    }
  }

  public open(): void
  {
    this.refuseWhenBound('open');
    this.show();
  }

  public close(): void
  {
    this.refuseWhenBound('close');
    this.hide();
  }

  /** Called by the layout for Escape or a backdrop click while this dialog is on top. */
  public requestDismiss(reason: DismissReason): void
  {
    this.dismissRequested.emit(reason);
    if (! this.bound) {
      this.hide();
    }
  }

  private refuseWhenBound(method: string): void
  {
    if (this.bound) {
      throw new Error(
        `Dialog "${this.registeredAs}" is bound with [caiDialogOpen]: change the bound value instead of calling ${method}()`);
    }
  }
}
