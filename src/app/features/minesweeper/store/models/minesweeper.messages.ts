/**
 * Command Payloads
 */

import { CellCoordinates, BombCellCoordinates, SafeCellCoordinates } from "./minesweeper.values";

/** Body of `POST /game/`. */
export interface CreateGame {
   /** At least 3. */
   readonly xSize: number;

   /** At least 3. */
   readonly ySize: number;

   /** At least 1, and fewer than xSize * ySize. */
   readonly mineCount: number;
}


/** Body of `PUT /game/`. */
export interface SubmitMove {
   /** Must match the nextTurnId from the previous reply. Positive 32-bit integer. */
   readonly turnId: number;

   /** Zero-based column. */
   readonly xCell: number;

   /** Zero-based row. */
   readonly yCell: number;
}

export function isCreateGame(command: CreateGame|SubmitMove): command is CreateGame {
   return "mineCount" in command
}

export function isSubmitMove(command: CreateGame|SubmitMove): command is SubmitMove {
   return "turnId" in command
}


/**
 * Event Payloads
 */

export interface GameCreated {
   readonly resultOk: true;

   readonly gameBoardId: string;

   readonly firstTurnId: number;

   readonly xSize: number;

   readonly ySize: number;

   readonly safeCellsLeft: number;
}


export interface SafeMoveAccepted {
   readonly resultOk: true;

   readonly gameOver: false;

   readonly gameBoardId: string;

   /** The turnId of the move this event answers. */
   readonly afterTurnId: number;

   readonly nextTurnId: number;

   readonly location: CellCoordinates;

   readonly safeCellsLeft: number;

   readonly cellsRevealed: ReadonlyArray<SafeCellCoordinates>;
}

export interface FinalMoveAccepted {
   readonly resultOk: true;

   readonly gameOver: true;

   readonly gameBoardId: string;
   
   /** The turnId of the move this event answers. */
   readonly afterTurnId: number;

   readonly playerWins: boolean;

   readonly location: CellCoordinates;

   readonly safeCellsLeft: number;

   readonly cellsRevealed: ReadonlyArray<SafeCellCoordinates>;

   readonly bombLocations: ReadonlyArray<BombCellCoordinates>;
}

export type MoveAccepted = SafeMoveAccepted | FinalMoveAccepted

export interface ServiceError {
   readonly resultOk: false;

   readonly message: string

   readonly commandFailed: CreateGame | SubmitMove
}

export interface CreateGameError extends ServiceError {
   readonly commandFailed: CreateGame
}

export interface SubmitMoveError extends ServiceError {
   readonly commandFailed: SubmitMove

   readonly isGameStillValid: boolean
}

/** Every event the game client publishes on its events$ stream. */
export type GameClientEvent = GameCreated | MoveAccepted | CreateGameError | SubmitMoveError

export function isServiceError(event: GameClientEvent): event is CreateGameError | SubmitMoveError {
   return ! event.resultOk
}

export function isGameCreated(event: GameClientEvent): event is GameCreated {
   return "firstTurnId" in event
}

export function isMoveAccepted(event: GameClientEvent): event is MoveAccepted {
   return "gameOver" in event
}