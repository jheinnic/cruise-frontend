import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { combineLatest, Observable, Subscription } from 'rxjs';
import { distinctUntilChanged, map, take } from 'rxjs/operators';

import {
  beginGameClicked,
  nextGameOptionsChanged
} from '../store/actions/minesweeper.actions';
import {
  selectPlayerMayStartGame,
  selectNextGameOptions,
  State,
  selectCurrentGameStatus
} from '../store/reducers/minesweeper.reducer';
import { SetupOptions } from '../store/models/minesweeper.models';
import { CurrentGamePhase } from '../store/models';

interface CreateGameFormViewModel {
  playerMayStart: boolean
}

@Component({
  selector: 'cai-create-game-form',
  templateUrl: './create-game-form.component.html',
  styleUrls: ['./create-game-form.component.css']
})
export class CreateGameFormComponent implements OnInit, OnDestroy {
  public readonly optionsForm: FormGroup;

  public readonly vm$: Observable<CreateGameFormViewModel | false>

  /** False while a game is in progress or waiting on the server, or the options are invalid. */
  public readonly mayStartGame$: Observable<boolean>;

  public readonly nextSetupOptions$: Observable<SetupOptions>;

  private readonly subscriptions = new Subscription();

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly store: Store<State>
  ) {
    this.vm$ = combineLatest(
      this.store.select(selectCurrentGameStatus).pipe(
        distinctUntilChanged()
      ),
      this.store.select(selectPlayerMayStartGame).pipe(
        distinctUntilChanged()
      )
    ).pipe(
      map(
        ([currentStatus, playerMayStart]) => {
          if (currentStatus !== CurrentGamePhase.NO_CURRENT_GAME) {
            return false;
          }

          return {
            playerMayStart
          };
        }
      )
    )
    this.nextSetupOptions$ = this.store.select(selectNextGameOptions);

    this.optionsForm = this.formBuilder.group({
      xSize: [3, [Validators.required, Validators.min(3)]],
      ySize: [3, [Validators.required, Validators.min(3)]],
      mineCount: [1, [Validators.required, Validators.min(1)]]
    });
  }

  public ngOnInit(): void {
    // Hydrate the form once from the store; use patchValue so emitEvent: false
    // avoids immediately dispatching nextGameOptionsChanged right back to the store.
    this.subscriptions.add(
      this.store
        .select(selectNextGameOptions)
        .pipe(take(1))
        .subscribe((value: SetupOptions) => {
          this.optionsForm.patchValue(value, { emitEvent: false });
        })
    );

    this.subscriptions.add(
      this.optionsForm.valueChanges.subscribe((value: SetupOptions) => {
        this.store.dispatch(nextGameOptionsChanged(value));
      })
    );
  }

  public ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  public beginGame(): void {
    if (this.optionsForm.invalid) {
      return;
    }

    this.store.dispatch(
      beginGameClicked(this.optionsForm.value as SetupOptions)
    );
  }
}