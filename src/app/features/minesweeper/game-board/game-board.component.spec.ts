import {NO_ERRORS_SCHEMA, SimpleChange} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Store} from '@ngrx/store';
import {MockStore, provideMockStore} from '@ngrx/store/testing';

import {CellClicked} from '../store/actions/minesweeper.actions';
import {BoardCellType, GameBoardCell, InteractionStateType, SetupOptions, State} from '../store/models';
import {featureKey} from '../store/reducers/minesweeper.reducer';
import {chooseCellSize, GameBoardComponent} from './game-board.component';

describe('chooseCellSize', () => {
  it('uses the largest tile scale that fits', () => {
    expect(chooseCellSize(8 * 48, 8)).toEqual({cellSize: 48, boardWidth: 384});
  });

  it('uses the scale below when the width falls between two scales', () => {
    expect(chooseCellSize(8 * 40, 8)).toEqual({cellSize: 32, boardWidth: 256});
  });

  it('stops at the largest scale in a wide container', () => {
    expect(chooseCellSize(2000, 8)).toEqual({cellSize: 64, boardWidth: 512});
  });

  it('falls back to the smallest scale, with a warning, when nothing fits', () => {
    spyOn(console, 'warn');

    expect(chooseCellSize(100, 8)).toEqual({cellSize: 24, boardWidth: 192});
    expect(console.warn).toHaveBeenCalled();
  });

  it('uses the default size until the width is known', () => {
    expect(chooseCellSize(undefined, 8)).toEqual({cellSize: 48, boardWidth: 384});
  });
});

describe('GameBoardComponent', () => {
  const OPTIONS: SetupOptions = {xSize: 3, ySize: 3, mineCount: 1};

  const coveredBoard: GameBoardCell[] = [];
  for (let xCell = 0; xCell < OPTIONS.xSize; xCell++) {
    for (let yCell = 0; yCell < OPTIONS.ySize; yCell++) {
      coveredBoard.push({type: BoardCellType.COVERED, xCell, yCell});
    }
  }

  const playersTurn: State = {
    interactionState: {type: InteractionStateType.TAKING_NEXT_TURN, nextTurnId: 1},
    nextGameOptions: OPTIONS,
    displayGameOptions: OPTIONS,
    gameBoardState: {boardContent: coveredBoard, safeCellsLeft: 8}
  };

  let component: GameBoardComponent;
  let fixture: ComponentFixture<GameBoardComponent>;
  let store: MockStore<object>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      declarations: [GameBoardComponent],
      providers: [provideMockStore({initialState: {[featureKey]: playersTurn}})],
      // The flex-layout directives aren't under test here.
      schemas: [NO_ERRORS_SCHEMA]
    });

    await TestBed.compileComponents();
  });

  beforeEach(() => {
    spyOn(console, 'log');
    fixture = TestBed.createComponent(GameBoardComponent);
    component = fixture.componentInstance;
    store = TestBed.get(Store);

    spyOn(store, 'dispatch');
    fixture.detectChanges();
  });

  it('renders one image per cell', () => {
    expect(fixture.nativeElement.querySelectorAll('img.game-board-cell').length).toBe(9);
  });

  it('sizes its cells from the bound available width', () => {
    component.availableWidth = 3 * 64;
    component.ngOnChanges({availableWidth: new SimpleChange(undefined, 3 * 64, false)});

    expect(component.cellSize).toBe(64);
    expect(component.boardWidth).toBe(192);
  });

  it('dispatches CellClicked on the player\'s turn', () => {
    component.moveHere(1, 2);

    expect(store.dispatch).toHaveBeenCalledWith(new CellClicked({xCell: 1, yCell: 2}));
  });

  it('ignores clicks when it isn\'t the player\'s turn', () => {
    store.setState({[featureKey]: {...playersTurn, interactionState: {type: InteractionStateType.CONFIGURING_GAME}}});

    component.moveHere(1, 2);

    expect(store.dispatch).not.toHaveBeenCalled();
  });
});
