import {asapScheduler, MonoTypeOperatorFunction} from 'rxjs';
import {observeOn} from 'rxjs/operators';

/**
 * Re-emits each value in a microtask, after any change detection pass that is running.
 * Use it on store state that a template renders through the async pipe.
 *
 * Slot content dispatches from lifecycle hooks (show on init, a [caiDialogOpen] change, hide
 * on destroy), so slot state can change while Angular is still checking the page that holds
 * the content.  The layout above that page has been checked already, and because it is OnPush
 * the mark its async pipe sets is cleared when its check finishes.  The new value would then
 * sit unrendered until some unrelated event, with no error even in dev mode.  Delivered in a
 * microtask, it arrives after the pass, and zone.js runs another pass for it.
 */
export function afterCurrentCheck<T>(): MonoTypeOperatorFunction<T>
{
  return observeOn(asapScheduler);
}
