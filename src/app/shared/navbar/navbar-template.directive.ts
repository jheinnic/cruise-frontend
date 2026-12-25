import {Directive, Input, TemplateRef, ViewContainerRef} from '@angular/core';
import {Store} from '@ngrx/store';

import {SlotContentDirective} from '../slots/slot-content.directive';
import {SlotContentRegistry} from '../slots/slot-content-registry.service';
import {NAVBAR_SLOT} from '../slots/slot-names';

/**
 * Shorthand for slot content in the navbar slot, shown as soon as it initializes:
 *
 *   <ng-template caiNavbarTemplate="minesweeper-tabs"> ... </ng-template>
 *
 * The attribute value, if any, names the registration; without one a name is generated.
 */
@Directive({
  selector: '[caiNavbarTemplate], [cai-navbar-template]',
  exportAs: 'caiNavbarTemplate'
})
export class NavbarTemplateDirective extends SlotContentDirective
{
  @Input('caiNavbarTemplate')
  public set navbarName(value: string) {
    this.caiSlotContentName = value;
  }

  constructor(
    templateRef: TemplateRef<any>,
    viewContainerRef: ViewContainerRef,
    registry: SlotContentRegistry,
    store: Store<any>)
  {
    super(templateRef, viewContainerRef, registry, store);
    this.slot = NAVBAR_SLOT;
  }
}
