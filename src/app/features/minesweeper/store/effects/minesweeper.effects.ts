import {Injectable} from '@angular/core';
import {Actions, Effect, ofType} from '@ngrx/effects';
import {Store} from '@ngrx/store';
import {filter, map, tap, withLatestFrom} from 'rxjs/operators';

import {GameServerClient} from '../../services/game-server-client.service';
import {
  BeginGameClicked, MinesweeperActionTypes, createGameCommandSent as createGameCommandSent, CreateGameCommandSent,
  GameCellClicked,
  createGameCommandNotSent,
  playerMoveCommandNotSent,
  playerMoveCommandSent
} from '../actions/minesweeper.actions';
import {CreateGame, SubmitMove} from '../models';
import {selectNextTurnId, selectPlayerMayStartGame, selectNextGameOptions, selectPlayerHasTurn, State} from '../reducers/minesweeper.reducer';

/**
 * Saga: reacts to UI events by sending commands to the game client, then announces each
 * command it sent, so the store can record that it is waiting for the reply.
 *
 * Replies never come back through here; GameClientEffects dispatches them.  Sending before
 * announcing is safe because HttpClient replies always arrive asynchronously, after the
 * announcement has been reduced.
 */
@Injectable()
export class MinesweeperEffects {

  @Effect()
  beginNewGame$ = this.actions$.pipe(
    ofType<BeginGameClicked>(MinesweeperActionTypes.BeginGameClicked),
    withLatestFrom(
      this.store$.select(selectPlayerMayStartGame),
      this.store$.select(selectNextGameOptions)
    ),
    map(
      ([, mayStart, options]): [CreateGame, boolean] => {
        return [{
          xSize: options.xSize,
          ySize: options.ySize,
          mineCount: options.mineCount,
        }, mayStart];
      }
    ),
    map(
      ([command, maySend]) => {
        if ( maySend ) {
          this.gameServerClient.sendCreateGame(command);
          return createGameCommandSent(command);
        }
        return createGameCommandNotSent(command);
      }, this
    )
  );

  @Effect()
  playNextMove$ = this.actions$.pipe(
    ofType<GameCellClicked>(MinesweeperActionTypes.GameCellClicked),
    withLatestFrom(
      this.store$.select(selectPlayerHasTurn),
      this.store$.select(selectNextTurnId),
    ),
    map(
      ([clicked, hasTurn, turnId]): [SubmitMove, boolean] => {
        return [{
          turnId,
          xCell: clicked.xCell,
          yCell: clicked.yCell
        }, hasTurn];
      }
    ),
    map(
      ([command, maySend]) => {
        if ( maySend ) {
          this.gameServerClient.sendSubmitMove(command);
          return playerMoveCommandSent(command);
        }
        return playerMoveCommandNotSent(command);
      }, this
    )
  );

  constructor(
    private actions$: Actions,
    private store$: Store<State>,
    private gameServerClient: GameServerClient
  ) { }
}
