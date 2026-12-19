import { buildBooksPayload } from '../lib/resources';

export const GET = () => Response.json(buildBooksPayload());
