import { handleApi } from '../src/server/api.ts';

export default { fetch: (request: Request) => handleApi(request) };
