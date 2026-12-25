import {LayoutActions} from './layout.actions';

describe('LayoutActions', () => {
  it('carries only the slot and content names', () => {
    const action = new LayoutActions.ShowSlotContent({slot: 'navbar', name: 'contacts-tabs'});

    expect(JSON.parse(JSON.stringify(action))).toEqual({
      type: LayoutActions.ActionTypes.ShowSlotContent,
      payload: {slot: 'navbar', name: 'contacts-tabs'}
    });
  });

  it('rejects a missing slot or name', () => {
    expect(() => new LayoutActions.ShowSlotContent({slot: '', name: 'x'})).toThrow();
    expect(() => new LayoutActions.HideSlotContent({slot: 'navbar', name: undefined})).toThrow();
  });
});
