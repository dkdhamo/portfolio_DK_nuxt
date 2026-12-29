import { dayAt } from '#shared/time'

/** The day in India when the server made this page, like 2026-12-28. The browser uses the same one, so both write the same year, also at New Year. */
export const useToday = () => useState('today', () => dayAt(new Date()))
