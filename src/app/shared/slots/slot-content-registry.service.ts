import {Injectable} from '@angular/core';
import {Portal} from '@angular/cdk/portal';
import {BehaviorSubject, Observable} from 'rxjs';
import {distinctUntilChanged, map} from 'rxjs/operators';

/**
 * Holds the live portals that slot content directives register, keyed by name.
 *
 * The store records only names (which content is shown in which slot), so its state stays
 * plain, serializable data.  An outlet turns the name it selects from the store into a portal
 * through this registry: call-by-reference rather than putting directive instances in the store.
 */
@Injectable({providedIn: 'root'})
export class SlotContentRegistry
{
  private readonly portals = new BehaviorSubject<ReadonlyMap<string, Portal<any>>>(new Map());

  public register(name: string, portal: Portal<any>): void
  {
    const current = this.portals.getValue();
    const existing = current.get(name);
    if (existing === portal) {
      return;
    }
    if (existing) {
      throw new Error(`Slot content name "${name}" is already registered by another template`);
    }

    const next = new Map(current);
    next.set(name, portal);
    this.portals.next(next);
  }

  /** Removes the entry only if `portal` is the one registered under `name`. */
  public unregister(name: string, portal: Portal<any>): void
  {
    const current = this.portals.getValue();
    if (current.get(name) !== portal) {
      return;
    }

    const next = new Map(current);
    next.delete(name);
    this.portals.next(next);
  }

  public lookup(name: string | undefined): Portal<any> | undefined
  {
    return (name === undefined) ? undefined : this.portals.getValue().get(name);
  }

  /** Emits the portal registered under `name` now, and again whenever that changes. */
  public watch(name: string | undefined): Observable<Portal<any> | undefined>
  {
    return this.portals.pipe(
      map((portals: ReadonlyMap<string, Portal<any>>) => (name === undefined) ? undefined : portals.get(name)),
      distinctUntilChanged()
    );
  }
}
