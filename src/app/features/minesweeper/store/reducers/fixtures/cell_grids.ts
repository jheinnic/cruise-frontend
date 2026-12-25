import { C, D } from "lll/@angular/cdk/keycodes";
import { BoardCellType, CoveredCell } from "../../models";

function buildForXY( xSize = 3, ySize = 5 ) {
  const maxCellIdx = xSize * ySize;
  const retVal = new Array(maxCellIdx);
  for ( let ii=0, yy=0; ii < maxCellIdx; yy++ ) {
    for (let xx = 0; xx < xSize; xx++, ii++ ) {
        retVal[ii] = {
          xCell: xx,
          yCell: yy,
          type: BoardCellType.COVERED
        }
    }
  }

  return retVal;
}


export const setupConfig3x6  = { xSize: 3, ySize: 6, mineCount: 7 }
export const fixtureCells3x6 = buildForXY(3, 6);

export const setupConfig6x3  = { xSize: 6, ySize: 3, mineCount: 7 }
export const fixtureCells6x3 = buildForXY(6, 3);

export const setupConfig4x5  = { xSize: 4, ySize: 5, mineCount: 7 }
export const fixtureCells4x5 = buildForXY(4, 5);

export const setupConfig5x4  = { xSize: 5, ySize: 4, mineCount: 7 }
export const fixtureCells5x4 = buildForXY(5, 4);

export const setupConfig4x7  = { xSize: 4, ySize: 7, mineCount: 7 }
export const fixtureCells4x7 = buildForXY(4, 7);

export const setupConfig7x4  = { xSize: 7, ySize: 4, mineCount: 7 }
export const fixtureCells7x4 = buildForXY(7, 4);


/*
a=3; b=6; c=4; d=7 :: a < c, b < d **  18 : 28
a=4; b=5; c=6; d=3 :: a < c, b > d **  20 : 18
a=6; b=3; c=5; d=4 :: a > c, b < d **  18 : 20
a=4; b=7; c=3; d=6 :: a > c, b > d **  28 : 18
*/

export function verifyBoard(left: ReadonlyArray<CoveredCell>, xSize: number, ySize: number ) {
    const length = left.length;
    if ( length !== (xSize * ySize) ) {
      console.error( `Length ${length} !== ${xSize * ySize} (${xSize} * ${ySize})`);
      console.error(JSON.stringify(left));
      console.error(left);

      return false;
    }

    let retVal = true;
    for (let ii=0, yy=0; ii < length; yy++ ) {
        for (let xx=0; xx < xSize; xx++, ii++ ) {
           if (left[ii].xCell !== xx) {
              console.error(`Left[${ii}].x, ${left[ii].xCell} == ${xx}}`)
              retVal = false
           }
           if (left[ii].yCell !== yy) {
              console.error(`Left[${ii}].y, ${left[ii].yCell} == ${yy}}`)
              retVal = false
           }
        }
    }

    if (!retVal) {
      console.error("Failed test!");
      console.error(JSON.stringify(left));
      console.error(left);
    }

    return retVal
}