import type { FixtureId, FixtureParamsState } from 'react-cosmos-core';

// Without this the Params panel would be missing for no apparent reason
export async function warnReadOnlyParams(
  { path, name }: FixtureId,
  declared: Promise<FixtureParamsState>
) {
  const paramNames = Object.keys(await declared);
  if (paramNames.length === 0) return;

  const fixtureName = name ? `${path} (${name})` : path;
  console.warn(
    `[Cosmos] Fixture params (${paramNames.join(', ')}) always have their default value in ${fixtureName}. ` +
      `To change them in the Cosmos UI, set readSearchParams: true in nextCosmosPage. You can ignore this if you use a static export.`
  );
}
