import {Injectable} from '@angular/core';
import {Effect} from '@ngrx/effects';
import {createAction, props} from '@ngrx/store';
import {map} from 'rxjs/operators';

import {GameServerClient} from '../../services/game-server-client.service';
import {
  CommandRejected, GameConcluded, GameContinued, MinesweeperActions, MinesweeperActionTypes, NewGameCreated
} from '../actions/minesweeper.actions';
import {GameClientEvent, isGameCreated, isServiceError, ServiceError} from '../models';

/*
const createCommandRejected = createAction(MinesweeperActionTypes.CreateGameFailed, props<ServiceError>() )
type ToAction<T extends string, A extends object> = A & { readonly type: T }

/**
 * Maps each game client event to the store action that records it.  This is the only place
 * that knows both vocabularies: the client's events and the store's actions.
 //
export function toModelAction(event: GameClientEvent): MinesweeperActions {
  if (isServiceError(event)) {
     const j: ToAction<MinesweeperActionTypes.CreateGameFailed, ServiceError> = createCommandRejected(event)
    return createCommandRejected({d: 3});
    // return new CommandRejected(event);
  }
  if (isGameCreated(event)) {
    return new NewGameCreated(event);
  }
  // An explicit comparison: TypeScript 3.1 narrows the union on === but not on truthiness.
  if (event.gameOver === true) {
    return new GameConcluded(event);
  }
  return new GameContinued(event);
}
*/

/**
 * Bridge: dispatches the events that the game client's command handling produces.  The
 * saga (MinesweeperEffects) sends the commands; this class alone reports their outcomes.
 */
@Injectable()
export class GameClientEffects {

  @Effect()
  clientEvents$ = this.gameServerClient.events$;
  //.pipe(
  //  map(toModelAction)
  //);

  constructor(private readonly gameServerClient: GameServerClient) { }
}
