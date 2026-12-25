import {
  ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import {BehaviorSubject, combineLatest, Observable, Subscription} from 'rxjs';
import {Store} from '@ngrx/store';

import {allSelectors as fromStore, State} from '../store/reducers/minesweeper.reducer';
import {gameCellClicked} from '../store/actions/minesweeper.actions';
import {GameBoardCell} from '../store/models';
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
export class GameBoardComponent implements OnInit, OnChanges, OnDestroy
{
  /** Pixels available to the board, bound in by the parent; undefined until first measured. */
  @Input() public availableWidth: number;

  // 2. Create a BehaviorSubject to hold the current width as a stream
  private readonly availableWidth$ = new BehaviorSubject<number | undefined>(undefined);

  public readonly vm$: Observable<BoardViewModel>;

  // private columns = 1;

  // private playerHasTurn = false;

  // private sizing: BoardSizing = chooseCellSize(undefined, 1);

  private readonly subscriptions = new Subscription();

  constructor(private readonly store: Store<State>, private readonly changeDetector: ChangeDetectorRef, private readonly domSanitizer: DomSanitizer)
  {
    // this.boardContent$ = this.store.select(fromStore.selectBoardContent);
    this.vm$ = combineLatest(
      store.select(fromStore.selectGameBoardCells),
      store.select(fromStore.selectBoardColumns).pipe(distinctUntilChanged()),
      store.select(fromStore.selectPlayerHasTurn).pipe(distinctUntilChanged()),
      this.availableWidth$.pipe(distinctUntilChanged())
    ).pipe(
      map(([cells, columns, playerHasTurn, availableWidth]) => ({
        cells,
        columns,
        playerHasTurn,
        sizing: chooseCellSize(availableWidth, columns)
      })),
      map(
        (vm) => ({
          ...vm,
          gridTemplateColumns: vm.columns
            ? this.domSanitizer.bypassSecurityTrustStyle(
              `repeat(${vm.columns}, ${vm.sizing.cellSize}px)`)
            : null,
          gridAutoRows: vm.sizing && vm.sizing.cellSize
            ? `${vm.sizing.cellSize}px`
            : null,
        })
      )
    );
  }

  public ngOnInit()
  {
    // this.subscriptions.add(
    //   this.store.select(fromStore.selectBoardColumns).subscribe((columns: number) => {
    //     this.columns = columns;
    //     this.recomputeSizing();
    //     // A manual subscription doesn't mark an OnPush component for checking by itself.
    //     this.changeDetector.markForCheck();
    //   })
    // );

    // this.subscriptions.add(
    //   this.store.select(fromStore.selectPlayerHasTurn).subscribe((playerHasTurn: boolean) => {
    //     this.playerHasTurn = playerHasTurn;
    //   })
    // );
  }

  public ngOnChanges(changes: SimpleChanges): void {
    if (changes.availableWidth) {
      this.availableWidth$.next(this.availableWidth);
    }
  }

  // public ngOnChanges(changes: SimpleChanges)
  // {
  //   // A changed @Input already marks this OnPush component for checking.
  //   if (changes.availableWidth) {
  //     this.recomputeSizing();
  //   }
  // }

  public ngOnDestroy()
  {
    // this.subscriptions.unsubscribe();
  }

  /*public get cellSize(): number {
    return this.sizing.cellSize;
  }

  public get cellFlex(): string {
    return `0 0 ${this.cellSize}px`;
  }

  public get boardWidth(): number {
    return this.sizing.boardWidth;
  }*/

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
    return `${cell.xCell},${cell.yCell}`;
  }

  // private recomputeSizing()
  // {
  //   this.sizing = chooseCellSize(this.availableWidth, this.columns);
  // }
}
