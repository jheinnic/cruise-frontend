import {TestBed} from '@angular/core/testing';
import {HttpClientTestingModule, HttpTestingController} from '@angular/common/http/testing';
import {Subscription} from 'rxjs';
import {IGameCreatedDto, IPlayerTurnOutcomeDto, PlayerStatus} from '@jchptf/minesweeper-contract';

import {mineSweeperApiUrl} from '../../../../environments/environment';
import {CreateGame, GameClientEvent, SubmitMove} from '../store/models';
import {GameServerClient} from './game-server-client.service';

const API_URL = 'http://game.test';
const GAME_URL = API_URL + '/';

const CREATE_GAME: CreateGame = {xSize: 8, ySize: 8, mineCount: 10};
const GAME_CREATED_DTO: IGameCreatedDto = {
  gameBoardId: '6a3c1f4e-0b7d-4c5e-9f2a-1d8e7b6c5a40', firstTurnId: 1, xSize: 8, ySize: 8, safeCellsLeft: 54
};

function move(turnId: number): SubmitMove {
  return {turnId, xCell: 2, yCell: 3};
}

function playingReply(afterTurnId: number): IPlayerTurnOutcomeDto {
  return {
    afterTurnId,
    nextTurnId: afterTurnId + 1,
    playerStatus: PlayerStatus.PLAYING,
    cellsRevealed: [{xCell: 2, yCell: 3, content: 1}],
    safeCellsLeft: 53
  };
}

describe('GameServerClient', () => {
  let client: GameServerClient;
  let http: HttpTestingController;
  let events: GameClientEvent[];
  let subscription: Subscription;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        GameServerClient,
        {provide: mineSweeperApiUrl, useValue: API_URL}
      ]
    });

    client = TestBed.get(GameServerClient);
    http = TestBed.get(HttpTestingController);
    events = [];
    subscription = client.events$.subscribe((event: GameClientEvent) => events.push(event));
  });

  afterEach(() => {
    subscription.unsubscribe();
    http.verify();
  });

  it('publishes GameCreated for a created game', () => {
    client.sendCreateGame(CREATE_GAME);

    const request = http.expectOne(GAME_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(CREATE_GAME);
    request.flush(GAME_CREATED_DTO);

    expect(events).toEqual([
      {resultOk: true, firstTurnId: 1, xSize: 8, ySize: 8, safeCellsLeft: 54}
    ]);
  });

  it('processes commands one at a time, in the order sent', () => {
    client.sendCreateGame(CREATE_GAME);
    client.sendSubmitMove(move(1));

    // The move waits until the game has been created.
    const create = http.expectOne(GAME_URL);
    expect(create.request.method).toBe('POST');
    create.flush(GAME_CREATED_DTO);

    const submit = http.expectOne(GAME_URL);
    expect(submit.request.method).toBe('PUT');
    expect(submit.request.body).toEqual(move(1));
    submit.flush(playingReply(1));

    expect(events.length).toBe(2);
    expect(events[1]).toEqual({
      resultOk: true,
      gameOver: false,
      afterTurnId: 1,
      nextTurnId: 2,
      safeCellsLeft: 53,
      location: {xCell: 2, yCell: 3},
      cellsRevealed: [{xCell: 2, yCell: 3, adjacentBombCount: 1}]
    });
  });

  it('turns a rejection into a ServiceError with the server\'s message, and keeps going', () => {
    client.sendSubmitMove(move(7));
    client.sendSubmitMove(move(8));

    http.expectOne(GAME_URL).flush(
      {statusCode: 406, error: 'Not Acceptable', message: '7 not equal to 8 indicates move is out-of-sequence'},
      {status: 406, statusText: 'Not Acceptable'}
    );
    http.expectOne(GAME_URL).flush(playingReply(8));

    expect(events.length).toBe(2);
    expect(events[0]).toEqual({
      resultOk: false,
      message: '7 not equal to 8 indicates move is out-of-sequence',
      commandFailed: move(7)
    });
    expect(events[1].resultOk).toBe(true);
  });

  it('turns an unrecognized player status into a ServiceError', () => {
    client.sendSubmitMove(move(1));

    http.expectOne(GAME_URL).flush({...playingReply(1), playerStatus: 'paused'});

    expect(events.length).toBe(1);
    expect(events[0].resultOk).toBe(false);
    expect((events[0] as any).message).toContain('paused');
  });

  it('reports a final move with its outcome and the bomb locations', () => {
    client.sendSubmitMove(move(4));

    http.expectOne(GAME_URL).flush({
      afterTurnId: 4,
      nextTurnId: -1,
      playerStatus: PlayerStatus.DEFEATED,
      cellsRevealed: [{xCell: 0, yCell: 0, content: 2}, {xCell: 2, yCell: 3, content: 9}],
      safeCellsLeft: 30
    });

    expect(events).toEqual([{
      resultOk: true,
      gameOver: true,
      afterTurnId: 4,
      playerWins: false,
      location: {xCell: 2, yCell: 3},
      safeCellsLeft: 30,
      cellsRevealed: [{xCell: 0, yCell: 0, adjacentBombCount: 2}],
      bombLocations: [{xCell: 2, yCell: 3}]
    }]);
  });

  it('sends one request per command, however many subscribers there are', () => {
    const secondEvents: GameClientEvent[] = [];
    const second = client.events$.subscribe((event: GameClientEvent) => secondEvents.push(event));

    client.sendCreateGame(CREATE_GAME);

    const requests = http.match(GAME_URL);
    expect(requests.length).toBe(1);
    requests[0].flush(GAME_CREATED_DTO);

    expect(events.length).toBe(1);
    expect(secondEvents).toEqual(events);
    second.unsubscribe();
  });
});
