(function (global) {
  'use strict';

  const activeRequests = new Set();

  function request(path, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeout || 30000);
    activeRequests.add(controller);
    const requestOptions = { ...options, signal: controller.signal };
    delete requestOptions.timeout;

    return global.fetch(path, requestOptions).finally(() => {
      clearTimeout(timeout);
      activeRequests.delete(controller);
    });
  }

  async function post(path, payload, options = {}) {
    const response = await request(path, {
      ...options,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...options.headers },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status})`);
    }
    return data;
  }

  global.MapleAPI = Object.freeze({ request, post });
})(window);
