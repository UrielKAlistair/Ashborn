import { setTodoOption, todoOptions, useTodoOption, type TodoOption } from "../lib/todoTrial";

// Trial only: the To-do order's switch, A, B or C; a click goes to the next
export function TodoTrialSwitch({ className = "" }: { className?: string }) {
  const option = useTodoOption();
  const keys = Object.keys(todoOptions) as TodoOption[];
  const next = keys[(keys.indexOf(option) + 1) % keys.length];
  return (
    <button
      type="button"
      onClick={() => setTodoOption(next)}
      title={`To-do ${option}: ${todoOptions[option]}. A trial; click for ${next}`}
      className={`flex h-8 w-8 items-center justify-center rounded-md border border-ember/50 font-mono text-[13px] font-bold text-ember hover:bg-ember/10 ${className}`}
    >
      {option}
    </button>
  );
}
