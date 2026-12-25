import {Action, ActionCreator, createAction, props, union} from '@ngrx/store';
import {
  CellCoordinates, CreateGame, CreateGameError, FinalMoveAccepted, GameCreated, SafeMoveAccepted, ServiceError, SetupOptions, SubmitMove,
  SubmitMoveError
} from '../models';
import { ObjectType } from 'simplytyped';

export type TypedAction<T extends string> = {
  readonly type: T;
};

export type ActionFactory<T extends string, P extends object> = ActionCreator<T, (props: P) => P & TypedAction<T>>

export type ActionFor<T extends string, P extends object = object> = object extends P
  ? TypedAction<T>
  : ObjectType<ReturnType<ActionFactory<T, P>>>;

/**
 * Each action is named for the event it records, prefixed by its source:
 * [MinesweeperUI] for user interactions, [GameClient] for the game server conversation.
 */
export enum MinesweeperActionTypes
{
  NextGameOptionsChanged = '[MinesweeperUI] Next Game Columns Changed',
  GameCellClicked = '[MinesweeperUI] Cell Clicked',
  BeginGameClicked = '[MinesweeperUI] Begin Game Clicked',
  AbortGameClicked = '[MinesweeperUI] Abort Game Clicked',
  CloseGameClicked = '[MinesweeperUI] Close Game Clicked',


  CreateGameCommandSent = '[GamePlaySaga] New Game Requested',
  CreateGameCommandNotSent = '[GamePlaySaga] New Game Not Requested',
  PlayerMoveCommandSent = '[GamePlaySaga] Move Submitted',
  PlayerMoveCommandNotSent = '[GamePlaySaga] Move Not Submitted',


  NewGameCreated = '[GameClient] New Game Created',
  CreateGameFailed = '[GameClient] New Game Command Failed',
  GameContinued = '[GameClient] Game Continued',
  GameConcluded = '[GameClient] Game Concluded',
  SubmitMoveFailed = '[GameClient] Submit Move Command Failed',

  ServiceOffline = '[GameClient] Is Not Available',
  ServiceOnline = '[GameClient] Is Available'
}

/*export class NextGameOptionsChanged implements Action
{
  public readonly type = MinesweeperActionTypes.NextGameOptionsChanged;

  constructor(public readonly payload: SetupOptions) {
  }
}*/
export const nextGameOptionsChanged = createAction(
  MinesweeperActionTypes.NextGameOptionsChanged, props<SetupOptions>())
export type NextGameOptionsChanged =
  ActionFor<MinesweeperActionTypes.NextGameOptionsChanged, SetupOptions>

  /*
export class BeginGameClicked implements Action
{
  public readonly type = MinesweeperActionTypes.BeginGameClicked;

  constructor() { }
}*/
export const beginGameClicked = createAction(
  MinesweeperActionTypes.BeginGameClicked, props<SetupOptions>())
export type BeginGameClicked =
  ActionFor<MinesweeperActionTypes.BeginGameClicked, SetupOptions>

/*
export class CellClicked implements Action
{
  public readonly type = MinesweeperActionTypes.CellClicked;

  constructor(public readonly payload: CellCoordinates) { }
}
*/
export const gameCellClicked = createAction(
  MinesweeperActionTypes.GameCellClicked, props<CellCoordinates>())
export type GameCellClicked =
 ActionFor<MinesweeperActionTypes.GameCellClicked, CellCoordinates>

/*
export class AbortGameClicked implements Action
{
  public readonly type = MinesweeperActionTypes.AbortGameClicked;

  constructor() { }
}
*/
export const abortGameClicked = createAction(
  MinesweeperActionTypes.AbortGameClicked)
export type AbortGameClicked =
 ActionFor<MinesweeperActionTypes.AbortGameClicked>


export const closeGameClicked = createAction(
  MinesweeperActionTypes.CloseGameClicked)
export type CloseGameClicked =
 ActionFor<MinesweeperActionTypes.CloseGameClicked>


/** The CreateGame command has been sent to the game server. */
/*
export class NewGameRequested implements Action
{
  public readonly type = MinesweeperActionTypes.NewGameRequested;

  constructor(public readonly payload: CreateGame) { }
}
*/
export const createGameCommandSent = createAction(
  MinesweeperActionTypes.CreateGameCommandSent, props<CreateGame>())
export type CreateGameCommandSent =
  ActionFor<MinesweeperActionTypes.CreateGameCommandSent, CreateGame>

export const createGameCommandNotSent = createAction(
  MinesweeperActionTypes.CreateGameCommandNotSent, props<CreateGame>())
export type CreateGameCommandNotSent =
  ActionFor<MinesweeperActionTypes.CreateGameCommandNotSent, CreateGame>

/*
export class MoveSubmitted implements Action
{
  public readonly type = MinesweeperActionTypes.MoveSubmitted;

  constructor(public readonly payload: SubmitMove) { }
}
*/
export const playerMoveCommandSent = createAction(
  MinesweeperActionTypes.PlayerMoveCommandSent, props<SubmitMove>())
export type PlayerMoveCommandSent =
  ActionFor<MinesweeperActionTypes.PlayerMoveCommandSent, SubmitMove>

export const playerMoveCommandNotSent = createAction(
  MinesweeperActionTypes.PlayerMoveCommandNotSent, props<SubmitMove>())
export type PlayerMoveCommandNotSent =
  ActionFor<MinesweeperActionTypes.PlayerMoveCommandNotSent, SubmitMove>


/**
 * Game API Client Events
 */

/*
export class NewGameCreated implements Action
{
  public readonly type = MinesweeperActionTypes.NewGameCreated;

  constructor(public readonly payload: GameCreated) { }
}
*/
export const newGameCreated = createAction(
  MinesweeperActionTypes.NewGameCreated, props<GameCreated>())
export type NewGameCreated =
  ActionFor<MinesweeperActionTypes.NewGameCreated, GameCreated>

export const createGameFailed = createAction(
  MinesweeperActionTypes.CreateGameFailed, props<CreateGameError>())
export type CreateGameFailed =
  ActionFor<MinesweeperActionTypes.CreateGameFailed, CreateGameError>

/*
export class GameContinued implements Action
{
  public readonly type = MinesweeperActionTypes.GameContinued;

  constructor(public readonly payload: SafeMoveAccepted) { }
}
*/
export const gameContinued = createAction(
  MinesweeperActionTypes.GameContinued, props<SafeMoveAccepted>())
export type GameContinued =
  ActionFor<MinesweeperActionTypes.GameContinued, SafeMoveAccepted>

/*
export class GameConcluded implements Action
{
  public readonly type = MinesweeperActionTypes.GameConcluded;

  constructor(public readonly payload: FinalMoveAccepted) { }
}
*/
export const gameConcluded = createAction(
  MinesweeperActionTypes.GameConcluded, props<FinalMoveAccepted>())
export type GameConcluded =
  ActionFor<MinesweeperActionTypes.GameConcluded, FinalMoveAccepted>

export const submitMoveFailed = createAction(
  MinesweeperActionTypes.SubmitMoveFailed, props<SubmitMoveError>())
export type SubmitMoveFailed =
  ActionFor<MinesweeperActionTypes.SubmitMoveFailed, SubmitMoveError>

export const serviceIsOffline = createAction(
  MinesweeperActionTypes.ServiceOffline)
export type ServiceIsOffline =
  ActionFor<MinesweeperActionTypes.ServiceOffline>

export const serviceIsOnline = createAction(
  MinesweeperActionTypes.ServiceOnline)
export type ServiceIsOnline =
  ActionFor<MinesweeperActionTypes.ServiceOnline>

/** The SubmitMove command has been sent to the game server. */
export class CommandRejected implements Action
{
  public readonly type = MinesweeperActionTypes.CreateGameFailed;

  constructor(public readonly payload: ServiceError) { }
}

const allActions = union({
  nextGameOptionsChanged,
  beginGameClicked,
  gameCellClicked,
  abortGameClicked,
  closeGameClicked,
  createGameCommandSent,
  createGameCommandNotSent,
  playerMoveCommandSent,
  playerMoveCommandNotSent,
  newGameCreated,
  createGameFailed,
  gameContinued,
  gameConcluded,
  submitMoveFailed,
  serviceIsOffline,
  serviceIsOnline,
})

export type MinesweeperActions = typeof allActions

export type ErrorIndicatingMessages = CreateGameCommandNotSent | NewGameCreated | CreateGameFailed | PlayerMoveCommandNotSent | GameContinued | GameConcluded | SubmitMoveFailed

