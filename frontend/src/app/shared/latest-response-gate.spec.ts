import { LatestResponseGate } from './latest-response-gate';

describe('LatestResponseGate', () => {
  it('accepts answers that arrive in the order they were sent', () => {
    const gate = new LatestResponseGate();
    const first = gate.start();
    const second = gate.start();

    expect(gate.accept(first)).toBeTrue();
    expect(gate.accept(second)).toBeTrue();
  });

  it('ignores an old answer that arrives after a newer one', () => {
    const gate = new LatestResponseGate();
    const slowPoll = gate.start(); // sent at 14:00:00, answers late with 84
    const afterCheckIn = gate.start(); // sent at 14:00:02, answers quickly with 85

    expect(gate.accept(afterCheckIn)).toBeTrue(); // 85 is shown
    expect(gate.accept(slowPoll)).toBeFalse(); // 84 is old news and ignored
  });

  it('ignores the same answer twice', () => {
    const gate = new LatestResponseGate();
    const request = gate.start();

    expect(gate.accept(request)).toBeTrue();
    expect(gate.accept(request)).toBeFalse();
  });

  it('still accepts a newer answer after skipping one that never came back', () => {
    const gate = new LatestResponseGate();
    gate.start(); // this request failed, so its answer never arrives
    const next = gate.start();

    expect(gate.accept(next)).toBeTrue();
  });
});
