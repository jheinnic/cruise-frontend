import {LayoutSubFeature as fromLayout} from './layout.reducer';
import {LayoutActions} from '../actions/layout.actions';

describe('Layout Reducer', () => {
  const show = (name: string, slot = 'navbar') => new LayoutActions.ShowSlotContent({slot, name});
  const hide = (name: string, slot = 'navbar') => new LayoutActions.HideSlotContent({slot, name});

  function apply(...actions: LayoutActions.Actions[]): fromLayout.State {
    return actions.reduce(fromLayout.reducer, fromLayout.initialState);
  }

  describe('unknown action', () => {
    it('should return the initial state', () => {
      const action = {} as any;

      const result = fromLayout.reducer(fromLayout.initialState, action);

      expect(result).toBe(fromLayout.initialState);
    });
  });

  it('shows the most recently offered content', () => {
    const state = apply(show('default'), show('page'));

    expect(state.slotStacks.navbar).toEqual(['default', 'page']);
    expect(fromLayout.getVisibleContent(state.slotStacks.navbar)).toBe('page');
  });

  it('reveals the previous content when the top is hidden', () => {
    const state = apply(show('default'), show('page'), hide('page'));

    expect(fromLayout.getVisibleContent(state.slotStacks.navbar)).toBe('default');
  });

  it('hides content from anywhere in the stack, not only the top', () => {
    const state = apply(show('default'), show('first'), show('second'), hide('first'));

    expect(state.slotStacks.navbar).toEqual(['default', 'second']);
  });

  it('moves content already in the stack to the top when shown again', () => {
    const state = apply(show('a'), show('b'), show('a'));

    expect(state.slotStacks.navbar).toEqual(['b', 'a']);
  });

  it('keeps slots independent', () => {
    const state = apply(show('tabs'), show('tile', 'dialog'));

    expect(fromLayout.getVisibleContent(state.slotStacks.navbar)).toBe('tabs');
    expect(fromLayout.getVisibleContent(state.slotStacks.dialog)).toBe('tile');
  });

  it('returns the same state for no-op shows and hides', () => {
    const shown = apply(show('a'));

    expect(fromLayout.reducer(shown, show('a'))).toBe(shown);
    expect(fromLayout.reducer(shown, hide('missing'))).toBe(shown);
  });

  it('reports no visible content for an empty or unknown slot', () => {
    expect(fromLayout.getVisibleContent(undefined)).toBeUndefined();
    expect(fromLayout.getVisibleContent(apply(show('a'), hide('a')).slotStacks.navbar)).toBeUndefined();
  });
});
