import { describe, it, expect, beforeEach } from "vitest";
import { useTerminalStore } from "./terminal";

beforeEach(() => useTerminalStore.setState({ sessions: [], activeId: null }));

describe("terminal store", () => {
  it("adds and activates a session", () => {
    useTerminalStore.getState().addSession();
    const s = useTerminalStore.getState();
    expect(s.sessions).toHaveLength(1);
    expect(s.activeId).toBe(s.sessions[0]);
  });

  it("closing the active session falls back to the previous", () => {
    useTerminalStore.getState().addSession();
    useTerminalStore.getState().addSession();
    const [a, b] = useTerminalStore.getState().sessions;
    useTerminalStore.getState().closeSession(b);
    const s = useTerminalStore.getState();
    expect(s.sessions).toEqual([a]);
    expect(s.activeId).toBe(a);
  });

  it("ensureSession only creates one when empty", () => {
    useTerminalStore.getState().ensureSession();
    const count = useTerminalStore.getState().sessions.length;
    expect(count).toBe(1);
    useTerminalStore.getState().ensureSession();
    expect(useTerminalStore.getState().sessions.length).toBe(count);
  });
});
