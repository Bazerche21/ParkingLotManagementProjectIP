/**
 * Answers to HTTP requests can arrive in a different order than the requests were sent.
 * This gate numbers each request and lets through only answers that are newer than the
 * last one it let through, so an old answer can never overwrite a newer one.
 *
 *   const n = gate.start();                       // before sending a request
 *   if (gate.accept(n)) { show the answer }       // when its answer arrives
 */
export class LatestResponseGate {
  private lastStarted = 0;
  private lastAccepted = 0;

  /** Call before sending a request. Returns that request's number. */
  start(): number {
    this.lastStarted += 1;
    return this.lastStarted;
  }

  /** Call when an answer arrives. True if it is newer than everything accepted so far. */
  accept(requestNumber: number): boolean {
    if (requestNumber <= this.lastAccepted) {
      return false;
    }
    this.lastAccepted = requestNumber;
    return true;
  }
}
