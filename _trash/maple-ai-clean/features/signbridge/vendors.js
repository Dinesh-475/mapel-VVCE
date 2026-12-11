(function (global) {
  'use strict';

  const loading = new Map();

  function loadScript(url, available) {
    if (typeof global[available] !== 'undefined') return Promise.resolve();
    if (loading.has(url)) return loading.get(url);

    const promise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.onload = () => typeof global[available] !== 'undefined'
        ? resolve()
        : reject(new Error(`${available} did not initialize`));
      script.onerror = () => reject(new Error(`Could not load ${available}`));
      document.head.appendChild(script);
    }).catch((error) => {
      loading.delete(url);
      throw error;
    });

    loading.set(url, promise);
    return promise;
  }

  global.SignBridgeVendors = Object.freeze({
    loadHands: () => loadScript(
      'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js',
      'Hands',
    ),
    async loadPDF() {
      await loadScript(
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
        'pdfjsLib',
      );
      global.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      return global.pdfjsLib;
    },
  });
})(window);
