import { buildLearnPayload } from '../lib/learn';

export const GET = () => Response.json(buildLearnPayload());
