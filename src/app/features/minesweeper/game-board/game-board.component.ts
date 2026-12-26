import {
  ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import {BehaviorSubject, combineLatest, Observable, Subscription} from 'rxjs';
import {Store} from '@ngrx/store';

import {allSelectors as fromStore, State} from '../store/reducers/minesweeper.reducer';
import {gameCellClicked} from '../store/actions/minesweeper.actions';
import {CurrentGamePhase, GameBoardCell, InteractionStateType} from '../store/models';
import { distinctUntilChanged, map } from 'rxjs/operators';

/** Tile image sizes, in pixels.  Cells snap to one of these so the tiles stay crisp. */
const CELL_SCALES: ReadonlyArray<number> = [24, 32, 48, 64];

/** Cell size used until the available width is first known. */
const DEFAULT_CELL_SIZE = 48;

export interface BoardSizing {
  readonly cellSize: number;
  readonly boardWidth: number;
}

export interface BoardViewModel {
  readonly cells: ReadonlyArray<GameBoardCell>;
  readonly columns: number;
  readonly sizing: BoardSizing;
  readonly playerHasTurn: boolean;
  readonly gameHasEnded: boolean;
  readonly playerHasWon: boolean;
}

/**
 * Picks the largest tile scale at which `columns` cells fit in `availableWidth` pixels.
 * When none fits, falls back to the smallest scale (the board then overflows).  Until the
 * width is known, uses DEFAULT_CELL_SIZE.
 */
export function chooseCellSize(availableWidth: number | undefined, columns: number): BoardSizing
{
  const columnCount = (columns > 0) ? columns : 1;
  if (! (availableWidth > 0)) {
    return { cellSize: DEFAULT_CELL_SIZE, boardWidth: DEFAULT_CELL_SIZE * columnCount };
  }

  const idealCellWidth = availableWidth / columnCount;
  const fitting = CELL_SCALES.filter((cellScale: number) => cellScale <= idealCellWidth);
  if (fitting.length === 0) {
    console.warn(
      `Smallest cell size exceeds the available width by ${CELL_SCALES[0] - idealCellWidth}px per cell`);
    return { cellSize: CELL_SCALES[0], boardWidth: CELL_SCALES[0] * columnCount };
  }

  const cellSize = fitting[fitting.length - 1];
  return { cellSize, boardWidth: cellSize * columnCount };
}

@Component({
  selector: 'cai-game-board',
  templateUrl: './game-board.component.html',
  styleUrls: ['./game-board.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GameBoardComponent implements OnChanges
{
  /** Pixels available to the board, bound in by the parent; undefined until first measured. */
  @Input() public availableWidth: number;

  // 2. Create a BehaviorSubject to hold the current width as a stream
  private readonly availableWidth$ = new BehaviorSubject<number | undefined>(undefined);

  public readonly vm$: Observable<BoardViewModel | false>;

  // private columns = 1;

  // private playerHasTurn = false;

  // private sizing: BoardSizing = chooseCellSize(undefined, 1);

  constructor(private readonly store: Store<State>, private readonly changeDetector: ChangeDetectorRef, private readonly domSanitizer: DomSanitizer)
  {
    // this.boardContent$ = this.store.select(fromStore.selectBoardContent);
    this.vm$ = combineLatest(
      store.select(fromStore.selectGameBoardCells),
      store.select(fromStore.selectBoardColumns).pipe(distinctUntilChanged()),
      store.select(fromStore.selectPlayerHasTurn).pipe(distinctUntilChanged()),
      store.select(fromStore.selectCurrentGameStatus).pipe(distinctUntilChanged()),
      this.availableWidth$.pipe(distinctUntilChanged())
    ).pipe(
      map(
        ([cells, columns, playerHasTurn, currentStatus, availableWidth]) => {
          if (currentStatus === CurrentGamePhase.NO_CURRENT_GAME) {
            return false;
          }

          const sizing = chooseCellSize(availableWidth, columns);
          return {
            cells,
            columns,
            playerHasTurn,
            gameHasEnded: (currentStatus === CurrentGamePhase.GAME_WON) || (currentStatus === CurrentGamePhase.GAME_LOST),
            playerHasWon: currentStatus === CurrentGamePhase.GAME_WON,
            sizing,
            gridTemplateColumns: columns
              ? this.domSanitizer.bypassSecurityTrustStyle(
                `repeat(${columns}, ${sizing.cellSize}px)`)
              : null,
            gridAutoRows: sizing && sizing.cellSize
              ? `${sizing.cellSize}px`
              : null,
          }
        }
      )
    );
  }

  public ngOnChanges(changes: SimpleChanges): void {
    if (changes.availableWidth) {
      this.availableWidth$.next(this.availableWidth);
    }
  }

  public moveHere(xCell: number, yCell: number, playerHasTurn: boolean)
  {
    if (! playerHasTurn) {
      return;
    }

    console.log('Declaring move for x = ', xCell, 'y = ', yCell);
    this.store.dispatch(
      gameCellClicked({ xCell, yCell })
    );
  }

  public trackByCell(_index: number, cell: GameBoardCell): string {
    return `${cell.xCell},${cell.yCell}::${cell.type}`;
  }

  // private recomputeSizing()
  // {
  //   this.sizing = chooseCellSize(this.availableWidth, this.columns);
  // }
}
