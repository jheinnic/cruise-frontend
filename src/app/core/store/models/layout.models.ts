export namespace LayoutModels {
  /** Identifies one piece of registered content offered to one slot. */
  export interface SlotContentRef {
    readonly slot: string;
    readonly name: string;
  }

  export interface State {
    /**
     * For each slot, the names of the content currently asking to be shown there.  The last
     * name is the visible one.  Names resolve to live templates through SlotContentRegistry,
     * so this state holds only plain, serializable data.
     */
    readonly slotStacks: { readonly [slot: string]: ReadonlyArray<string> };
  }
}
