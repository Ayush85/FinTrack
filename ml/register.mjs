/* eslint-env node */
// Lets Node run the TypeScript in ml/ and src/ directly: resolves imports written without
// an extension (as Metro and Jest expect) to the .ts file.
// Usage: node --experimental-strip-types --import ./ml/register.mjs ml/train.ts
import {register} from 'node:module';

register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  if (spec.startsWith('.') && !/\\.\\w+$/.test(spec)) {
    for (const ext of ['.ts', '/index.ts']) {
      try { return await next(spec + ext, ctx); } catch {}
    }
  }
  return next(spec, ctx);
}`));
