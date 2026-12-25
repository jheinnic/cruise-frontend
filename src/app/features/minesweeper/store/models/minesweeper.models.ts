import {PlayerStatus} from '@jchptf/minesweeper-contract';
import { CellCoordinates, SafeCellCoordinates as SafeCellCoordinates } from './minesweeper.values';
import { NewGameCreated, GameContinued, GameConcluded, CreateGameFailed, SubmitMoveFailed, CreateGameCommandNotSent, PlayerMoveCommandNotSent, ErrorIndicatingMessages } from '../actions/minesweeper.actions';

export interface SetupOptions
{
  readonly xSize: number;
  readonly ySize: number;
  readonly mineCount: number;
}

export enum BoardCellType {
  COVERED = 'Covered',
  BOMB_MARKER = 'Bomb Marker',
  KNOWN_SAFE = 'Known Safe',
  LATEST_SAFE = 'Latest Safe',
  GAME_OVER_SAFE = 'Game Over Safe',
  GAME_OVER_BOMB = 'Game Over Bomb',
}

export enum BombOutcomeType {
  CORRECT_FIND = 'Correctly Found',
  WRONG_MARKER = 'Marked Wrong',
  MISSED_BOMB = 'Missed',
  DETONATED = 'Detonated',
}

export interface CoveredCell extends CellCoordinates
{
  readonly type: BoardCellType.COVERED;
}

export interface BombMarkerCell extends CellCoordinates
{
  readonly type: BoardCellType.BOMB_MARKER;
  readonly isMarkedSuspect: true
}

export interface KnownSafeCell extends SafeCellCoordinates
{
  readonly type: BoardCellType.KNOWN_SAFE;
}

export interface LatestSafeCell extends SafeCellCoordinates
{
  readonly type: BoardCellType.LATEST_SAFE;
  readonly thisMove: boolean
}

export interface GameOverSafeCell extends SafeCellCoordinates
{
  readonly type: BoardCellType.GAME_OVER_SAFE;
}

export interface GameOverBombCell extends CellCoordinates
{
  readonly type: BoardCellType.GAME_OVER_BOMB;
  readonly isMarkedSuspect: boolean
  readonly bombOutcome: BombOutcomeType
}

export type GameBoardCell = 
  CoveredCell |
  BombMarkerCell |
  KnownSafeCell |
  LatestSafeCell |
  GameOverSafeCell |
  GameOverBombCell;

export interface GameBoardState
{
  readonly setupOptions: SetupOptions
  readonly boardContent: ReadonlyArray<GameBoardCell>;
  readonly safeCellsLeft: number;
}

export enum InteractionStateType
{
  CONFIGURING_GAME = 'Configuring Game',
  TAKING_NEXT_TURN = 'Taking Next Turn',
  OBSERVING_OUTCOME = 'Observing Outcome',
  WAITING_FOR_GAME_STARTED = 'Waiting for Game Started',
  WAITING_FOR_TURN_OUTCOME = 'Waiting for Turn Outcome',
  WAITING_FOR_GAME_ABORTED = 'Waiting for Game Aborted',
}

export interface ConfiguringInteractionState
{
  readonly type: InteractionStateType.CONFIGURING_GAME;
}

export interface TakingTurnInteractionState
{
  readonly type: InteractionStateType.TAKING_NEXT_TURN;
  readonly gameId: string;
  readonly nextTurnId: number;
}

/**
 * In this state, the next game controls are editable, but they do not propagate to the
 * currently displayed game, which remains in sync with displayGameOptions until cleared,
 * which returns to the CONFIGURING_GAME interaction state, where the nextGameOptions are
 * immediately kept in sync with displayGameOptions and a fresh board initial state is 
 * re-rendered anytime the xSize or ySize changes (but not the mine count)
 */
export interface GameOverInteractionState
{
  readonly type: InteractionStateType.OBSERVING_OUTCOME;
  readonly gameId: string;
  readonly finalTurnId: number;
  readonly playerWon: boolean;
}

export interface WaitingForGameStartedState
{
  readonly type: InteractionStateType.WAITING_FOR_GAME_STARTED;
  readonly xSize: number;
  readonly ySize: number;
  readonly mineCount: number;
}

export interface WaitingForTurnOutcomeState {
  readonly type: InteractionStateType.WAITING_FOR_TURN_OUTCOME;
  readonly gameId: string;
  readonly submittedTurnId: number;
  readonly latestMove: CellCoordinates;
}

export interface WaitingForGameAbortedState {
  readonly type: InteractionStateType.WAITING_FOR_GAME_ABORTED;
  readonly gameId: string;
}

export type InteractionState =
  ConfiguringInteractionState
  | TakingTurnInteractionState
  | GameOverInteractionState
  | WaitingForGameAbortedState
  | WaitingForGameStartedState
  | WaitingForTurnOutcomeState
  ;

export type WaitingInteractionState =
  WaitingForGameAbortedState
  | WaitingForGameStartedState
  | WaitingForTurnOutcomeState
  ;

export type PlayerInteractionState =
  ConfiguringInteractionState
  | TakingTurnInteractionState
  | GameOverInteractionState


export interface TakingTurnState
{
  readonly interactionState: TakingTurnInteractionState;
  readonly nextGameOptions: SetupOptions;
  readonly gameBoardState: GameBoardState;
  readonly gameApiAvailable: boolean;
  readonly currentError?: ErrorIndicatingMessages;
}
