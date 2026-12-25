import {ActionReducerMap, createFeatureSelector, createSelector} from '@ngrx/store';

import {LayoutSubFeature as fromLayout} from './layout.reducer';
import {ToymodSubFeature as fromToymod} from './toymod.reducer';

export namespace CoreFeature {
  /**
   * We treat each reducer like a table in a database. This means our top level state interface
   * is just a map of keys to inner state types.
   */
  export interface State {
    layout: fromLayout.State;
    toymod: fromToymod.State;
  }

  export const featureKey = 'core';

  /**
   * Our state is composed of a map of action reducer functions.
   * These reducer functions are called with each dispatched action
   * and the current or initial state and return a new immutable state.
   */
  export const reducerMap: ActionReducerMap<State> = {
    layout: fromLayout.reducer,
    toymod: fromToymod.reducer
  };

  export const initialState: Partial<State> = {
    layout: fromLayout.initialState,
    toymod: fromToymod.initialState
  };


  export const selectCoreFeatureState = createFeatureSelector<State>(featureKey);

  /* Sub-Feature Entry Selectors */

  export const selectLayoutState =
    createSelector(selectCoreFeatureState, (state: State) => {
      return state.layout;
    });

  export const selectToymodState =
    createSelector(selectCoreFeatureState, (state: State) => {
      return state.toymod;
    });

  /* Sub-Feature Delegated Selectors */

  export const selectSlotStacks =
    createSelector(selectLayoutState, fromLayout.getSlotStacks);

  /** Selects the name of the content visible in `slot`, or undefined when nothing is offered. */
  export function selectVisibleSlotContent(slot: string) {
    return createSelector(
      selectSlotStacks,
      (stacks: fromLayout.State['slotStacks']) => fromLayout.getVisibleContent(stacks[slot]));
  }
}
