import {LayoutActions} from '../actions/layout.actions';
import {LayoutModels} from '../models/layout.models';

export namespace LayoutSubFeature {
  export type State = LayoutModels.State;

  export const initialState: State = {
    slotStacks: {}
  };

  export function reducer(state: State = initialState, action: LayoutActions.Actions): State {
    switch (action.type) {
      case LayoutActions.ActionTypes.ShowSlotContent: {
        const {slot, name} = action.payload;
        const stack = state.slotStacks[slot] || [];
        if (stack[stack.length - 1] === name) {
          return state;
        }

        return withSlotStack(state, slot, without(stack, name).concat(name));
      }

      case LayoutActions.ActionTypes.HideSlotContent: {
        const {slot, name} = action.payload;
        const stack = state.slotStacks[slot] || [];
        if (stack.indexOf(name) < 0) {
          return state;
        }

        return withSlotStack(state, slot, without(stack, name));
      }

      default:
        return state;
    }
  }

  export function getSlotStacks(state: State): State['slotStacks'] {
    return state.slotStacks;
  }

  /** The visible content of a slot: the top of its stack, or undefined when it's empty. */
  export function getVisibleContent(stack: ReadonlyArray<string> | undefined): string | undefined {
    return (stack && stack.length > 0) ? stack[stack.length - 1] : undefined;
  }

  function without(stack: ReadonlyArray<string>, name: string): ReadonlyArray<string> {
    return stack.filter((entry: string) => entry !== name);
  }

  function withSlotStack(state: State, slot: string, stack: ReadonlyArray<string>): State {
    return {
      ...state,
      slotStacks: {...state.slotStacks, [slot]: stack}
    };
  }
}
