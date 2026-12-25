import {TestBed} from '@angular/core/testing';
import {Action} from '@ngrx/store';
import {Subject} from 'rxjs';

import {GameServerClient} from '../../services/game-server-client.service';
import {CommandRejected, GameConcluded, GameContinued, NewGameCreated} from '../actions/minesweeper.actions';
import {FinalMoveAccepted, GameClientEvent, GameCreated, SafeMoveAccepted, ServiceError} from '../models';
import {GameClientEffects, toModelAction} from './game-client.effects';

const GAME_CREATED: GameCreated = {resultOk: true, firstTurnId: 1, xSize: 8, ySize: 8, safeCellsLeft: 54};

const SAFE_MOVE: SafeMoveAccepted = {
  resultOk: true,
  gameOver: false,
  afterTurnId: 1,
  nextTurnId: 2,
  location: {xCell: 2, yCell: 3},
  safeCellsLeft: 53,
  cellsRevealed: [{xCell: 2, yCell: 3, adjacentBombCount: 1}]
};

const FINAL_MOVE: FinalMoveAccepted = {
  resultOk: true,
  gameOver: true,
  afterTurnId: 2,
  playerWins: false,
  location: {xCell: 0, yCell: 0},
  safeCellsLeft: 53,
  cellsRevealed: [],
  bombLocations: [{xCell: 0, yCell: 0}]
};

const REJECTION: ServiceError = {
  resultOk: false,
  message: '2 not equal to 3 indicates move is out-of-sequence',
  commandFailed: {turnId: 2, xCell: 0, yCell: 0}
};

describe('toModelAction', () => {
  it('maps GameCreated to NewGameCreated', () => {
    expect(toModelAction(GAME_CREATED)).toEqual(new NewGameCreated(GAME_CREATED));
  });

  it('maps a safe move to GameContinued', () => {
    expect(toModelAction(SAFE_MOVE)).toEqual(new GameContinued(SAFE_MOVE));
  });

  it('maps a final move to GameConcluded', () => {
    expect(toModelAction(FINAL_MOVE)).toEqual(new GameConcluded(FINAL_MOVE));
  });

  it('maps a ServiceError to CommandRejected', () => {
    expect(toModelAction(REJECTION)).toEqual(new CommandRejected(REJECTION));
  });
});

describe('GameClientEffects', () => {
  let clientEvents: Subject<GameClientEvent>;
  let effects: GameClientEffects;

  beforeEach(() => {
    clientEvents = new Subject<GameClientEvent>();

    TestBed.configureTestingModule({
      providers: [
        GameClientEffects,
        {provide: GameServerClient, useValue: {events$: clientEvents.asObservable()}}
      ]
    });

    effects = TestBed.get(GameClientEffects);
  });

  it('dispatches an action for each client event, in order', () => {
    const dispatched: Action[] = [];
    const subscription = effects.clientEvents$.subscribe((action: Action) => dispatched.push(action));

    clientEvents.next(GAME_CREATED);
    clientEvents.next(SAFE_MOVE);
    clientEvents.next(REJECTION);
    subscription.unsubscribe();

    expect(dispatched).toEqual([
      new NewGameCreated(GAME_CREATED),
      new GameContinued(SAFE_MOVE),
      new CommandRejected(REJECTION)
    ]);
  });
});
