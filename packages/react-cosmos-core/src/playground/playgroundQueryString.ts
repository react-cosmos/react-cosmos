import { parseFixtureParams } from '../fixtureState/fixtureParams.js';
import { buildQueryString, parseQueryString } from '../utils/queryString.js';
import type { PlaygroundParams } from './playgroundParams.js';

type SearchParams = {
  fixture?: string;
  fixtureParams?: string;
};

export function buildPlaygroundQueryString(params: PlaygroundParams) {
  return buildQueryString(encodePlaygroundSearchParams(params));
}

export function parsePlaygroundQueryString(query: string) {
  return decodePlaygroundSearchParams(parseQueryString<SearchParams>(query));
}

function encodePlaygroundSearchParams(params: PlaygroundParams) {
  const stringParams: SearchParams = {};

  if (params.fixture) {
    stringParams.fixture = JSON.stringify(params.fixture);
  }

  if (params.fixtureParams && Object.keys(params.fixtureParams).length > 0) {
    stringParams.fixtureParams = JSON.stringify(params.fixtureParams);
  }

  return stringParams;
}

function decodePlaygroundSearchParams(stringParams: SearchParams) {
  const params: PlaygroundParams = {};

  if (stringParams.fixture) {
    params.fixture = JSON.parse(stringParams.fixture);
  }

  const fixtureParams = parseFixtureParams(stringParams.fixtureParams);
  if (Object.keys(fixtureParams).length > 0) {
    params.fixtureParams = fixtureParams;
  }

  return params;
}
