export function createLogger(scope = "app") {
  return {
    info(message, meta = {}) {
      console.log(JSON.stringify({ level: "info", scope, message, ...meta }));
    },
    error(message, meta = {}) {
      console.error(JSON.stringify({ level: "error", scope, message, ...meta }));
    }
  };
}
