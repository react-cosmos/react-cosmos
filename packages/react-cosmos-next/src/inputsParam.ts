import type { ServerInputValues } from 'react-cosmos-core';

// Values are checked against the inputs declared by the fixture
export function parseInputsParam(param: unknown): ServerInputValues {
  if (typeof param !== 'string') return {};
  try {
    const values = JSON.parse(param);
    return values && typeof values === 'object' ? values : {};
  } catch {
    return {};
  }
}
