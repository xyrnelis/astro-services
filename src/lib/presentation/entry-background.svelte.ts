import { getContext } from 'svelte';

export const ENTRY_BACKGROUND_KEY = Symbol('entry-background');

/** Layout-local presentation state; calculations do not own form visibility. */
export class EntryBackgroundController {
  #visible = $state(false);

  get visible() { return this.#visible; }
  setVisible(visible: boolean) { this.#visible = visible; }
}

export function getEntryBackground(): EntryBackgroundController {
  const background = getContext<EntryBackgroundController>(ENTRY_BACKGROUND_KEY);
  if (!background) throw new Error('Entry background context is missing.');
  return background;
}
