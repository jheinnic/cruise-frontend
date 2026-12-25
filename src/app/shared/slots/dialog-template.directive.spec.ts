import {Component, ViewChild} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Store} from '@ngrx/store';

import {LayoutActions} from '../../core/store/actions/layout.actions';
import {DialogTemplateDirective} from './dialog-template.directive';
import {DismissReason} from './dismissible-content';

@Component({
  template: `
    <ng-template caiDialogTemplate="bound" #bound="caiDialog" [caiDialogOpen]="open"
                 (dismissRequested)="reasons.push($event)"><p>Bound</p></ng-template>
    <ng-template caiDialogTemplate="called" #called="caiDialog"
                 (dismissRequested)="reasons.push($event)"><p>Called</p></ng-template>
  `
})
class HostComponent
{
  public open: boolean | null = null;

  public readonly reasons: DismissReason[] = [];

  @ViewChild('bound') public bound: DialogTemplateDirective;

  @ViewChild('called') public called: DialogTemplateDirective;
}

describe('DialogTemplateDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let dispatch: jasmine.Spy;

  /** The dialog slot actions dispatched so far, as "Show bound" or "Hide called". */
  function slotActions(): string[]
  {
    return dispatch.calls.allArgs().map(([action]: [LayoutActions.Actions]) => {
      expect(action.payload.slot).toBe('dialog');
      const verb = (action.type === LayoutActions.ActionTypes.ShowSlotContent) ? 'Show' : 'Hide';
      return `${verb} ${action.payload.name}`;
    });
  }

  beforeEach(async () => {
    dispatch = jasmine.createSpy('dispatch');
    TestBed.configureTestingModule({
      declarations: [HostComponent, DialogTemplateDirective],
      providers: [{provide: Store, useValue: {dispatch}}]
    });
    await TestBed.compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
  });

  describe('opened by calls', () => {
    beforeEach(() => fixture.detectChanges());

    it('stays hidden until open() and hides on close()', () => {
      expect(slotActions()).toEqual([]);
      expect(host.called.isBound).toBe(false);

      host.called.open();
      host.called.close();

      expect(slotActions()).toEqual(['Show called', 'Hide called']);
    });

    it('closes itself when asked to dismiss, and says why', () => {
      host.called.open();
      host.called.requestDismiss('escape');

      expect(host.reasons).toEqual(['escape']);
      expect(slotActions()).toEqual(['Show called', 'Hide called']);
    });
  });

  describe('bound with [caiDialogOpen]', () => {
    it('shows as soon as it initializes when the binding starts true', () => {
      host.open = true;
      fixture.detectChanges();

      expect(slotActions()).toEqual(['Show bound']);
    });

    it('follows the binding', () => {
      fixture.detectChanges();
      expect(host.bound.isBound).toBe(true);
      expect(slotActions()).toEqual([]);

      host.open = true;
      fixture.detectChanges();
      host.open = false;
      fixture.detectChanges();

      expect(slotActions()).toEqual(['Show bound', 'Hide bound']);
    });

    it('leaves dismissal to its owner', () => {
      host.open = true;
      fixture.detectChanges();

      host.bound.requestDismiss('backdrop');

      expect(host.reasons).toEqual(['backdrop']);
      expect(slotActions()).toEqual(['Show bound']);
    });

    it('refuses open() and close()', () => {
      fixture.detectChanges();

      expect(() => host.bound.open()).toThrowError(/bound with \[caiDialogOpen\]/);
      expect(() => host.bound.close()).toThrowError(/bound with \[caiDialogOpen\]/);
      expect(slotActions()).toEqual([]);
    });
  });
});
