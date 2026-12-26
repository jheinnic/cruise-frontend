import {Component} from '@angular/core';
import {Store} from '@ngrx/store';
import {Observable} from 'rxjs';

import * as fromStore from './store/reducers/minesweeper.reducer';

@Component({
  selector: 'cai-minesweeper',
  templateUrl: './minesweeper.component.html',
  styleUrls: ['./minesweeper.component.css']
})
export class MinesweeperComponent
{
  /** Width of the board area in pixels, as last reported by caiObserveSize; undefined until the first layout. */
  public boardAreaWidth: number;

  constructor() { }
}
