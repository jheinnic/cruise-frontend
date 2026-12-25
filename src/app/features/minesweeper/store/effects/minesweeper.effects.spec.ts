import {TestBed} from '@angular/core/testing';
import {provideMockActions} from '@ngrx/effects/testing';
import {Action, Store} from '@ngrx/store';
import {MockStore, provideMockStore} from '@ngrx/store/testing';
import {Observable, ReplaySubject} from 'rxjs';

import {GameServerClient} from '../../services/game-server-client.service';
import { beginGameClicked } from '../actions/minesweeper.actions';
import {InteractionState, InteractionStateType, SetupOptions, State} from '../models';
import {featureKey} from '../reducers/minesweeper.reducer';
import {MinesweeperEffects} from './minesweeper.effects';

const OPTIONS: SetupOptions = {xSize: 8, ySize: 8, mineCount: 12};

function rootStateWith(interactionState: InteractionState): object {
  const featureState: State = {
    interactionState,
    nextGameOptions: OPTIONS,
    gameBoardState: {boardContent: [], safeCellsLeft: 52},
    gameApiAvailable: false
  };
  return {[featureKey]: featureState};
}

describe('MinesweeperEffects', () => {
  let actions$: ReplaySubject<Action>;
  let store: MockStore<object>;
  let client: jasmine.SpyObj<GameServerClient>;
  let effects: MinesweeperEffects;

  beforeEach(() => {
    actions$ = new ReplaySubject<Action>(1);
    client = jasmine.createSpyObj('GameServerClient', ['sendCreateGame', 'sendSubmitMove']);

    TestBed.configureTestingModule({
      providers: [
        MinesweeperEffects,
        provideMockActions(() => actions$),
        provideMockStore({initialState: rootStateWith({type: InteractionStateType.CONFIGURING_GAME})}),
        {provide: GameServerClient, useValue: client}
      ]
    });

    effects = TestBed.get(MinesweeperEffects);
    store = TestBed.get(Store);
  });

  function emittedBy(effect$: Observable<Action>, action: Action): Action[] {
    const emitted: Action[] = [];
    const subscription = effect$.subscribe((emittedAction: Action) => emitted.push(emittedAction));
    actions$.next(action);
    subscription.unsubscribe();
    return emitted;
  }

  describe('beginNewGame$', () => {
    it('sends CreateGame with the next game options, then announces NewGameRequested', () => {
      const emitted = emittedBy(effects.beginNewGame$, new BeginGameClicked());

      expect(client.sendCreateGame).toHaveBeenCalledWith(OPTIONS);
      expect(emitted).toEqual([new NewGameRequested(OPTIONS)]);
    });

    it('sends and announces nothing when a game can\'t be started', () => {
      store.setState(rootStateWith({type: InteractionStateType.TAKING_NEXT_TURN, nextTurnId: 5}));

      const emitted = emittedBy(effects.beginNewGame$, new BeginGameClicked());

      expect(client.sendCreateGame).not.toHaveBeenCalled();
      expect(emitted).toEqual([]);
    });
  });

  describe('playNextMove$', () => {
    it('sends SubmitMove with the current turn id, then announces MoveSubmitted', () => {
      store.setState(rootStateWith({type: InteractionStateType.TAKING_NEXT_TURN, nextTurnId: 5}));
      const command = {turnId: 5, xCell: 2, yCell: 3};

      const emitted = emittedBy(effects.playNextMove$, new CellClicked({xCell: 2, yCell: 3}));

      expect(client.sendSubmitMove).toHaveBeenCalledWith(command);
      expect(emitted).toEqual([new MoveSubmitted(command)]);
    });

    it('sends and announces nothing while waiting for the server', () => {
      store.setState(rootStateWith({
        type: InteractionStateType.WAITING_FOR_SERVER,
        operationType: PendingOperationType.WAITING_FOR_TURN_OUTCOME,
        expectedTurnId: 5,
        latestMove: {xCell: 1, yCell: 1}
      }));

      const emitted = emittedBy(effects.playNextMove$, new CellClicked({xCell: 2, yCell: 3}));

      expect(client.sendSubmitMove).not.toHaveBeenCalled();
      expect(emitted).toEqual([]);
    });
  });
});
