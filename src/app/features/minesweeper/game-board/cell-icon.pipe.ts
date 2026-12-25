import { Pipe, PipeTransform } from '@angular/core';
import { BoardCellType, BombOutcomeType, GameBoardCell } from '../store/models';

@Pipe({
  name: 'cellIcon',
  pure: true
})
export class CellIconPipe implements PipeTransform {
  public transform(cell: GameBoardCell | null | undefined): string {
    if (!cell) {
      return '/assets/tiles/unk.png';
    }

    switch (cell.type) {
      case BoardCellType.COVERED:
        return '/assets/tiles/covered.png'
      case BoardCellType.KNOWN_SAFE:
      case BoardCellType.LATEST_SAFE:
      case BoardCellType.GAME_OVER_SAFE:
        return `/assets/tiles/0${cell.adjacentBombCount}.png`;
      case BoardCellType.BOMB_MARKER:
        return '/assets/tiles/bomb.png';
      case BoardCellType.GAME_OVER_BOMB:
        return cell.bombOutcome === BombOutcomeType.DETONATED ? '/assets/tiles/boom.png' : '/assets/tiles/bomb.png';
      default:
        return '/assets/tiles/unk.png';
    }
  }
}