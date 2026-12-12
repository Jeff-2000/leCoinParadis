const limits = require('./budgets.json');

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'pnpm start -p 3101',
      startServerReadyPattern: 'Ready|Local:',
      url: ['http://127.0.0.1:3101/fr', 'http://127.0.0.1:3101/en'],
      numberOfRuns: 3,
      settings: {
        onlyCategories: ['performance','accessibility'],
        throttlingMethod: 'devtools',
        throttling: {
          requestLatencyMs: limits.rttMs,
          downloadThroughputKbps: limits.downKbps,
          uploadThroughputKbps: limits.upKbps,
          cpuSlowdownMultiplier: 1,
        },
      },
    },
    assert: {
      assertions: {
        'largest-contentful-paint': ['error',{maxNumericValue:limits.lcpMs,aggregationMethod:'pessimistic'}],
        'cumulative-layout-shift': ['error',{maxNumericValue:limits.cls,aggregationMethod:'pessimistic'}],
        'total-byte-weight': ['error',{maxNumericValue:limits.viewKiB*1024,aggregationMethod:'pessimistic'}],
        'resource-summary:script:size': ['error',{maxNumericValue:limits.jsKiB*1024,aggregationMethod:'pessimistic'}],
      }
    },
    upload: { target:'filesystem', outputDir:'.evidence/lighthouse' },
  },
};
