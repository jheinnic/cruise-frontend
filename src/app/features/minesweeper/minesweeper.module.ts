import {NgModule} from '@angular/core';
import {StoreModule} from '@ngrx/store';
import {EffectsModule} from '@ngrx/effects';

import {SharedModule} from '../../shared/shared.module';
import {MinesweeperRoutingModule} from './minesweeper-routing.module';
import {MinesweeperEffects} from './store/effects/minesweeper.effects';
import {GameClientEffects} from './store/effects/game-client.effects';
import {GameServerClient} from './services/game-server-client.service';
import {MinesweeperComponent} from './minesweeper.component';
import {CreateGameFormComponent} from './create-game-form/create-game-form.component';
import {GameBoardComponent} from './game-board/game-board.component';
import { CellIconPipe } from './game-board/cell-icon.pipe';
import {StatusPanelComponent} from './status-panel/status-panel.component';
import {PlayAgainOptionsComponent} from './play-again-options/play-again-options.component';
import * as fromMinesweeper from './store/reducers/minesweeper.reducer';

@NgModule({
  declarations: [MinesweeperComponent, GameBoardComponent, CreateGameFormComponent, StatusPanelComponent, PlayAgainOptionsComponent, CellIconPipe],
  imports: [
    SharedModule,
    MinesweeperRoutingModule,
    StoreModule.forFeature('minesweeper', fromMinesweeper.reducer, { initialState: fromMinesweeper.initialState }),
    EffectsModule.forFeature([MinesweeperEffects, GameClientEffects])
  ],
  providers: [GameServerClient]
})
export class MinesweeperModule {}
