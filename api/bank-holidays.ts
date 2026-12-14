import { handleBankHolidays } from '../src/server/bankHolidays.ts';

export default {
  fetch: (request: Request) => handleBankHolidays(request, {
    address: process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for') ?? undefined : undefined,
  }),
};
