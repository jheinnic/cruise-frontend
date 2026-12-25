import {ChangeDetectionStrategy, Component, HostBinding, HostListener} from '@angular/core';
import {BreakpointObserver, Breakpoints, BreakpointState} from '@angular/cdk/layout';

import {Store} from '@ngrx/store';
import {NGXLogger} from 'ngx-logger';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, map, startWith, take} from 'rxjs/operators';

import {CoreFeature} from '../store/reducers';
import {LayoutActions} from '../store/actions/layout.actions';
import {afterCurrentCheck} from '../../shared/slots/after-current-check';
import {DismissReason, isDismissible} from '../../shared/slots/dismissible-content';
import {SlotContentRegistry} from '../../shared/slots/slot-content-registry.service';
import {DIALOG_SLOT} from '../../shared/slots/slot-names';

/**
 * The application shell: side navigation, a header holding the toolbar and the navbar slot,
 * and the workspace where routed pages render.  The header takes its natural height and the
 * workspace gets the rest through flex layout, so nothing here needs to measure anything.
 * Above everything sits the dialog layer, present only while the dialog slot has content.
 */
@Component({
  selector: 'cai-layout',
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LayoutComponent
{
  public readonly isHandset$: Observable<BreakpointState>;

  /** Name of the dialog on top of the dialog slot's stack, if any.  Emits synchronously. */
  public readonly visibleDialog$: Observable<string | undefined>;

  /** For the template: whether the dialog layer shows, delivered after any running check. */
  public readonly dialogShown$: Observable<boolean>;

  @HostBinding('class.root-layout-container')
  public readonly rootLayoutContainer = true;

  constructor(
    private breakpointObserver: BreakpointObserver,
    private store: Store<any>,
    private registry: SlotContentRegistry,
    private logger: NGXLogger)
  {
    this.logger.info('Layout constructor');
    this.isHandset$ = this.breakpointObserver.observe(Breakpoints.Handset)
      .pipe(
        filter(x => x !== null),
        startWith({ matches: true, breakpoints: {} }));

    this.isHandset$.subscribe((value) => { console.log(value); });

    this.visibleDialog$ = this.store.select(CoreFeature.selectVisibleSlotContent(DIALOG_SLOT));
    this.dialogShown$ = this.visibleDialog$.pipe(
      map((name: string | undefined) => name !== undefined),
      distinctUntilChanged(),
      afterCurrentCheck());
  }

  @HostListener('document:keydown.escape')
  public onEscape(): void
  {
    this.dismissDialog('escape');
  }

  /**
   * Asks the top dialog to close.  A dialog that takes requests decides for itself (a bound
   * one leaves it to its owner); any other content in the dialog slot is simply hidden.
   */
  public dismissDialog(reason: DismissReason): void
  {
    this.visibleDialog$.pipe(take(1)).subscribe((name: string | undefined) => {
      if (name === undefined) {
        return;
      }

      const content = this.registry.lookup(name);
      if (isDismissible(content)) {
        content.requestDismiss(reason);
      } else {
        this.store.dispatch(new LayoutActions.HideSlotContent({slot: DIALOG_SLOT, name}));
      }
    });
  }

  public clickMe(): void
  {
    this.logger.info('Click-ity clack: ', this);
  }
}
