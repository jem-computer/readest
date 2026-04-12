import { describe, it, expect, beforeEach } from 'vitest';
import {
  getSubscriptionPlan,
  getUserProfilePlan,
  getStoragePlanData,
  getTranslationPlanData,
  getDailyTranslationPlanData,
} from '../../utils/access';

// When a custom sync server is configured, AuthContext hands out a synthetic
// 'local' token. `jwtDecode` throws on non-JWT strings, so every access.ts
// function that decodes a token must defend against that and fall back to
// the free-plan defaults rather than crashing the quota widget.
describe('access.ts token decoding with non-JWT tokens', () => {
  beforeEach(() => {
    // jsdom's localStorage can be flaky under this repo's test setup; give
    // getDailyUsage() a working store so getTranslationPlanData doesn't trip
    // on unrelated errors while we assert jwtDecode safety.
    const store = new Map<string, string>();
    const mockStorage: Storage = {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => {
        store.set(key, String(value));
      },
      removeItem: (key) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
      key: (i) => Array.from(store.keys())[i] ?? null,
      get length() {
        return store.size;
      },
    };
    Object.defineProperty(globalThis, 'localStorage', {
      value: mockStorage,
      configurable: true,
    });
  });

  const invalidTokens = ['local', '', 'not-a-jwt'];

  for (const token of invalidTokens) {
    describe(`token=${JSON.stringify(token)}`, () => {
      it('getSubscriptionPlan returns "free" without throwing', () => {
        expect(() => getSubscriptionPlan(token)).not.toThrow();
        expect(getSubscriptionPlan(token)).toBe('free');
      });

      it('getUserProfilePlan returns "free" without throwing', () => {
        expect(() => getUserProfilePlan(token)).not.toThrow();
        expect(getUserProfilePlan(token)).toBe('free');
      });

      it('getStoragePlanData returns free-plan defaults without throwing', () => {
        expect(() => getStoragePlanData(token)).not.toThrow();
        const data = getStoragePlanData(token);
        expect(data.plan).toBe('free');
        expect(data.usage).toBe(0);
        expect(typeof data.quota).toBe('number');
      });

      it('getTranslationPlanData returns free-plan defaults without throwing', () => {
        expect(() => getTranslationPlanData(token)).not.toThrow();
        const data = getTranslationPlanData(token);
        expect(data.plan).toBe('free');
        expect(typeof data.usage).toBe('number');
        expect(typeof data.quota).toBe('number');
      });

      it('getDailyTranslationPlanData returns free-plan defaults without throwing', () => {
        expect(() => getDailyTranslationPlanData(token)).not.toThrow();
        const data = getDailyTranslationPlanData(token);
        expect(data.plan).toBe('free');
        expect(typeof data.quota).toBe('number');
      });
    });
  }
});
