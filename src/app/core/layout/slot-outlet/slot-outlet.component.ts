import {ChangeDetectionStrategy, Component, Input, OnInit} from '@angular/core';
import {Portal} from '@angular/cdk/portal';
import {Store} from '@ngrx/store';
import {Observable} from 'rxjs';
import {switchMap} from 'rxjs/operators';

import {CoreFeature} from '../../store/reducers';
import {afterCurrentCheck} from '../../../shared/slots/after-current-check';
import {SlotContentRegistry} from '../../../shared/slots/slot-content-registry.service';

/**
 * Renders whatever content is visible in one slot:
 *
 *   <cai-slot-outlet slot="navbar"></cai-slot-outlet>
 *
 * The store says which name is on top of the slot's stack; the registry turns that name
 * into the live template portal, which the CDK portal outlet then renders here.
 */
@Component({
  selector: 'cai-slot-outlet',
  template: `<ng-template [cdkPortalOutlet]="visiblePortal$ | async"></ng-template>`,
  styles: [':host { display: block; }'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SlotOutletComponent implements OnInit
{
  @Input() public slot: string;

  public visiblePortal$: Observable<Portal<any> | undefined>;

  constructor(private readonly store: Store<any>, private readonly registry: SlotContentRegistry) { }

  public ngOnInit(): void
  {
    if (! this.slot) {
      throw new Error('cai-slot-outlet needs a slot name, e.g. slot="navbar"');
    }

    // Content registers and shows itself during change detection, so deliver changes after it.
    this.visiblePortal$ = this.store.select(CoreFeature.selectVisibleSlotContent(this.slot)).pipe(
      switchMap((name: string | undefined) => this.registry.watch(name)),
      afterCurrentCheck());
  }
}
