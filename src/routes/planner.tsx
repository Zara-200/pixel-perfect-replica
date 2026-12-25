import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CalendarCheck, Plus, Trash2 } from "lucide-react";
import type { FormEvent } from "react";

import { CopyButton } from "@/components/app/copy-button";
import { PageHeader } from "@/components/app/page-header";
import {
  EmptyState,
  ErrorNotice,
  GenerateButton,
  LoadingState,
} from "@/components/app/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { todayLabel, useAi } from "@/hooks/use-ai";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { Priority } from "@/lib/ai-types";
import { planTasks } from "@/lib/ai.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "AI Task Planner · AI Workplace Productivity Assistant" },
      { name: "description", content: "Turn tasks, deadlines and priorities into a realistic daily or weekly schedule of time blocks." },
      { property: "og:title", content: "AI Task Planner" },
      { property: "og:description", content: "Turn tasks, deadlines and priorities into a realistic daily or weekly schedule of time blocks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlannerPage,
});

type Task = { id: string; title: string; deadline: string; priority: Priority };
// Plans saved before deadlines were shown have blocks without one.
type Block = { id: string; time: string; title: string; priority: Priority; deadline?: string; note: string; done: boolean };
type Day = { label: string; blocks: Block[] };
type Plan = { overview: string; days: Day[] };
type Horizon = "Daily" | "Weekly";
type PlannerState = { tasks: Task[]; horizon: Horizon; hours: string; plan: Plan | null };

const newId = () => Math.random().toString(36).slice(2, 10);
const blankTask = (id: string): Task => ({ id, title: "", deadline: "", priority: "Medium" });

const INITIAL: PlannerState = {
  tasks: [blankTask("t1"), blankTask("t2")],
  horizon: "Daily",
  hours: "09:00 to 17:30",
  plan: null,
};

const PRIORITY_TONE: Record<Priority, string> = { High: "bg-blush", Medium: "bg-butter", Low: "bg-sand" };

function planText(plan: Plan) {
  return [
    plan.overview,
    ...plan.days.flatMap((day) => [
      "",
      day.label.toUpperCase(),
      ...day.blocks.map((b) => `[${b.done ? "x" : " "}] ${b.time}  ${b.title} (${b.priority}${b.deadline ? `, due ${b.deadline}` : ""})${b.note ? ` - ${b.note}` : ""}`),
    ]),
  ].join("\n");
}

function PlannerPage() {
  const [state, setState] = useLocalStorage<PlannerState>("awpa.planner", INITIAL);
  const { run, loading, error } = useAi(useServerFn(planTasks));
  const plan = state.plan;
  const filled = state.tasks.filter((t) => t.title.trim() !== "");

  const editTask = (id: string, change: Partial<Task>) =>
    setState((prev) => ({ ...prev, tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...change } : t)) }));
  const editBlock = (dayIndex: number, id: string, change: Partial<Block> | null) =>
    setState((prev) =>
      prev.plan
        ? {
            ...prev,
            plan: {
              ...prev.plan,
              days: prev.plan.days.map((day, i) =>
                i !== dayIndex
                  ? day
                  : {
                      ...day,
                      blocks: change
                        ? day.blocks.map((b) => (b.id === id ? { ...b, ...change } : b))
                        : day.blocks.filter((b) => b.id !== id),
                    },
              ),
            },
          }
        : prev,
    );

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const out = await run({
      today: todayLabel(),
      horizon: state.horizon,
      hours: state.hours,
      tasks: filled.map((t) => ({ title: t.title, deadline: t.deadline, priority: t.priority })),
    });
    if (out) {
      setState((prev) => ({
        ...prev,
        plan: {
          overview: out.overview,
          days: out.days.map((day) => ({
            label: day.label,
            blocks: day.blocks.map((b) => ({ ...b, id: newId(), done: false })),
          })),
        },
      }));
    }
  };

  const allBlocks = plan?.days.flatMap((d) => d.blocks) ?? [];
  const doneCount = allBlocks.filter((b) => b.done).length;

  return (
    <>
      <PageHeader
        eyebrow="AI Task Planner"
        title="A schedule you can actually keep"
        description="List what needs doing, when it's due and how much it matters. You get prioritised time blocks you can edit and tick off."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <form onSubmit={onSubmit} className="panel h-fit space-y-5 p-6 sm:p-8">
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Tasks</legend>
            {state.tasks.map((task, i) => (
              <div key={task.id} className="space-y-2 rounded-2xl bg-background p-3">
                <div className="flex items-center gap-2">
                  <Input aria-label={`Task ${i + 1}`} placeholder="Draft Q1 budget proposal" value={task.title} onChange={(e) => editTask(task.id, { title: e.target.value })} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove task ${i + 1}`}
                    disabled={state.tasks.length === 1}
                    onClick={() => setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== task.id) }))}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input type="date" aria-label={`Deadline for task ${i + 1}`} value={task.deadline} onChange={(e) => editTask(task.id, { deadline: e.target.value })} />
                  <Select value={task.priority} onValueChange={(v) => editTask(task.id, { priority: v as Priority })}>
                    <SelectTrigger aria-label={`Priority for task ${i + 1}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="High">High priority</SelectItem>
                      <SelectItem value="Medium">Medium priority</SelectItem>
                      <SelectItem value="Low">Low priority</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setState((prev) => ({ ...prev, tasks: [...prev.tasks, blankTask(newId())] }))}>
              <Plus aria-hidden />
              Add task
            </Button>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Plan for</legend>
              <div className="inline-flex gap-1 rounded-full bg-muted p-1">
                {(["Daily", "Weekly"] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    aria-pressed={state.horizon === h}
                    onClick={() => setState((prev) => ({ ...prev, horizon: h }))}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                      state.horizon === h ? "bg-card shadow-soft" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {h === "Daily" ? "Today" : "This week"}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="space-y-2">
              <Label htmlFor="hours">Working hours</Label>
              <Input id="hours" value={state.hours} onChange={(e) => setState((prev) => ({ ...prev, hours: e.target.value }))} />
            </div>
          </div>

          <GenerateButton loading={loading} disabled={filled.length === 0}>
            {plan ? "Rebuild schedule" : "Build my schedule"}
          </GenerateButton>
        </form>

        <section className="space-y-4" aria-label="Schedule">
          {error && <ErrorNotice message={error} />}
          {loading ? (
            <div className="panel p-6">
              <LoadingState label="Planning your time…" />
            </div>
          ) : plan ? (
            <>
              <div className="panel space-y-3 p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">Your plan</h2>
                  <CopyButton label="Copy plan" text={planText(plan)} />
                </div>
                <p className="text-sm text-muted-foreground">{plan.overview}</p>
                <div className="flex items-center gap-3">
                  <Progress value={allBlocks.length ? (doneCount / allBlocks.length) * 100 : 0} className="h-2" aria-label="Plan progress" />
                  <span className="shrink-0 text-sm font-medium tabular-nums">
                    {doneCount} of {allBlocks.length} done
                  </span>
                </div>
              </div>
              {plan.days.map((day, dayIndex) => (
                <div key={dayIndex} className="panel space-y-3 p-6">
                  <h3 className="text-lg font-semibold">{day.label}</h3>
                  {day.blocks.length === 0 && <p className="text-sm text-muted-foreground">Nothing scheduled.</p>}
                  {day.blocks.map((block) => (
                    <div key={block.id} className={cn("rounded-2xl bg-background p-3 transition-opacity", block.done && "opacity-60")}>
                      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                        <Checkbox checked={block.done} onCheckedChange={(v) => editBlock(dayIndex, block.id, { done: v === true })} aria-label={`Mark "${block.title}" complete`} />
                        <Input aria-label="Task" className={cn(block.done && "line-through")} value={block.title} onChange={(e) => editBlock(dayIndex, block.id, { title: e.target.value })} />
                        <Button type="button" variant="ghost" size="icon" aria-label={`Remove "${block.title}"`} onClick={() => editBlock(dayIndex, block.id, null)}>
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 pl-6">
                        <Input aria-label="Time" className="h-8 w-36 text-xs tabular-nums" value={block.time} onChange={(e) => editBlock(dayIndex, block.id, { time: e.target.value })} />
                        <Badge variant="secondary" className={cn("rounded-full", PRIORITY_TONE[block.priority])}>
                          {block.priority}
                        </Badge>
                        {block.deadline && (
                          <Badge variant="outline" className="rounded-full">
                            Due {block.deadline}
                          </Badge>
                        )}
                        {block.note && <span className="min-w-0 text-xs text-muted-foreground">{block.note}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </>
          ) : (
            <div className="panel p-6">
              <EmptyState icon={CalendarCheck} title="Your schedule will appear here" description="Add at least one task, then build your schedule. You can edit times and tick blocks off as you go." />
            </div>
          )}
        </section>
      </div>
    </>
  );
}
