type Meta = Record<string, unknown>;
const out = (level: string, msg: string, meta?: Meta) => {
  const line = JSON.stringify({ t: new Date().toISOString(), level, msg, ...(meta || {}) });
  (level === 'error' ? process.stderr : process.stdout).write(line + '\n');
};
export const logger = {
  info: (m: string, meta?: Meta) => out('info', m, meta),
  warn: (m: string, meta?: Meta) => out('warn', m, meta),
  error: (m: string, meta?: Meta) => out('error', m, meta)
};
