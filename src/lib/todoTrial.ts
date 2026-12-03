// Trial only (trial/todo-order): which order the To-do shows, A, B or C, remembered on this device.
// A: Now first. B: the order kept, Gone quiet folded to a line and an empty Deadlines to its heading.
// C: both, Now first and the folds.
import { useSyncExternalStore } from "react";
import { readStored, writeStored } from "./storage";

export const todoOptions = { A: "Now first", B: "Quiet folded", C: "Now first, quiet folded" } as const;
export type TodoOption = keyof typeof todoOptions;

const storageKey = "ashborn-trial-todo-order";
let current: TodoOption = readStored<TodoOption>(storageKey, "A");
const listeners = new Set<() => void>();

export function setTodoOption(option: TodoOption) {
  current = option;
  writeStored(storageKey, option);
  for (const listener of listeners) listener();
}

export function useTodoOption(): TodoOption {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
}
