import {Portal} from '@angular/cdk/portal';

import {SlotContentRegistry} from './slot-content-registry.service';

describe('SlotContentRegistry', () => {
  let registry: SlotContentRegistry;
  const portalA = {} as Portal<any>;
  const portalB = {} as Portal<any>;

  beforeEach(() => {
    registry = new SlotContentRegistry();
  });

  it('looks up a registered portal by name', () => {
    registry.register('a', portalA);

    expect(registry.lookup('a')).toBe(portalA);
    expect(registry.lookup('missing')).toBeUndefined();
    expect(registry.lookup(undefined)).toBeUndefined();
  });

  it('refuses a second portal under a name already in use', () => {
    registry.register('a', portalA);

    expect(() => registry.register('a', portalA)).not.toThrow();
    expect(() => registry.register('a', portalB)).toThrow();
  });

  it('unregisters only the portal that registered the name', () => {
    registry.register('a', portalA);
    registry.unregister('a', portalB);

    expect(registry.lookup('a')).toBe(portalA);

    registry.unregister('a', portalA);

    expect(registry.lookup('a')).toBeUndefined();
  });

  it('lets a watcher see a name registered after it started watching', () => {
    const seen: Array<Portal<any> | undefined> = [];
    const subscription = registry.watch('late').subscribe((portal) => seen.push(portal));

    registry.register('other', portalB);
    registry.register('late', portalA);
    registry.unregister('late', portalA);
    subscription.unsubscribe();

    expect(seen).toEqual([undefined, portalA, undefined]);
  });
});
