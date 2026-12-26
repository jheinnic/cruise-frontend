import {createFeatureSelector, createSelector, select} from '@ngrx/store';
import * as util from 'util';

import {toCellIndex} from '../../services/game-cell-converter.service';
// import {InvalidStateChangeError} from '../models/invalid-state-change.error';
import { AbortGameClicked, ErrorIndicatingMessages, GameConcluded, GameContinued, MinesweeperActions, MinesweeperActionTypes, NewGameCreated } from '../actions/minesweeper.actions';
import {
  BoardCellType, BombOutcomeType, GameBoardCell,
  InteractionState, InteractionStateType,
  TakingTurnState, SetupOptions,
  GameBoardState,
  TakingTurnInteractionState,
  ConfiguringInteractionState,
  WaitingForGameStartedState,
  WaitingForTurnOutcomeState,
  WaitingForGameAbortedState,
  WaitingInteractionState,
} from '../models/minesweeper.models';
import {BombCellCoordinates, CellCoordinates, CreateGame, CurrentGamePhase, isCreateGame, isSubmitMove, SafeCellCoordinates, SubmitMove} from '../models';
import internal from 'assert';

export interface State
{
  readonly interactionState: InteractionState;
  readonly nextGameOptions: SetupOptions;
  readonly gameBoardState: GameBoardState;
  readonly gameApiAvailable: boolean;
  readonly currentError?: ErrorIndicatingMessages;
}
const DEFAULT_SETUP_OPTIONS: SetupOptions = {
  xSize: 8,
  ySize: 8,
  mineCount: 12
};
const DEFAULT_INITIAL_BOARD: ReadonlyArray<GameBoardCell> = allocateBoardContent(DEFAULT_SETUP_OPTIONS);

export const initialState: State = {
  interactionState: {
    type: InteractionStateType.CONFIGURING_GAME,
  },
  nextGameOptions: DEFAULT_SETUP_OPTIONS,
  gameBoardState: undefined,
  gameApiAvailable: false
};

function areBoardOptionsValid(state: SetupOptions)
{
  const {xSize, ySize, mineCount} = state;

  return (
    (xSize >= 3) && (ySize >= 3)) && (mineCount > 0) && (mineCount < (xSize * ySize)
  );
}

function areSetupOptionsAssignable(state: State, options: SetupOptions) {
  return (
    state.interactionState.type === InteractionStateType.CONFIGURING_GAME ||
    state.interactionState.type === InteractionStateType.OBSERVING_OUTCOME
  ) && areBoardOptionsValid(options);
}

function isCreateGameAvailable(state: State, command: CreateGame) {
  return (
    (
      state.interactionState.type === InteractionStateType.CONFIGURING_GAME &&
      state.nextGameOptions.xSize === command.xSize &&
      state.nextGameOptions.ySize === command.ySize &&
      state.nextGameOptions.mineCount === command.mineCount
    ) ||
    ( 
      state.interactionState.type === InteractionStateType.OBSERVING_OUTCOME &&
      state.gameBoardState.setupOptions.xSize === command.xSize &&
      state.gameBoardState.setupOptions.ySize === command.ySize &&
      state.gameBoardState.setupOptions.mineCount === command.mineCount
    )
  ) &&
  areBoardOptionsValid(command) &&
  state.gameApiAvailable
}

function isPlayerMakeMoveAvailable(state: State, command: SubmitMove): state is TakingTurnState {
  return (
    (state.interactionState.type === InteractionStateType.TAKING_NEXT_TURN) &&
    (command.xCell >= 0) &&
    (command.xCell < state.gameBoardState.setupOptions.xSize) &&
    (command.yCell >= 0) &&
    (command.yCell < state.gameBoardState.setupOptions.ySize) &&
    (state.gameBoardState.boardContent[
      toCellIndex(command.xCell, command.yCell, state.gameBoardState.setupOptions.xSize)
    ].type === BoardCellType.COVERED) &&
    (state.interactionState.nextTurnId === command.turnId) &&
    state.gameApiAvailable
  );
}

function isAbortGameAvailable(state: State, command: AbortGameClicked): state is TakingTurnState {
  return (
    (state.interactionState.type === InteractionStateType.TAKING_NEXT_TURN) &&
    state.gameApiAvailable
  );
}

function isCloseGameAvailable(state: State) {
  return state.interactionState.type === InteractionStateType.OBSERVING_OUTCOME;
}
        
function isWaitingForNewGameCreated(state: State, action: NewGameCreated) {
  return(
    (state.interactionState.type === InteractionStateType.WAITING_FOR_GAME_STARTED) &&
    (state.interactionState.xSize === action.xSize) &&
    (state.interactionState.ySize === action.ySize) &&
    (state.interactionState.mineCount === ( (action.xSize) * (action.ySize) - action.safeCellsLeft) )
 );
}

function isWaitingForTurnOutcome(state: State, action: GameContinued | GameConcluded): boolean {
  return (
    (state.interactionState.type === InteractionStateType.WAITING_FOR_TURN_OUTCOME) &&
    (state.interactionState.gameId === action.gameBoardId) &&
    (state.interactionState.submittedTurnId === action.afterTurnId) &&
    (state.interactionState.latestMove.xCell === action.location.xCell) &&
    (state.interactionState.latestMove.yCell === action.location.yCell)
  );
}

function reduceCellRevelations(
  gameBoardContent: ReadonlyArray<GameBoardCell>,
  nextGameOptions: SetupOptions,
  cellsRevealed: ReadonlyArray<SafeCellCoordinates>,
  bombsRevealed: ReadonlyArray<BombCellCoordinates> = []
):Array<GameBoardCell>
{
  const sortedCellsRevealed = Array.from(cellsRevealed)
  sortedCellsRevealed.sort( (c1, c2) => {
    if ( c1.yCell < c2.yCell ) {
      return -1;
    } else if ( c2.yCell < c1.yCell ) {
      return 1;
    }

    if (c1.xCell < c2.xCell) {
      return -1;
    } else if ( c2.xCell < c1.xCell ) {
      return 1;
    }

    console.warn('Redundant repeated reveal of ', c1);
    return 0;
  });
  const {xSize, ySize} = nextGameOptions;
  const boardSize = xSize * ySize;
  const boardContent = new Array<GameBoardCell>(boardSize)
  let ii = 0;
  let revealedCell: SafeCellCoordinates;
  for (revealedCell of sortedCellsRevealed) {
    const {xCell, yCell} = revealedCell;
    // An x outside the row would silently land in the next row, so check before writing.
    if ((xCell < 0) || (xCell >= xSize) || (yCell < 0) || (yCell >= ySize)) {
      console.error(`Ignoring revealed cell (${xCell}, ${yCell}) outside the ${xSize}x${ySize} board`);
      continue;
    }
    const stateIndex = toCellIndex(xCell, yCell, xSize);
    while (ii < stateIndex) {
      boardContent[ii] = gameBoardContent[ii]
      ii = ii + 1;
    }
    boardContent[stateIndex] = 
      bombsRevealed.length === 0 ? {
        type: BoardCellType.KNOWN_SAFE,
        xCell, yCell,
        adjacentBombCount: revealedCell.adjacentBombCount,
    } : {
        type: BoardCellType.GAME_OVER_SAFE,
        xCell, yCell,
        adjacentBombCount: revealedCell.adjacentBombCount,
    }
    console.log(
      `Revealed ${util.inspect(revealedCell, true, 10, true)} at ${stateIndex}`);
  }
  if (cellsRevealed.length === 0) {
    boardContent[0] = gameBoardContent[0];
  }
  ii = ii + 1;
  while (ii < boardSize) {
    boardContent[ii] = gameBoardContent[ii];
    ii = ii + 1;
  }

  ii = 0;
  let revealedBomb: BombCellCoordinates;
  for (revealedBomb of bombsRevealed) {
    const {xCell, yCell} = revealedBomb;
    // An x outside the row would silently land in the next row, so check before writing.
    if ((xCell < 0) || (xCell >= xSize) || (yCell < 0) || (yCell >= ySize)) {
      console.error(`Ignoring revealed bomb (${xCell}, ${yCell}) outside the ${xSize}x${ySize} board`);
      continue;
    }
    const stateIndex = toCellIndex(xCell, yCell, xSize);
    boardContent[stateIndex] = {
      type: BoardCellType.GAME_OVER_BOMB,
      xCell, yCell,
      isMarkedSuspect: false,
      bombOutcome: BombOutcomeType.CORRECT_FIND
    }
  }

  return boardContent;
}

export function allocateBoardContent( gameOptions: SetupOptions ): ReadonlyArray<GameBoardCell> {
  const { xSize, ySize } = gameOptions;
  const gameBoardContent = new Array<GameBoardCell>(xSize * ySize);
  for (let yy = 0, ii = 0; yy < ySize; yy++) {
    for (let xx = 0; xx < xSize; xx++, ii++) {
      gameBoardContent[ii] = {
        type: BoardCellType.COVERED,
        xCell: xx,
        yCell: yy
      };
    }
  }
  return gameBoardContent;
}

export function reallocateBoardContent(
  oldBoardContent: ReadonlyArray<GameBoardCell>, oldGameOptions: SetupOptions, nextGameOptions: SetupOptions
): ReadonlyArray<GameBoardCell> {
  if (! areBoardOptionsValid(nextGameOptions)) {
    console.warn("Cannot reallocate board with invalid settings");
    return oldBoardContent;
  }

  const {xSize: oldXSize, ySize: oldYSize} = oldGameOptions;
  const {xSize: nextXSize, ySize: nextYSize} = nextGameOptions;
  const nextBoardContent = new Array<GameBoardCell>(nextXSize * nextYSize);
  const minYSize = Math.min(oldYSize, nextYSize);
  const minXSize = Math.min(oldXSize, nextXSize);

  for (let yy = 0, ii = 0; yy < minYSize; yy++) {
    let oldIi = yy * oldXSize;
    for (let xx = 0; xx < minXSize; xx++, ii++, oldIi++ ) {
      // Cells are stored row by row, so (xx, yy) on the old board is at yy * oldXSize + xx.
      const oldCell = oldBoardContent[oldIi];
      nextBoardContent[ii] = oldCell.type === BoardCellType.COVERED
        ? oldCell
        : {type: BoardCellType.COVERED, xCell: xx, yCell: yy};
    }
    for (let xx=minXSize; xx < nextXSize; xx++, ii++) {
      nextBoardContent[ii] = {type: BoardCellType.COVERED, xCell: xx, yCell: yy};
    }
  }
  for (let yy = minYSize, ii = minYSize * nextXSize; yy < nextYSize; yy++) {
    for (let xx=0; xx < nextXSize; xx++, ii++) {
      nextBoardContent[ii] = {type: BoardCellType.COVERED, xCell: xx, yCell: yy};
    }
  }
  return nextBoardContent;
}

export function reducer(state = initialState, action: MinesweeperActions): State
{
  let {nextGameOptions, interactionState, gameBoardState, gameApiAvailable, currentError} = state;

  switch (action.type) {
    case MinesweeperActionTypes.NextGameOptionsChanged:
    {
      if (! areSetupOptionsAssignable(state, action)) {
        console.error(`Can only change board options when a game is not in progress!  Ignoring ${action}`);
        return state;
      }

      const { xSize, ySize, mineCount } = action
      if (
        (nextGameOptions.xSize === xSize) &&
        (nextGameOptions.ySize === ySize) &&
        (nextGameOptions.mineCount === mineCount)
      ) {
        return state;
      }

      return {
        ...state,
        nextGameOptions: {
          xSize: Math.min(xSize, ySize),
          ySize: Math.max(xSize, ySize),
          mineCount
        }
      };
    }

    // BeginGameClicked and CellClicked deliberately change nothing here.  The saga validates
    // them, sends the command, and announces it with NewGameRequested or MoveSubmitted.
    case MinesweeperActionTypes.BeginGameClicked:
    case MinesweeperActionTypes.GameCellClicked: {
      console.info("Noop reduction for effect only: ", action)
      return state;
    }

    case MinesweeperActionTypes.CreateGameCommandSent:
    {
      if (! isCreateGameAvailable(state, action)) {
        console.warn('Ignoring NewGameRequested: no new game can start in the current state.');
        return state;
      }

      return {
        ...state,
        interactionState: {
          ...action,
          type: InteractionStateType.WAITING_FOR_GAME_STARTED,
        }
      };
    }

    case MinesweeperActionTypes.PlayerMoveCommandSent:
    {
      if (! isPlayerMakeMoveAvailable(state, action)) {
        console.warn('Ignoring MoveSubmitted: it is not the player\'s turn.');
        return state;
      }

      const gameId = state.interactionState.gameId
      const {turnId, xCell, yCell} = action;

      return {
        ...state,
        interactionState: {
          type: InteractionStateType.WAITING_FOR_TURN_OUTCOME,
          gameId: gameId,
          submittedTurnId: turnId,
          latestMove: { xCell, yCell },
        }
      };
    }

    case MinesweeperActionTypes.NewGameCreated:
    {
      if (! isWaitingForNewGameCreated(state, action)) {
        console.error('Received new game creation notice either when not expecting a create game result or with incorrect game attributes.   Ignoring the message, which could leave a new game state orphaned!')
        return state;
      }

      const {gameBoardId: gameId, xSize, ySize, safeCellsLeft, firstTurnId} = action;
      const setupOptions = {
        xSize,
        ySize, 
        mineCount: (xSize * ySize) - safeCellsLeft
      };

      return {
        ...state,
        gameBoardState: {
          setupOptions,
          boardContent: ! state.gameBoardState
            ? allocateBoardContent(setupOptions)
            : reallocateBoardContent(
              state.gameBoardState.boardContent, state.gameBoardState.setupOptions, setupOptions
            ),
          safeCellsLeft
        },
        interactionState: {
          type: InteractionStateType.TAKING_NEXT_TURN,
          gameId,
          nextTurnId: firstTurnId
        }
      };
    }

    case MinesweeperActionTypes.GameContinued:
    {
      // TODO: When supporting canceling a game, tolerate receiving a belated result from cancelled game.
      if (! isWaitingForTurnOutcome(state, action)) {
        console.error( 'Received game continuation event while not waiting for a call return!' );
        return state;
      }

      const { gameBoardId: gameId, nextTurnId, safeCellsLeft, cellsRevealed } = action;
      const { boardContent, setupOptions } = state.gameBoardState;
      const nextBoardContent =
        reduceCellRevelations(boardContent, setupOptions, cellsRevealed);

      return {
        ...state,
        gameBoardState: {
          setupOptions,
          boardContent: nextBoardContent,
          safeCellsLeft,
        },
        interactionState: {
          type: InteractionStateType.TAKING_NEXT_TURN,
          gameId,
          nextTurnId,
        }
      };
    }

    case MinesweeperActionTypes.GameConcluded:
    {
      // TODO: When supporting canceling a game, tolerate receiving a belated result from cancelled game.
      if (! isWaitingForTurnOutcome(state, action)) {
        console.error( 'Received game continuation event while not waiting for a call return!' );
        return state;
      }

      const { gameBoardId: gameId, afterTurnId, playerWins, location, safeCellsLeft, cellsRevealed, bombLocations } = action;
      const { boardContent, setupOptions } = state.gameBoardState;
      const nextBoardContent = reduceCellRevelations(
        boardContent, setupOptions, cellsRevealed, bombLocations
      );
      if (! playerWins) {
        nextBoardContent[toCellIndex(location.xCell, location.yCell, setupOptions.xSize)] = {
          type: BoardCellType.GAME_OVER_BOMB,
          ...location,
          isMarkedSuspect: false,
          bombOutcome: BombOutcomeType.DETONATED
        }
      }

      return {
        ...state,
        gameBoardState: {
          setupOptions,
          boardContent: nextBoardContent,
          safeCellsLeft,
        },
        interactionState: {
          type: InteractionStateType.OBSERVING_OUTCOME,
          gameId,
          finalTurnId: afterTurnId,
          playerWon: playerWins,
        }
      };
    }

    case MinesweeperActionTypes.CloseGameClicked: {
      if (! isCloseGameAvailable(state)) {
        console.warn("Not in a state to abort game");
        return state;
      }

      return {
        ...state,
        interactionState: {
          type: InteractionStateType.CONFIGURING_GAME,
        }
      };
    }

    // TODO: Proof check event input against model is right
    case MinesweeperActionTypes.AbortGameClicked:
    {
      if (! isAbortGameAvailable(state, action)) {
        console.warn("Not in a state to abort game");
        return state;
      }

      return {
        ...state,
        interactionState: {
          type: InteractionStateType.WAITING_FOR_GAME_ABORTED,
          gameId: state.interactionState.gameId
        }
      };
    }

    // TODO: Submit Move Failure is more complicated than this!
    case MinesweeperActionTypes.CreateGameFailed:
    case MinesweeperActionTypes.SubmitMoveFailed:
    {
      // Never throws: a rejected command is a normal outcome, and an exception thrown in a
      // reducer would break the store's state stream.
      return {
        ...state,
        interactionState: {
          type: InteractionStateType.CONFIGURING_GAME
        },
        currentError: action
      }
    }

    case MinesweeperActionTypes.ServiceOnline: {
      return {
        ...state,
        gameApiAvailable: true
      }
    }
    case MinesweeperActionTypes.ServiceOffline: {
      return {
        ...state,
        gameApiAvailable: false
      }
    }

    default: {
      console.warn( "Unreduced action: " + JSON.stringify(action) );
      return state;
    }
  }
}

export const featureKey = 'minesweeper';

export const selectMinesweeperState = createFeatureSelector<State>(featureKey);

export const selectNextGameOptions = createSelector(
  selectMinesweeperState, (state: State) => state.nextGameOptions
);

export const selectInteractionState = createSelector(
  selectMinesweeperState, (state: State) => state.interactionState
);

export const selectCurrentError = createSelector(
  selectMinesweeperState, (state: State): ErrorIndicatingMessages | undefined => {
    return state.currentError
  }
)

export const selectNextTurnId = createSelector(
  selectInteractionState, (interactionState: InteractionState) => {
    if (interactionState.type === InteractionStateType.TAKING_NEXT_TURN) {
      return interactionState.nextTurnId;
    }
  });
export const selectExpectedTurnId = createSelector(
  selectInteractionState, (interactionState: InteractionState) => {
    if (interactionState.type === InteractionStateType.WAITING_FOR_TURN_OUTCOME) {
      return interactionState.submittedTurnId;
    }
  });

// One selector per state element.  store.select() suppresses an output equal to the previous
// one, so each of these emits only when its own value changes: primitives when the value
// changes, state slices when the reducer replaces them.

export const selectGameBoardState = createSelector(
  selectMinesweeperState, (state: State): GameBoardState | undefined => state.gameBoardState);

export const selectGameBoardCells = createSelector(
  selectGameBoardState, (gameBoardState: GameBoardState | undefined): ReadonlyArray<GameBoardCell> | undefined => !!gameBoardState ? gameBoardState.boardContent : undefined);

export const selectSafeCellsLeft = createSelector(
  selectGameBoardState, (gameBoardState: GameBoardState | undefined): number | undefined => !!gameBoardState ?  gameBoardState.safeCellsLeft : undefined);

export const selectDisplayGameOptions = createSelector(
  selectGameBoardState, (gameBoardState: GameBoardState | undefined): SetupOptions | undefined => !!gameBoardState ? gameBoardState.setupOptions : undefined);

export const selectBoardColumns = createSelector(
  selectDisplayGameOptions, (options: SetupOptions | undefined): number | undefined => !!options ? options.xSize : undefined);

export const selectBoardRows = createSelector(
  selectDisplayGameOptions, (options: SetupOptions | undefined): number | undefined => !!options ? options.ySize : undefined);

export const selectInteractionStateType = createSelector(
  selectInteractionState, (interactionState: InteractionState): InteractionStateType => interactionState.type);

/*
export const selectLatestMove = createSelector(
  selectInteractionState, (interactionState: InteractionState): CellCoordinates | undefined => {
    if ((interactionState.type === InteractionStateType.WAITING_FOR_GAME_STARTED)
      && (interactionState.operationType === PendingOperationType.WAITING_FOR_TURN_OUTCOME)) {
      return interactionState.latestMove;
    }
    return undefined;
  });
*/

export const selectPlayerHasTurn = createSelector(
  selectInteractionState,
  function (state: InteractionState): state is TakingTurnInteractionState {
    return state.type === InteractionStateType.TAKING_NEXT_TURN;
  }
);

export const selectPlayerMayStartGame = createSelector(
  [selectInteractionState, selectNextGameOptions],
  function (interactionState: InteractionState, nextGameOptions: SetupOptions): interactionState is ConfiguringInteractionState
  {
    return (
      (interactionState.type === InteractionStateType.CONFIGURING_GAME) && areBoardOptionsValid(nextGameOptions)
    ) || (interactionState.type === InteractionStateType.OBSERVING_OUTCOME);
  }
);

export const selectWaitingForGameStarted = createSelector(
  selectInteractionState,
  function (state: InteractionState): state is WaitingForGameStartedState {
    return state.type === InteractionStateType.WAITING_FOR_GAME_STARTED;
  }
);

export const selectWaitingForMoveOutcome = createSelector(
  selectInteractionState,
  function (state: InteractionState): state is WaitingForTurnOutcomeState {
    return state.type === InteractionStateType.WAITING_FOR_TURN_OUTCOME;
  }
);

export const selectWaitingForGameAborted = createSelector(
  selectInteractionState,
  function (state: InteractionState): state is WaitingForGameAbortedState {
    return state.type === InteractionStateType.WAITING_FOR_GAME_ABORTED;
  }
);

export const selectWaitingForServer = createSelector(
  selectInteractionState,
  function (state: InteractionState): state is WaitingInteractionState {
    switch (state.type) {
      case InteractionStateType.WAITING_FOR_TURN_OUTCOME:
      case InteractionStateType.WAITING_FOR_GAME_STARTED:
      case InteractionStateType.WAITING_FOR_GAME_ABORTED: {
        return true;
      }
      case InteractionStateType.CONFIGURING_GAME:
      case InteractionStateType.OBSERVING_OUTCOME:
      case InteractionStateType.TAKING_NEXT_TURN: {
        return false;
      }
      default: {
        assertNever(state);
      }
    }
  }
);

export const selectCurrentGameStatus = createSelector(
  selectInteractionState,
  function (interactionState: InteractionState): CurrentGamePhase {
    switch (interactionState.type) {
      case InteractionStateType.CONFIGURING_GAME: 
      case InteractionStateType.WAITING_FOR_GAME_STARTED: {
        return CurrentGamePhase.NO_CURRENT_GAME;
      }
      case InteractionStateType.TAKING_NEXT_TURN:
      case InteractionStateType.WAITING_FOR_TURN_OUTCOME: {
        return CurrentGamePhase.PLAYING
      }
      case InteractionStateType.WAITING_FOR_GAME_ABORTED: {
        return CurrentGamePhase.GAME_LOST;
      }
      case InteractionStateType.OBSERVING_OUTCOME: {
        return interactionState.playerWon ? CurrentGamePhase.GAME_WON : CurrentGamePhase.GAME_LOST;
      }
      default: {
        assertNever(interactionState);
      }
    }
  }
);

export const selectGameApiClientAvailable = createSelector(
  selectMinesweeperState, function (state: State): boolean {
    return state.gameApiAvailable
  }
)

export const allSelectors = {
  selectNextGameOptions: selectNextGameOptions,
  selectDisplayGameOptions: selectDisplayGameOptions,
  selectBoardColumns: selectBoardColumns,

  selectSafeCellsLeft: selectSafeCellsLeft,
  selectGameBoardCells: selectGameBoardCells,

  selectNextTurnId: selectNextTurnId,
  selectExpectedTurnId: selectExpectedTurnId,
  selectInteractionStateType: selectInteractionStateType,

  // selectLatestMove: selectLatestMove,
  selectPlayerHasTurn: selectPlayerHasTurn,
  selectPlayerMayStartGame: selectPlayerMayStartGame,
  selectWaitingForGameStarted: selectWaitingForGameStarted,
  selectWaitingForMoveOutcome: selectWaitingForMoveOutcome,
  selectWaitingForGameAborted: selectWaitingForGameAborted,
  selectWaitingForServer: selectWaitingForServer,

  selectCurrentGameStatus: selectCurrentGameStatus,
  selectGameApiClientAvailable: selectGameApiClientAvailable,
  selectCurrentError: selectCurrentError,
};

function assertNever(value: never, message = `Unhandled value: ${JSON.stringify(value)}`): never {
  throw new Error(message);
}

