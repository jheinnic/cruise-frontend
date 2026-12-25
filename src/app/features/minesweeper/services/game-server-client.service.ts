import {Inject, Injectable} from '@angular/core';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {concat, Observable, of, Subject, TimeoutError} from 'rxjs';
import {catchError, concatMap, map, share, timeout} from 'rxjs/operators';
import {
  IGameCreatedDto, IPlayerTurnOutcomeDto, IRevealedCellContent, PlayerStatus
} from '@jchptf/minesweeper-contract';

import {mineSweeperApiUrl} from '../../../../environments/environment';
import {
  CellCoordinates, CreateGame, CreateGameError, FinalMoveAccepted, GameClientEvent, GameCreated, isCreateGame,
  MoveAccepted, SubmitMove, SubmitMoveError
} from '../store/models';
import { CreateGameFailed, createGameFailed, GameConcluded, gameConcluded, GameContinued, gameContinued, NewGameCreated, newGameCreated, ServiceIsOffline, serviceIsOnline, ServiceIsOnline, SubmitMoveFailed, submitMoveFailed } from '../store/actions/minesweeper.actions';

// Generous on purpose: a request abandoned by timeout may still have been applied by the
// server, so a timeout means "outcome unknown", not "rejected".
const CREATE_GAME_TIMEOUT = 10000;
const SUBMIT_MOVE_TIMEOUT = 10000;

/**
 * Client-side command handler for the minesweeper game server.
 *
 * Callers send commands (CreateGame, SubmitMove) and observe the resulting events on events$.
 * Commands are processed one at a time, in the order sent.  Request and reply DTOs, the
 * endpoint URL and HTTP details never leave this class.  A failed command becomes a
 * ServiceError event; it never ends the events$ stream.
 */
@Injectable()
export class GameServerClient {
  private readonly commands = new Subject<CreateGame | SubmitMove>();

  public readonly events$: Observable<GameClientEvent | ServiceIsOnline | ServiceIsOffline>;

  public constructor(
    @Inject(HttpClient) private readonly httpClient: HttpClient,
    @Inject(mineSweeperApiUrl) private readonly apiUrl: string
  ) {
    this.events$ = concat(
      of(serviceIsOnline()),
      this.commands.pipe(
        concatMap(command => this.handle(command)),
        share()
      )
    ).pipe(
      share()
    )
  }

  public sendCreateGame(command: CreateGame): void {
    this.commands.next(command);
  }

  public sendSubmitMove(command: SubmitMove): void {
    this.commands.next(command);
  }

  private handle(command: CreateGame | SubmitMove): Observable<GameClientEvent> {
    if (isCreateGame(command)) {
      return this.createGame(command);
    }
    return this.makeMove(command);
  }

  private createGame(request: CreateGame): Observable<GameCreated | CreateGameError>
  {
    console.log('Sending POST for ', this.apiUrl, request);
    return this.httpClient.post<IGameCreatedDto>(this.apiUrl + '/', request).pipe(
      map((dto: IGameCreatedDto): NewGameCreated => {
        return newGameCreated({
          resultOk: true,
          gameBoardId: dto.gameBoardId,
          firstTurnId: dto.firstTurnId,
          xSize: dto.xSize,
          ySize: dto.ySize,
          safeCellsLeft: dto.safeCellsLeft
        });
      }),
      timeout(CREATE_GAME_TIMEOUT),
      catchError(
        (err: any) => of<CreateGameFailed>(
          createGameFailed({
            resultOk: false,
            message: describeError(err),
            commandFailed: request
          })
        )
      )
    );
  }

  private makeMove(request: SubmitMove): Observable<GameContinued | GameConcluded | SubmitMoveError>
  {
    console.log('Sending PUT for', this.apiUrl, request);
    return this.httpClient.put<IPlayerTurnOutcomeDto>(this.apiUrl + '/', request).pipe(
      map(
        (dto: IPlayerTurnOutcomeDto): GameContinued | GameConcluded | SubmitMoveError => {
          switch (dto.playerStatus) {
            case PlayerStatus.PLAYING: {
              return gameContinued({
                resultOk: true,
                gameOver: false,
                gameBoardId: dto.gameBoardId,
                afterTurnId: dto.afterTurnId,
                nextTurnId: dto.nextTurnId,
                safeCellsLeft: dto.safeCellsLeft,
                location: { xCell: request.xCell, yCell: request.yCell },
                cellsRevealed: dto.cellsRevealed.map(
                  (cell: IRevealedCellContent) => {
                    return {
                      xCell: cell.xCell,
                      yCell: cell.yCell,
                      adjacentBombCount: cell.content
                    };
                  }
                )
              });
            }
            case PlayerStatus.DEFEATED:
            case PlayerStatus.WINNER: {
              return mapGameOverReplyDto(dto, { xCell: request.xCell, yCell: request.yCell });
            }
            default: {
              throw new Error(`Unable to recognize player status <${dto.playerStatus}>`);
            }
          }
        }
      ),
      timeout(SUBMIT_MOVE_TIMEOUT),
      catchError(
        (err: any) => of<SubmitMoveFailed>(
          submitMoveFailed({
            resultOk: false,
            message: describeError(err),
            commandFailed: request,
            isGameStillValid: true
          })
        )
      )
    );
  }
}


function mapGameOverReplyDto(
  dto: IPlayerTurnOutcomeDto, location: CellCoordinates
): GameConcluded {
  const playerWins = dto.playerStatus === PlayerStatus.WINNER;
  return gameConcluded({
    resultOk: true,
    gameOver: true,
    gameBoardId: dto.gameBoardId,
    afterTurnId: dto.afterTurnId,
    playerWins: playerWins,
    location: location,
    safeCellsLeft: dto.safeCellsLeft,
    cellsRevealed: dto.cellsRevealed.filter(
      (cell: IRevealedCellContent) => {
        return cell.content < 9;
      }
    ).map(
      (cell: IRevealedCellContent) => {
        return {
          xCell: cell.xCell,
          yCell: cell.yCell,
          adjacentBombCount: cell.content
        };
      }
    ),
    bombLocations: dto.cellsRevealed.filter(
      (cell: IRevealedCellContent) => {
        return cell.content === 9;
      }
    ).map(
      (cell: IRevealedCellContent) => {
        return {
          xCell: cell.xCell,
          yCell: cell.yCell,
        };
      }
    )
  });
}

/**
 * Prefer the server's own explanation.  NestJS puts it in the error body's message, which
 * HttpErrorResponse.message (a generic "Http failure response for ...") does not include.
 */
function describeError(err: any): string {
  if (err instanceof TimeoutError) {
    return 'No reply from the game server in time; the outcome of the request is unknown.';
  }
  if (err instanceof HttpErrorResponse) {
    const body = err.error;
    if (body && (typeof body.message === 'string')) {
      return body.message;
    }
    if (body && body.message) {
      return JSON.stringify(body.message);
    }
    if (err.status === 0) {
      return `Game server unreachable: ${err.message}`;
    }
  }
  return (err && err.message) ? err.message : String(err);
}

