import { CellCoordinates } from '../store/models/minesweeper.values';
import { IGameCellConverterService } from './game-cell-converter.interface';

// Board cells are stored row by row: (xCell, yCell) is at yCell * xSize + xCell.
// reallocateBoardContent() and the board templates use the same order.  Only the
// row width matters, so neither function needs ySize.

export function toCellIndex(xCell: number, yCell: number, xSize: number): number
{
  return (yCell * xSize) + xCell;
}

export function toCoordinatePair(cellIndex: number, xSize: number): CellCoordinates
{
  const xCell = cellIndex % xSize;
  return { xCell, yCell: (cellIndex - xCell) / xSize };
}

/** Keeps the interface's signatures; ySize is accepted but not needed. */
export class GameCellConverterService implements IGameCellConverterService
{
  public toCoordinatePair(cellIndex: number, xSize: number, ySize: number): CellCoordinates
  {
    return toCoordinatePair(cellIndex, xSize);
  }

  public toCellIndex(xCell: number, yCell: number, xSize: number, ySize: number): number
  {
    return toCellIndex(xCell, yCell, xSize);
  }
}
