const isProd = process.env.NODE_ENV === 'production';

function format(level, action, data) {
  const payload = data instanceof Error ? { message: data.message, stack: data.stack } : data;
  const dataStr =
    payload === undefined
      ? ''
      : typeof payload === 'string'
        ? payload
        : JSON.stringify(payload, null, 2);
  return `[SPA] [${level}] [${action}] ${dataStr}`.trimEnd();
}

function noop() {}

function createLogger() {
  if (isProd) {
    return {
      debug: noop,
      info: noop,
      warn: noop,
      error: noop,
      api: noop,
    };
  }

  return {
    debug(action, data) {
      console.debug(format('DEBUG', action, data));
    },
    info(action, data) {
      console.info(format('INFO', action, data));
    },
    warn(action, data) {
      console.warn(format('WARN', action, data));
    },
    error(action, err) {
      console.error(format('ERROR', action, err));
    },
    api(method, endpoint, status) {
      console.info(format('API', 'REQUEST', { method, endpoint, status }));
    },
  };
}

export const logger = createLogger();
export default logger;
