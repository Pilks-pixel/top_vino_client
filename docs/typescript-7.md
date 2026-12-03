# TypeScript 7 compatibility

Investigated on December 3, 2026.

The client uses TypeScript's `tsc` executable in `npm run check-types` and the first step of `npm run build`. Hey API's generator and `typescript-eslint` import TypeScript's JavaScript compiler API. Microsoft documents how to install the TypeScript 7.0.2 executable alongside the TypeScript 6 API for tooling. [Client scripts](../package.json), [Microsoft's side-by-side installation](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6.0)

## Hey API's workaround

The linked comment is from a Hey API maintainer. It recommends trying `@hey-api/openapi-ts@next` and pinning the version that works. The maintainer confirms in the same issue that this change removes the generator's dependency on TypeScript. npm still lists the client's version, `0.99.0`, as `latest`. The `next` tag points to `0.0.0-next-20260930190945`, whose manifest omits the TypeScript peer dependency and requires Node 22.18.0 or later. [Hey API issue and maintainer comment](https://github.com/hey-api/hey-api/issues/4235#issuecomment-4927839115), [npm dist-tags](https://registry.npmjs.org/-/package/@hey-api/openapi-ts/dist-tags), [prerelease manifest](https://registry.npmjs.org/@hey-api/openapi-ts/0.0.0-next-20260930190945)

The client's ESLint configuration also uses `typescript-eslint@8.74.0`. Its regular TypeScript peer range is `>=4.8.4 <6.1.0`, so the Hey API prerelease addresses only one of the client's TypeScript 6 consumers. `typescript-estree` also declares an optional `@typescript/native` peer for its experimental parser, which expects a 7.1 build. Microsoft published a new compiler API in the 7.1 beta with different entry points from the TypeScript 6 API. [ESLint configuration](../eslint.config.js), [typescript-eslint dependency versions](https://typescript-eslint.io/users/dependency-versions/), [typescript-eslint parser](https://typescript-eslint.io/packages/parser/), [TypeScript 7.1 Beta](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-beta/#typescript-71-api)

In a temporary client copy with TypeScript 6.0.3, the pinned Hey API prerelease regenerated four files. The TanStack Query, SDK and TypeScript diffs were whitespace-only. The Zod output switched many schemas to `z.strictObject`, which rejects unknown keys. For example, the current `UserProfile` validator strips an extra key and accepts the result, while the prerelease validator rejects that same payload. The OpenAPI snapshot declares `additionalProperties: false` on this schema. The generated-code check, type check, lint, formatting, all eight tests and the production build passed after regeneration. [OpenAPI snapshot](../backend.openapi.json), [Zod object behavior](https://zod.dev/api#objects)

With `typescript@7.0.2` installed directly, the pinned Hey API prerelease generated the SDK, but `npm run lint` failed because `typescript-eslint` explicitly rejects TypeScript 7.0. [typescript-eslint’s TypeScript 7.1 tracking issue](https://github.com/typescript-eslint/typescript-eslint/issues/10940)

## Verified setup

Keep the existing `typescript@6.0.3` dependency for Hey API and ESLint. Add `"typescript-native": "npm:typescript@7.0.2"` to `devDependencies` and update these scripts.

```json
{
  "check-types": "node ./node_modules/typescript-native/bin/tsc --noEmit",
  "build": "npm run check-types && vite build"
}
```

The alias name avoids the optional `@typescript/native` peer that expects TypeScript 7.1. Calling the CLI by its path also avoids relying on npm’s shared `tsc` link. In the tested setup, that link pointed to TypeScript 6 while the explicit path reported 7.0.2. CI and the local pre-commit hook already call `npm run check-types`. [CI workflow](../.github/workflows/ci.yml), [Pre-commit hook](../.husky/pre-commit)

A clean install in a temporary copy on macOS with Node 24.20.0 and npm 11.19.0 passed `check:generated`, `check-types`, `lint`, `format:check`, all eight tests, and the production build. Generated files matched byte for byte. The test lockfile includes the Linux native compiler package for CI. GitHub Actions and editor integration were outside the local verification.
