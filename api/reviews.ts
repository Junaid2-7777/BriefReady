import { handleApi } from '../src/server/api.ts';

export default {
  fetch: (request: Request) => handleApi(request, {
    // Vercel supplies this at its edge. The standalone Node adapter uses the socket peer instead.
    address: process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for') ?? undefined : undefined,
  }),
};
