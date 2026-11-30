/** Логи операций в консоль: '[12:00:00] [numbers] создан номер megafon-123'. */
export function log(scope: string, message: string): void {
  if (process.env.NODE_ENV === 'test' && process.env.SERVER_LOG !== '1') return;
  const time = new Date().toISOString().slice(11, 19);
  // eslint-disable-next-line no-console
  console.log(`[${time}] [${scope}] ${message}`);
}
