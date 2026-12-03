import { useState } from "react";
import { addDays, toISODate, weekdayOf } from "../../shared/dates";
import { questOf, type GraphModel } from "../../shared/graphModel";
import type { ISODate, Snapshot } from "../../shared/types";
import { showOnGraph } from "./showOnGraph";

// How many of the week's done steps show until the list is opened
const DONE_ROWS = 5;

// The steps ticked today and in the six days before, newest first, each with its quest and its day:
// the week's record, which otherwise goes into the graph and XP unseen
export function DoneThisWeek({ snapshot, model, date }: { snapshot: Snapshot; model: GraphModel; date: ISODate }) {
  const [showAll, setShowAll] = useState(false);
  const since = addDays(date, -6);
  const done = snapshot.nodes
    .filter((node) => node.parentId && node.completedAt && toISODate(new Date(node.completedAt)) >= since)
    .sort((a, b) => Date.parse(b.completedAt!) - Date.parse(a.completedAt!));
  const rows = showAll ? done : done.slice(0, DONE_ROWS);
  const dayOf = (completedAt: string) => {
    const day = toISODate(new Date(completedAt));
    return day === date ? "today" : day === addDays(date, -1) ? "yesterday" : weekdayOf(day);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between px-1">
        <p className="caps font-display text-[11px] font-semibold text-ink/65">
          Done this week <span className="font-mono tabular-nums">{done.length}</span>
        </p>
        {done.length > DONE_ROWS ? (
          <button type="button" onClick={() => setShowAll(!showAll)} className="text-[11.5px] text-muted hover:text-ink/85 pointer-coarse:min-h-8">
            {showAll ? "Show fewer" : `Show all ${done.length}`}
          </button>
        ) : null}
      </div>
      {done.length === 0 ? (
        <p className="rounded-lg border border-dashed border-ink/10 px-3 py-2.5 text-[12px] leading-relaxed text-muted">Nothing ticked in the last seven days.</p>
      ) : (
        <ul role="group" aria-label="Done this week" className="space-y-0.5">
          {rows.map((node) => (
            <li key={node.id} className="flex items-baseline gap-2 rounded-lg px-2 py-1 hover:bg-ink/[0.04]">
              <span aria-hidden className="text-[11px] text-ember/80">✓</span>
              <button type="button" onClick={() => showOnGraph(node.id)} title="Show on the graph" className="min-w-0 flex-1 truncate text-left text-[12.5px] text-ink/80">
                {node.title}
                <span className="ml-1.5 text-[11.5px] text-muted">{questOf(model.byId, node).title}</span>
              </button>
              <span className="shrink-0 font-mono text-[11px] text-muted">{dayOf(node.completedAt!)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
