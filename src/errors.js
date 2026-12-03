// Errors carry a code so the page can translate them.
export class AppError extends Error {
  constructor(code, detail = '', status = 500) {
    super(detail || code);
    Object.assign(this, { code, detail, status });
  }
}
