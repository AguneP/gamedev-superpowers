import { buildSourcesPayload } from '../lib/resources';

export const GET = () => Response.json(buildSourcesPayload());
