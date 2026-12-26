export interface CellCoordinates {
   /** Zero-based column. */
   readonly xCell: number;

   /** Zero-based row. */
   readonly yCell: number;
}

export interface BombCellCoordinates extends CellCoordinates {
}

export interface SafeCellCoordinates extends CellCoordinates {
   /** Adjacent cell count with bombs */
   readonly adjacentBombCount: number;
}

export enum CurrentGamePhase {
   NO_CURRENT_GAME = 'No Game',
   PLAYING = 'Playing',
   GAME_WON = 'Game Won',
   GAME_LOST = 'Game Lost',
}