import { GameCellConverterService, toCellIndex, toCoordinatePair } from './game-cell-converter.service';

describe('Game cell conversion', () => {
  // Not square, so mixing up the x and y order would give different answers.
  const xSize = 4;
  const ySize = 3;

  it('numbers cells row by row', () => {
    expect(toCellIndex(0, 0, xSize)).toBe(0);
    expect(toCellIndex(3, 0, xSize)).toBe(3);
    expect(toCellIndex(0, 1, xSize)).toBe(4);
    expect(toCellIndex(3, 2, xSize)).toBe(11);
  });

  it('matches a board filled one row at a time, as reallocateBoardContent fills it', () => {
    for (let yy = 0, ii = 0; yy < ySize; yy++) {
      for (let xx = 0; xx < xSize; xx++, ii++) {
        expect(toCellIndex(xx, yy, xSize)).toBe(ii);
        expect(toCoordinatePair(ii, xSize)).toEqual({xCell: xx, yCell: yy});
      }
    }
  });

  it('gives the same answers through the service class', () => {
    const service = new GameCellConverterService();

    expect(service.toCellIndex(2, 1, xSize, ySize)).toBe(6);
    expect(service.toCoordinatePair(6, xSize, ySize)).toEqual({xCell: 2, yCell: 1});
  });
});
