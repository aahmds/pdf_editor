import '@testing-library/jest-dom';
import { beforeEach } from 'vitest';

// Node >= 22 ships a native (and empty) `globalThis.localStorage` that shadows
// jsdom's Storage implementation, so `.clear()`, `.setItem()`, etc. become
// undefined under recent Node versions. We rebind in-memory implementations on
// `Storage.prototype` and give each test a fresh instance — this keeps
// `vi.spyOn(Storage.prototype, ...)` working everywhere.

const STORE = Symbol('store');

interface StoredInstance extends Storage {
  [STORE]: Record<string, string>;
}

function makeStorage(): Storage {
  const instance = Object.create(Storage.prototype) as StoredInstance;
  instance[STORE] = {};
  return instance;
}

Object.defineProperty(Storage.prototype, 'length', {
  configurable: true,
  get(this: StoredInstance) {
    return Object.keys(this[STORE] ?? {}).length;
  },
});
Storage.prototype.clear = function (this: StoredInstance) {
  this[STORE] = {};
};
Storage.prototype.getItem = function (this: StoredInstance, key: string) {
  const store = this[STORE] ?? {};
  return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
};
Storage.prototype.key = function (this: StoredInstance, index: number) {
  return Object.keys(this[STORE] ?? {})[index] ?? null;
};
Storage.prototype.removeItem = function (this: StoredInstance, key: string) {
  delete (this[STORE] ?? {})[key];
};
Storage.prototype.setItem = function (this: StoredInstance, key: string, value: string) {
  (this[STORE] ??= {})[key] = String(value);
};

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: makeStorage(),
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: makeStorage(),
  });
});
