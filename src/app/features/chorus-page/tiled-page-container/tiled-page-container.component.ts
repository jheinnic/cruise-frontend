import {ChangeDetectionStrategy, ChangeDetectorRef, Component, ViewEncapsulation} from '@angular/core';

import {ElementSize} from '../../../shared/layout/observe-size.directive';
import {DialogTemplateDirective} from '../../../shared/slots/dialog-template.directive';

/** Tile edge lengths offered in the navbar controls, in pixels. */
const CELL_SIZES: ReadonlyArray<number> = [20, 30, 48];

interface CellStyle {
  readonly color: string;
  readonly 'background-color': string;
  readonly 'font-family': string;
  readonly 'font-weight': number;
  readonly 'justify-content': string;
}

export interface SelectedTile {
  readonly row: number;
  readonly col: number;
  readonly style: CellStyle;
}

/**
 * A playground for the layout pieces: the tile grid fills whatever space the workspace gives
 * this page (measured with caiObserveSize), and the page offers its controls to the navbar slot,
 * where they stay bound to this component even though the shell renders them.
 *
 * Tiles are labelled from a bottom-left origin.  Each coordinate keeps its colours as the grid
 * grows and shrinks; Reshuffle picks new ones.  Clicking a tile opens its details in the dialog
 * slot, from a template declared here and rendered by the layout's dialog layer.
 *
 * The two dialogs show both ways of driving one: tile details are opened and closed by calls,
 * while the reshuffle confirmation is bound to confirmingReshuffle, which only this page changes.
 */
@Component({
  selector: 'cai-tiled-chorus-page',
  templateUrl: './tiled-page-container.component.html',
  styleUrls: ['./tiled-page-container.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TiledPageContainerComponent
{
  public readonly cellSizes = CELL_SIZES;

  public cellSize = 30;

  public rowCount = 0;

  public colCount = 0;

  /** Display rows, top to bottom; the label of display row r is rowCount - r - 1. */
  public rows: ReadonlyArray<number> = [];

  public cols: ReadonlyArray<number> = [];

  public selectedTile: SelectedTile | undefined;

  /** Whether the reshuffle confirmation shows; its dialog is bound to this. */
  public confirmingReshuffle = false;

  private areaSize: ElementSize = {width: 0, height: 0};

  private cellStyles = new Map<string, CellStyle>();

  constructor(private readonly changeDetector: ChangeDetectorRef) { }

  public onAreaResize(size: ElementSize): void
  {
    this.areaSize = size;
    this.layOutGrid();
  }

  /** Called from the navbar slot, whose view isn't inside this OnPush component. */
  public setCellSize(cellSize: number): void
  {
    this.cellSize = cellSize;
    this.layOutGrid();
    this.changeDetector.markForCheck();
  }

  /** Called from the navbar slot, like setCellSize. */
  public askToReshuffle(): void
  {
    this.confirmingReshuffle = true;
    this.changeDetector.markForCheck();
  }

  public cancelReshuffle(): void
  {
    this.confirmingReshuffle = false;
    this.changeDetector.markForCheck();
  }

  public reshuffle(): void
  {
    this.cellStyles = new Map<string, CellStyle>();
    this.confirmingReshuffle = false;
    this.changeDetector.markForCheck();
  }

  public openTile(row: number, col: number, dialog: DialogTemplateDirective): void
  {
    this.selectedTile = {row, col, style: this.styleCell(row, col)};
    dialog.open();
  }

  public rowLabel(displayRow: number): number
  {
    return this.rowCount - displayRow - 1;
  }

  public styleCell(row: number, col: number): CellStyle
  {
    const key = `${row},${col}`;
    let style = this.cellStyles.get(key);
    if (! style) {
      style = randomContrastingColours();
      this.cellStyles.set(key, style);
    }
    return style;
  }

  private layOutGrid(): void
  {
    this.rowCount = Math.floor(this.areaSize.height / this.cellSize);
    this.colCount = Math.floor(this.areaSize.width / this.cellSize);
    this.rows = range(this.rowCount);
    this.cols = range(this.colCount);
  }
}

function range(count: number): ReadonlyArray<number>
{
  const values = new Array<number>(Math.max(count, 0));
  for (let ii = 0; ii < values.length; ii++) {
    values[ii] = ii;
  }
  return values;
}

/**
 * A random colour and its negation, one light and one dark: the light one fills the tile and
 * the dark one is the text.  Brightness uses the YIQ weighting.
 */
function randomContrastingColours(): CellStyle
{
  for (;;) {
    const rgb = [randomChannel(), randomChannel(), randomChannel()];
    const negated = rgb.map((channel: number) => 255 - channel);
    const rgbIsDark = isDark(rgb);
    if (rgbIsDark !== isDark(negated)) {
      const light = rgbIsDark ? negated : rgb;
      // const dark = [light[0] > 127 ? 0 : 255, light[1] > 127 ? 0 : 255, light[2] > 127 ? 0 : 255]
      return {
        'background-color': cssColour(light),
        'color': cssColour(forContrast(light)),
        'font-family': 'Frutiger', // 'Museo Sans Rounded',
        'font-weight': 500,
        'justify-content': 'space-evenly'
      };
    }
  }
}

function randomChannel(): number
{
  return Math.floor(Math.random() * 256);
}

function isDark(rgb: ReadonlyArray<number>): boolean
{
  return ((rgb[0] * 299) + (rgb[1] * 587) + (rgb[2] * 114)) / 1000 < 128;
}

function cssColour(rgb: ReadonlyArray<number>): string
{
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function forContrast(rgb: ReadonlyArray<number>): ReadonlyArray<number> {
  const avg = (rgb[0] + rgb[1] + rgb[2]) / 3
  return( [select(rgb[0], avg), select(rgb[1], avg), select(rgb[2], avg)]);
}

function select(channel: number, avg: number) {
  let v1: number, m1: number, v2: number, m2: number;
  if (channel > 127) {
    v1 = 0;
    m1 = channel - v1;
  } else {
    v1 = 255;
    m1 = v1 - channel;
  }

  if (avg > 127) {
    v2 = 0;
    m2 = avg - v2;
  } else {
    v2 = 255;
    m2 = v2 - avg;
  }

  if (m1 > m2) { return v1; }

  return v2;
}
