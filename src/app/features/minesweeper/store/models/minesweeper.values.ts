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
