import { create } from "zustand";

let counter = 0;

interface TerminalState {
  sessions: number[]; // local session ids, one PTY each
  activeId: number | null;
  addSession: () => void;
  closeSession: (id: number) => void;
  setActive: (id: number) => void;
  ensureSession: () => void; // create one if none exist
}

export const useTerminalStore = create<TerminalState>((set, get) => ({
  sessions: [],
  activeId: null,

  addSession: () =>
    set((s) => {
      const id = ++counter;
      return { sessions: [...s.sessions, id], activeId: id };
    }),

  closeSession: (id) =>
    set((s) => {
      const sessions = s.sessions.filter((x) => x !== id);
      const activeId =
        s.activeId === id ? (sessions[sessions.length - 1] ?? null) : s.activeId;
      return { sessions, activeId };
    }),

  setActive: (id) => set({ activeId: id }),

  ensureSession: () => {
    if (get().sessions.length === 0) get().addSession();
  },
}));
