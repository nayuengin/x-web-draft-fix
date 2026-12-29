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
  const SETTINGS_HOSTS = new Set([
    'x.com',
    'api.x.com',
    'pro.x.com',
    'twitter.com',
    'api.twitter.com',
  ]);
  const SETTINGS_PATHS = new Set([
    '/1.1/help/settings.json',
    '/i/api/1.1/help/settings.json',
  ]);

  const wrappedPayloads = new WeakSet();
  const wrappedInitialData = new WeakSet();

  function patchFeatures(features) {
    if (!features || typeof features !== 'object') return features;
    if (features[FLAG_NAME] === true) return features;

    try {
      if (Object.isFrozen(features) || !Object.isExtensible(features)) {
        return { ...features, [FLAG_NAME]: true };
      }
      features[FLAG_NAME] = true;
    } catch {
      // Fail closed without breaking page boot.
    }
    return features;
  }

  function enableComposerV2(payload) {
    if (!payload || typeof payload !== 'object') return payload;

    try {
      const existing = payload.features;
      const patched = patchFeatures(existing);

      if (Object.isFrozen(payload) || !Object.isExtensible(payload)) {
        return patched !== existing ? { ...payload, features: patched } : payload;
      }

      if (patched !== existing) {
        payload.features = patched;
      }

      if (!wrappedPayloads.has(payload)) {
        const desc = Object.getOwnPropertyDescriptor(payload, 'features');
        if (!desc || desc.configurable !== false) {
          wrappedPayloads.add(payload);
          let currentFeatures = patched;
          Object.defineProperty(payload, 'features', {
            configurable: true,
            enumerable: true,
            get() {
              return currentFeatures;
            },
            set(nextFeatures) {
              currentFeatures = patchFeatures(nextFeatures);
            },
          });
        }
      }
    } catch {
      // Fail closed without breaking page boot.
    }
    return payload;
  }

  function patchInitialData(data) {
    if (!data || typeof data !== 'object') return data;

    try {
      const existing = data.featureSwitchPayload;
      const patched = enableComposerV2(existing);

      if (Object.isFrozen(data) || !Object.isExtensible(data)) {
        return patched !== existing ? { ...data, featureSwitchPayload: patched } : data;
      }

      if (patched !== existing) {
        data.featureSwitchPayload = patched;
      }

      if (!wrappedInitialData.has(data)) {
        const desc = Object.getOwnPropertyDescriptor(data, 'featureSwitchPayload');
        if (!desc || desc.configurable !== false) {
          wrappedInitialData.add(data);
          let currentPayload = patched;
          Object.defineProperty(data, 'featureSwitchPayload', {
            configurable: true,
            enumerable: true,
            get() {
              return currentPayload;
            },
            set(nextPayload) {
              currentPayload = enableComposerV2(nextPayload);
            },
          });
        }
      }
    } catch {
      // Fail closed without breaking page boot.
    }

    return data;
  }

  function isSettingsGetRequest(input, init) {
    try {
      const rawMethod =
        (init && typeof init === 'object' && init.method != null
          ? init.method
          : input && typeof input === 'object' && typeof input.method === 'string'
            ? input.method
            : 'GET');
      if (String(rawMethod).toUpperCase() !== 'GET') return false;

      const rawUrl =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input && typeof input === 'object' && typeof input.url === 'string'
              ? input.url
              : null;
      if (!rawUrl) return false;

      const parsed = new URL(rawUrl, location.href);
      return (
        parsed.protocol === 'https:' &&
        SETTINGS_HOSTS.has(parsed.hostname) &&
        SETTINGS_PATHS.has(parsed.pathname)
      );
    } catch {
      return false;
    }
  }

  async function patchSettingsResponse(res) {
    if (!res || res.status !== 200 || typeof res.clone !== 'function') {
      return res;
    }

    let data;
    try {
      data = await res.clone().json();
    } catch {
      return res;
    }

    if (
      !data ||
      typeof data !== 'object' ||
      !data.config ||
      typeof data.config !== 'object' ||
      Array.isArray(data.config)
    ) {
      return res;
    }

    if (data.config[FLAG_NAME]?.value === true) {
      return res;
    }

    try {
      const patchedData = {
        ...data,
        config: {
          ...data.config,
          [FLAG_NAME]: { value: true },
        },
      };
      const headers = new Headers(res.headers);
      headers.delete('content-encoding');
      headers.delete('content-length');
      if (!headers.has('content-type')) {
        headers.set('content-type', 'application/json; charset=utf-8');
      }
      const patchedRes = new Response(JSON.stringify(patchedData), {
        status: res.status,
        statusText: res.statusText,
        headers,
      });
      if (typeof res.url === 'string' && res.url) {
        try {
          Object.defineProperty(patchedRes, 'url', {
            value: res.url,
            configurable: true,
          });
        } catch {
          // Ignore if non-configurable.
        }
      }
      return patchedRes;
    } catch {
      return res;
    }
  }

  function installSettingsFetchHook() {
    try {
      const origFetch = globalThis.fetch;
      if (typeof origFetch !== 'function') return;

      const desc = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
      if (desc && desc.configurable === false && desc.writable === false) return;

      const wrappedFetch = function patchedFetch(input, init) {
        const promise = origFetch.apply(this, arguments);
        if (!isSettingsGetRequest(input, init)) {
          return promise;
        }
        return Promise.resolve(promise).then(patchSettingsResponse);
      };

      if (desc && desc.configurable === false) {
        globalThis.fetch = wrappedFetch;
      } else {
        Object.defineProperty(globalThis, 'fetch', {
          value: wrappedFetch,
          configurable: true,
          enumerable: desc ? desc.enumerable : true,
          writable: true,
        });
      }
    } catch {
      // Fail closed without breaking page boot.
    }
  }

  installSettingsFetchHook();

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

  const prevGet =
    existingDesc && typeof existingDesc.get === 'function' ? existingDesc.get : null;
  const prevSet =
    existingDesc && typeof existingDesc.set === 'function' ? existingDesc.set : null;

  let currentInitialData;
  try {
    const initialValue = prevGet
      ? prevGet.call(window)
      : existingDesc && 'value' in existingDesc
        ? existingDesc.value
        : undefined;
    currentInitialData = patchInitialData(initialValue);
    if (prevSet && currentInitialData !== initialValue) {
      prevSet.call(window, currentInitialData);
    }
  } catch {
    currentInitialData = undefined;
  }

  try {
    Object.defineProperty(window, '__INITIAL_DATA__', {
      configurable: true,
      enumerable: true,
      get() {
        if (prevGet) {
          try {
            const val = prevGet.call(window);
            if (val?.featureSwitchPayload?.features?.[FLAG_NAME] === true) {
              return val;
            }
            return patchInitialData(val);
          } catch {
            return currentInitialData;
          }
        }
        return currentInitialData;
      },
      set(nextData) {
        const patched = patchInitialData(nextData);
        if (prevSet) {
          try {
            prevSet.call(window, patched);
          } catch {
            // Fall through to local storage.
          }
        }
        currentInitialData = patched;
      },
    });
  } catch {
    // Fallback if defineProperty is disallowed by page environment.
  }
})();
