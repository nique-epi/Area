import { performance as nodePerformance } from 'node:perf_hooks';
import {
  ReadableStream,
  TransformStream,
  WritableStream,
} from 'node:stream/web';
import { requireOptionalNativeModule } from 'expo-modules-core';

import appJson from './app.json';

require('expo/src/winter');

Object.assign(performance, {
  markResourceTiming: nodePerformance.markResourceTiming.bind(nodePerformance),
});

for (const [name, value] of Object.entries({
  ReadableStream,
  TransformStream,
  WritableStream,
})) {
  Object.defineProperty(globalThis, name, {
    value,
    configurable: true,
    writable: true,
  });
}

const { fetch } = require('undici');

Object.defineProperty(globalThis, 'fetch', {
  value: fetch,
  configurable: true,
  writable: true,
});

globalThis.expo.modules.ExponentConstants = {
  ...requireOptionalNativeModule('ExponentConstants'),
  executionEnvironment: 'bare',
  manifest: appJson.expo,
};
