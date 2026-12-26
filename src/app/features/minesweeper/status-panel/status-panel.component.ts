import {Component, OnDestroy, OnInit} from '@angular/core';
import {Store} from '@ngrx/store';
import {combineLatest, Observable} from 'rxjs';
import { distinctUntilChanged, map } from 'rxjs/operators';

import { SetupOptions } from '../store/models/minesweeper.models.js';
import { allSelectors, State } from '../store/reducers/minesweeper.reducer';
import { CurrentGamePhase, ServiceError } from '../store/models';
import { ErrorIndicatingMessages } from '../store/actions/minesweeper.actions.js';

export interface StatusPanelViewModel {
  currentGameStatus: CurrentGamePhase,
  gameSetupOptions: SetupOptions | undefined,
  safeCellsLeft: number | undefined,
  playerMayStartGame: boolean | undefined,
  currentError: ErrorIndicatingMessages | undefined
}
@Component({
  selector: 'cai-status-panel',
  templateUrl: './status-panel.component.html',
  styleUrls: ['./status-panel.component.css']
})
export class StatusPanelComponent 
{
  public vm$: Observable<StatusPanelViewModel | false>

  constructor(private store: Store<State>)
  {
    // Subscribe to the outcome state and the game state Enum on an ongoing basis
    // to keep those UI details live.
    this.vm$ = combineLatest(
      this.store.select(
        allSelectors.selectCurrentGameStatus
      ).pipe(
        distinctUntilChanged()
      ),
      this.store.select(
        allSelectors.selectDisplayGameOptions
      ).pipe(
        distinctUntilChanged()
      ),
      this.store.select(
        allSelectors.selectSafeCellsLeft
      ).pipe(
        distinctUntilChanged()
      ),
      this.store.select(
        allSelectors.selectPlayerMayStartGame
      ).pipe(
        distinctUntilChanged()
      ),
      this.store.select(
        allSelectors.selectCurrentError
      ).pipe(
        distinctUntilChanged()
      ),
    ).pipe(
      map(
        ([currentGameStatus, gameSetupOptions, safeCellsLeft, playerMayStartGame, currentError]: [CurrentGamePhase, SetupOptions?, number?, boolean?, ErrorIndicatingMessages?]) => {
          return {
            currentGameStatus,
            gameSetupOptions,
            safeCellsLeft,
            playerMayStartGame,
            currentError
          }
        }
      )
    )
  }
}
