import {NO_ERRORS_SCHEMA} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {StoreModule} from '@ngrx/store';

import {TiledPageContainerComponent} from './tiled-page-container.component';
import {NavbarTemplateDirective} from '../../../shared/navbar/navbar-template.directive';
import {ObserveSizeDirective} from '../../../shared/layout/observe-size.directive';
import {DialogTemplateDirective} from '../../../shared/slots/dialog-template.directive';

describe('TiledPageContainerComponent', () => {
  let component: TiledPageContainerComponent;
  let fixture: ComponentFixture<TiledPageContainerComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [StoreModule.forRoot({})],
      declarations: [
        TiledPageContainerComponent, NavbarTemplateDirective, DialogTemplateDirective, ObserveSizeDirective
      ],
      schemas: [NO_ERRORS_SCHEMA]
    });

    await TestBed.compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(TiledPageContainerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('fits whole tiles into the measured area', () => {
    component.onAreaResize({width: 95, height: 61});

    expect(component.colCount).toBe(3);
    expect(component.rowCount).toBe(2);
    expect(component.rows).toEqual([0, 1]);
    expect(component.cols).toEqual([0, 1, 2]);
  });

  it('opens the tile dialog with the clicked tile selected', () => {
    const dialog = jasmine.createSpyObj<DialogTemplateDirective>('dialog', ['open']);

    component.openTile(2, 5, dialog);

    expect(component.selectedTile).toEqual({row: 2, col: 5, style: component.styleCell(2, 5)});
    expect(dialog.open).toHaveBeenCalled();
  });

  it('keeps a coordinate\'s colours until reshuffled', () => {
    const first = component.styleCell(4, 7);

    expect(component.styleCell(4, 7)).toBe(first);

    component.reshuffle();

    expect(component.styleCell(4, 7)).not.toBe(first);
  });
});
