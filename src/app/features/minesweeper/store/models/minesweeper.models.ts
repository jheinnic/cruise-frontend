import {PlayerStatus} from '../../dto/replies/player-status.enum';
import {Omit} from 'simplytyped';

export interface SetupOptions
{
  readonly xSize: number;
  readonly ySize: number;
  readonly mineCount: number;
}

export enum BoardCellType {
  COVERED,
  BOMB_MARKER,
  KNOWN_SAFE,
  LATEST_SAFE,
  GAME_OVER_SAFE,
  GAME_OVER_BOMB
}

export enum BombOutcomeType {
  CORRECT_FIND,
  WRONG_MARKER,
  MISSED_BOMB,
  DETONATED,
}

export interface CellCoordinates {
  readonly xCell: number;
  readonly yCell: number;
}

export interface SafeCell { 
  readonly adjacentBombCount: number;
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

export interface KnownSafeCell extends CellCoordinates, SafeCell
{
  readonly type: BoardCellType.KNOWN_SAFE;
}

export interface LatestSafeCell extends CellCoordinates, SafeCell
{
  readonly type: BoardCellType.LATEST_SAFE;
  readonly thisMove: boolean
}

export interface GameOverSafeCell extends CellCoordinates, SafeCell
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
  readonly boardContent: ReadonlyArray<GameBoardCell>;
  readonly safeCellsLeft: number;
  // readonly latestMove?: CellCoordinates;
}

export enum GameDisplayType
{
  BLANK,
  ONLINE,
  OFFLINE
}

export interface BlankGameDisplay
{
  readonly type: GameDisplayType.BLANK;
}

export interface OnlineGameDisplay
{
  readonly type: GameDisplayType.ONLINE;
  readonly options: SetupOptions;
}

export interface OfflineGameDisplay
{
  readonly type: GameDisplayType.OFFLINE;
  readonly options: SetupOptions;
  readonly isLastOutcome: boolean;
}

export type GameDisplay =
  BlankGameDisplay |
  OnlineGameDisplay |
  OfflineGameDisplay;

export enum InteractionStateType
{
  CONFIGURING_GAME,
  TAKING_NEXT_TURN,
  WAITING_FOR_SERVER,
  OBSERVING_OUTCOME
}

export enum PendingOperationType
{
  BEGIN_GAME,
  TURN_OUTCOME,
  ABORT_GAME,
  // RESUME_GAME
}

export interface InactiveInteractionState
{
  readonly type: InteractionStateType.CONFIGURING_GAME;
  // readonly previousGame?: GameOutcome;
}

export interface ThinkingInteractionState
{
  readonly type: InteractionStateType.TAKING_NEXT_TURN;
  readonly nextTurnId: number;
}

export interface WaitingInteractionState
{
  readonly type: InteractionStateType.WAITING_FOR_SERVER;
  readonly expectedTurnId: number;
  readonly operationType: PendingOperationType;
}

export interface WaitingForTurnOutcomeState extends WaitingInteractionState {
  readonly operationType: PendingOperationType.TURN_OUTCOME;
  readonly latestMove: CellCoordinates;
}

export interface WaitingForBeginGameState extends WaitingInteractionState {
  readonly operationType: PendingOperationType.BEGIN_GAME;
}

export interface WaitingForAbortGameState extends WaitingInteractionState {
  readonly operationType: PendingOperationType.ABORT_GAME;
}

export type InteractionState =
  InactiveInteractionState
  | ThinkingInteractionState
  | WaitingForAbortGameState
  | WaitingForBeginGameState
  | WaitingForTurnOutcomeState
  ;


export interface TurnOutcome {
  readonly afterTurnId: number;
  readonly nextTurnId: number;
  readonly safeCellsLeft: number;
  readonly cellsRevealed: ReadonlyArray<GameBoardCell>;
}

export interface GameOutcome {
  readonly xSize: number;
  readonly ySize: number;
  readonly boardContent: ReadonlyArray<GameBoardCell>;
  readonly safeCellsLeft: number;
  readonly latestMove?: CellCoordinates;
}

export interface GameProgress extends GameOutcome {
  readonly interactionStateType: InteractionStateType;
}
