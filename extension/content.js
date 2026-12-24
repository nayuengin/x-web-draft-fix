(() => {
  'use strict';

  const HOST = location.hostname;
  if (HOST !== 'x.com' && HOST !== 'pro.x.com') return;

  const GUARD_KEY = Symbol.for('x-draft-fix.v1.installed');
  if (globalThis[GUARD_KEY]) return;
  Object.defineProperty(globalThis, GUARD_KEY, {
    value: true,
    configurable: false,
    enumerable: false,
    writable: false,
  });

  const FLAG_NAME = 'responsive_web_composer_v2_enabled';

  function enableComposerV2(payload) {
    if (!payload || typeof payload !== 'object') return payload;
    const features = payload.features;
    if (!features || typeof features !== 'object') return payload;
    if (features[FLAG_NAME] === true) return payload;

    try {
      if (Object.isFrozen(features) || !Object.isExtensible(features)) {
        const nextFeatures = { ...features, [FLAG_NAME]: true };
        if (Object.isFrozen(payload) || !Object.isExtensible(payload)) {
          return { ...payload, features: nextFeatures };
        }
        payload.features = nextFeatures;
        return payload;
      }
      features[FLAG_NAME] = true;
    } catch {
      // Fail closed without breaking page boot.
    }
    return payload;
  }

  function patchInitialData(data) {
    if (!data || typeof data !== 'object') return data;

    try {
      if (data.featureSwitchPayload && typeof data.featureSwitchPayload === 'object') {
        const patched = enableComposerV2(data.featureSwitchPayload);
        if (patched !== data.featureSwitchPayload) {
          if (Object.isFrozen(data) || !Object.isExtensible(data)) {
            return { ...data, featureSwitchPayload: patched };
          }
          data.featureSwitchPayload = patched;
        }
      } else if (!Object.isFrozen(data) && Object.isExtensible(data)) {
        // Defensive: handle late assignment to data.featureSwitchPayload if it ever occurs.
        let latePayload;
        Object.defineProperty(data, 'featureSwitchPayload', {
          configurable: true,
          enumerable: true,
          get() {
            return latePayload;
          },
          set(nextPayload) {
            latePayload = enableComposerV2(nextPayload);
          },
        });
      }
    } catch {
      // Fail closed without breaking page boot.
    }

    return data;
  }

  // Only install the __INITIAL_DATA__ setter hook when the property is not already non-configurable.
  const existingDesc = Object.getOwnPropertyDescriptor(window, '__INITIAL_DATA__');
  if (existingDesc && existingDesc.configurable === false) {
    try {
      patchInitialData(window.__INITIAL_DATA__);
    } catch {
      // Ignore if unreadable.
    }
    return;
  }

  let currentInitialData =
    existingDesc && 'value' in existingDesc
      ? patchInitialData(existingDesc.value)
      : undefined;

  try {
    Object.defineProperty(window, '__INITIAL_DATA__', {
      configurable: true,
      enumerable: true,
      get() {
        return currentInitialData;
      },
      set(nextData) {
        currentInitialData = patchInitialData(nextData);
      },
    });
  } catch {
    // Fallback if defineProperty is disallowed by page environment.
  }
})();
