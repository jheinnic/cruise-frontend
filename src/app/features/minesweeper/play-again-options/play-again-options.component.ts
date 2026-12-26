import {Component, OnDestroy} from '@angular/core';
import {combineLatest, Observable, Subscription} from 'rxjs';
import { Store } from '@ngrx/store'

import { allSelectors, State } from '../store/reducers/minesweeper.reducer';
import { CurrentGamePhase, SetupOptions } from '../store/models';
import { beginGameClicked, closeGameClicked } from '../store/actions/minesweeper.actions';
import { distinct, distinctUntilChanged, map, tap } from 'rxjs/operators';

export interface PlayAgainViewModel {
  currentGameStatus: CurrentGamePhase,
  currentSetupOptions: SetupOptions
}

@Component({
  selector: 'cai-play-again-options',
  templateUrl: './play-again-options.component.html',
  styleUrls: ['./play-again-options.component.css']
})
export class PlayAgainOptionsComponent 
{
  public vm$: Observable<PlayAgainViewModel | false>;

  private currentSetupOptions: SetupOptions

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
        distinctUntilChanged(),
      )
    ).pipe(
      map( 
        ([currentGameStatus, currentSetupOptions]: [CurrentGamePhase, SetupOptions]) => {
          this.currentSetupOptions = currentSetupOptions
          if ((currentGameStatus !== CurrentGamePhase.GAME_LOST) && (currentGameStatus !== CurrentGamePhase.GAME_WON)) {
            return false;
          }

          return {
            currentGameStatus,
            currentSetupOptions
          }
        }
      )
        }
  }

  public playAgainNow() {
    this.store.dispatch(
      beginGameClicked(this.currentSetupOptions)
    )
  }

  public returnToOptions() {
    this.store.dispatch(
      closeGameClicked()
    )
  }
}
