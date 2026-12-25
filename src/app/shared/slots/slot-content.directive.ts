import {Directive, Input, OnDestroy, OnInit, TemplateRef, ViewContainerRef} from '@angular/core';
import {CdkPortal} from '@angular/cdk/portal';
import {Store} from '@ngrx/store';

import {LayoutActions} from '../../core/store/actions/layout.actions';
import {SlotContentRegistry} from './slot-content-registry.service';

let nextAutoNameId = 0;

/**
 * Offers an `<ng-template>` to one of the application shell's slots:
 *
 *   <ng-template caiSlotContent="navbar" caiSlotContentName="contacts-tabs"> ... </ng-template>
 *
 * The template stays where it is declared, so its bindings keep using the declaring
 * component's context even while a slot outlet elsewhere renders it.  The directive
 * registers itself in SlotContentRegistry under its name and puts only that name in the
 * store.  With caiSlotContentShowOnInit (the default) it asks to be shown as soon as it initializes;
 * otherwise it waits for show().
 *
 * When the declaring view goes away, the directive takes its rendered copy out of the outlet
 * first, so no view outlives the component that declared it.
 */
@Directive({
  selector: '[caiSlotContent]',
  exportAs: 'caiSlotContent'
})
export class SlotContentDirective extends CdkPortal implements OnInit, OnDestroy
{
  @Input('caiSlotContent') public slot: string;

  /** Name to register under.  Defaults to a generated one, e.g. "navbar-3". */
  @Input() public caiSlotContentName: string;

  /** Whether to ask to be shown as soon as this initializes, rather than waiting for show(). */
  @Input() public caiSlotContentShowOnInit = true;

  private registeredName: string | undefined;

  constructor(
    templateRef: TemplateRef<any>,
    viewContainerRef: ViewContainerRef,
    protected readonly registry: SlotContentRegistry,
    protected readonly store: Store<any>)
  {
    super(templateRef, viewContainerRef);
  }

  public get registeredAs(): string | undefined
  {
    return this.registeredName;
  }

  public ngOnInit(): void
  {
    if (! this.slot) {
      throw new Error('Slot content needs a slot name, e.g. caiSlotContent="navbar"');
    }

    this.registeredName = this.caiSlotContentName || `${this.slot}-${++nextAutoNameId}`;
    this.registry.register(this.registeredName, this);

    if (this.caiSlotContentShowOnInit) {
      this.show();
    }
  }

  public ngOnDestroy(): void
  {
    if (this.isAttached) {
      this.detach();
    }

    if (this.registeredName !== undefined) {
      this.hide();
      this.registry.unregister(this.registeredName, this);
      this.registeredName = undefined;
    }
  }

  /** Puts this content on top of its slot's stack. */
  public show(): void
  {
    if (this.registeredName === undefined) {
      throw new Error('Slot content can only be shown after it initializes');
    }
    this.store.dispatch(
      new LayoutActions.ShowSlotContent({slot: this.slot, name: this.registeredName}));
  }

  /** Removes this content from its slot's stack, revealing whatever was shown before it. */
  public hide(): void
  {
    if (this.registeredName === undefined) {
      return;
    }
    this.store.dispatch(
      new LayoutActions.HideSlotContent({slot: this.slot, name: this.registeredName}));
  }
}
