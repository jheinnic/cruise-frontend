import {Action} from '@ngrx/store';

import {LayoutModels} from '../models/layout.models';

export namespace LayoutActions {
  export enum ActionTypes {
    ShowSlotContent = '[Layout] Show Slot Content',
    HideSlotContent = '[Layout] Hide Slot Content'
  }

  /** Moves the named content to the top of its slot's stack, making it the visible one. */
  export class ShowSlotContent implements Action {
    public readonly type = ActionTypes.ShowSlotContent;

    constructor(public readonly payload: LayoutModels.SlotContentRef) {
      assertSlotContentRef(payload);
    }
  }

  /** Removes the named content from its slot's stack, wherever it is in the stack. */
  export class HideSlotContent implements Action {
    public readonly type = ActionTypes.HideSlotContent;

    constructor(public readonly payload: LayoutModels.SlotContentRef) {
      assertSlotContentRef(payload);
    }
  }

  export type Actions = ShowSlotContent | HideSlotContent;

  function assertSlotContentRef(payload: LayoutModels.SlotContentRef) {
    if (!payload || !payload.slot || !payload.name) {
      throw new Error('Slot content actions need both a slot and a content name');
    }
  }
}
