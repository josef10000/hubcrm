export class OperationToolError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message); this.name = 'OperationToolError';
  }
  get statusCode() { return this.status; }
}
