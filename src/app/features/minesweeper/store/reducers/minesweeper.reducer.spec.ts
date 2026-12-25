import { reducer, initialState, reallocateBoardContent, State } from './minesweeper.reducer';
import {beginGameClicked, createGameCommandSent, createGameFailed, playerMoveCommandSent, submitMoveFailed} from '../actions/minesweeper.actions';
import {CoveredCell, GameBoardCell, InteractionState, InteractionStateType, SetupOptions} from '../models';
import { fixtureCells3x6, fixtureCells4x5, fixtureCells4x7, fixtureCells5x4, fixtureCells6x3, setupConfig3x6, setupConfig4x5, setupConfig4x7, setupConfig5x4, setupConfig6x3, verifyBoard } from './fixtures';

describe('Minesweeper Reducer', () => {
  function withInteraction(interactionState: InteractionState): State {
    return {...initialState, interactionState};
  }

  const configuring = withInteraction({type: InteractionStateType.CONFIGURING_GAME});
  const takingTurn = withInteraction({
    type: InteractionStateType.TAKING_NEXT_TURN,
    gameId: "gameId",
    nextTurnId: 5
  });
  const waitingForNewGame = withInteraction({
    type: InteractionStateType.WAITING_FOR_GAME_STARTED,
    xSize: 1,
    ySize: 1,
    mineCount: 1
  });
  const waitingForMove = withInteraction({
    type: InteractionStateType.WAITING_FOR_TURN_OUTCOME,
    gameId: "gameId",
    submittedTurnId: 5,
    latestMove: {xCell: 2, yCell: 3}
  });

  const createGame = {xSize: 8, ySize: 8, mineCount: 12};
  const submitMove = {turnId: 5, xCell: 2, yCell: 3};

  beforeEach(() => {
    spyOn(console, 'warn');
  });

  describe('an unknown action', () => {
    it('should return the previous state', () => {
      const action = {} as any;

      const result = reducer(initialState, action);

      expect(result).toBe(initialState);
    });
  });

  describe('NewGameRequested', () => {
    it('waits for the new game while configuring', () => {
      const result = reducer(configuring, beginGameClicked(createGame));

      expect(result.interactionState).toEqual(waitingForNewGame.interactionState);
    });

    it('is ignored in any other state', () => {
      expect(reducer(takingTurn, createGameCommandSent(createGame))).toBe(takingTurn);
    });
  });

  describe('MoveSubmitted', () => {
    it('waits for the outcome of the move it records, on the player\'s turn', () => {
      const result = reducer(takingTurn, playerMoveCommandSent(submitMove));

      expect(result.interactionState).toEqual(waitingForMove.interactionState);
    });

    it('is ignored in any other state', () => {
      expect(reducer(configuring, playerMoveCommandSent(submitMove))).toBe(configuring);
    });
  });

  describe('CommandRejected', () => {
    it('returns to configuring when the new game is rejected', () => {
      const rejected = createGameFailed({resultOk: false, message: 'no', commandFailed: createGame});

      expect(reducer(waitingForNewGame, rejected).interactionState).toEqual(configuring.interactionState);
    });

    it('returns the turn to the player when the pending move is rejected', () => {
      const rejected = submitMoveFailed({
        resultOk: false,
        message: 'no',
        commandFailed: submitMove,
        isGameStillValid: true
      });

      expect(reducer(waitingForMove, rejected).interactionState).toEqual(takingTurn.interactionState);
    });

    it('ignores a rejection of some other move', () => {
      const rejected = submitMoveFailed({
        resultOk: false,
        message: 'no',
        commandFailed: {
          ...submitMove,
          turnId: 4
        },
        isGameStillValid: true
      });

      expect(reducer(waitingForMove, rejected)).toBe(waitingForMove);
    });

    it('ignores a rejection when not waiting for the server', () => {
      const rejected = submitMoveFailed({
        resultOk: false,
        message: 'no',
        commandFailed: submitMove,
        isGameStillValid: true
      });

      expect(reducer(takingTurn, rejected)).toBe(takingTurn);
    });
  });

  describe('Reallocate Board Content', () => {
    it('Can rebuild [4, 7] from [3, 6]', () => {
      const trial : ReadonlyArray<CoveredCell> = reallocateBoardContent( fixtureCells3x6, setupConfig3x6, setupConfig4x7 ) as ReadonlyArray<CoveredCell>
      expect( verifyBoard( trial, 4, 7 ) ).toBe(true)
    })

    it('Can rebuild [6, 3] from [4, 5]', () => {
      const trial : ReadonlyArray<CoveredCell> = reallocateBoardContent( fixtureCells4x5, setupConfig4x5, setupConfig6x3 ) as ReadonlyArray<CoveredCell>
      expect( verifyBoard( trial, 6, 3 ) ).toBe(true)
    })

    it('Can rebuild [5, 4] from [6, 3]', () => {
      const trial : ReadonlyArray<CoveredCell> = reallocateBoardContent( fixtureCells6x3, setupConfig6x3, setupConfig5x4 ) as ReadonlyArray<CoveredCell>
      expect( verifyBoard( trial, 5, 4 ) ).toBe(true)
    })

    it('Can rebuild [3, 6] from [4, 7]', () => {
      const trial : ReadonlyArray<CoveredCell> = reallocateBoardContent( fixtureCells4x7, setupConfig4x7, setupConfig3x6 ) as ReadonlyArray<CoveredCell>
      expect( verifyBoard( trial, 3, 6 ) ).toBe(true)
    })
  });
});

/*
a=3; b=6; c=4; d=7 :: a < c, b < d **  18 : 28
a=4; b=5; c=6; d=3 :: a < c, b > d **  20 : 18
a=6; b=3; c=5; d=4 :: a > c, b < d **  18 : 20
a=4; b=7; c=3; d=6 :: a > c, b > d **  28 : 18
*/