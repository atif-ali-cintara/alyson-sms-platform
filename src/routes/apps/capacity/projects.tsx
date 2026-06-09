import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ListChecks,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Bell,
  Clock,
} from "lucide-react";
import { PageHeader } from "@/products/capacity/components/PageHeader";
import { Card, CardHeader, StatusPill } from "@/products/capacity/components/Card";
import { KpiCard } from "@/products/capacity/components/KpiCard";
import { tasks as seedTasks, type Task, type TaskPriority, type TaskStatus } from "@/products/capacity/lib/opsData";
import { cn } from "@/products/capacity/lib/utils";

export const Route = createFileRoute("/apps/capacity/projects")({
  head: () => ({ meta: [{ title: "Projects & Tasks · Alyson" }] }),
  component: ProjectsPage,
});

const priorityTone: Record<TaskPriority, "neutral" | "info" | "warning" | "destructive"> = {
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "destructive",
};

const statusTone: Record<TaskStatus, "neutral" | "info" | "warning" | "success"> = {
  todo: "neutral",
  in_progress: "info",
  blocked: "warning",
  done: "success",
};

function daysUntil(d: string) {
  const ms = new Date(d).getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

function ProjectsPage() {
  const [list, setList] = useState<Task[]>(seedTasks);
  const [filter, setFilter] = useState<"all" | "ai" | "manual" | "open">("all");
  const [showForm, setShowForm] = useState(false);

  const filtered = useMemo(() => {
    if (filter === "ai") return list.filter((t) => t.source === "ai");
    if (filter === "manual") return list.filter((t) => t.source === "manual");
    if (filter === "open") return list.filter((t) => t.status !== "done");
    return list;
  }, [list, filter]);

  const ai = list.filter((t) => t.source === "ai").length;
  const overdue = list.filter((t) => t.status !== "done" && daysUntil(t.dueDate) < 0).length;
  const dueSoon = list.filter(
    (t) => t.status !== "done" && daysUntil(t.dueDate) >= 0 && daysUntil(t.dueDate) <= 2,
  ).length;
  const done = list.filter((t) => t.status === "done").length;

  return (
    <div>
      <PageHeader
        title="Projects & Tasks"
        subtitle="Track AI-recommended and manual work across platforms, capacity, and compliance."
        action={
          <button className="cta cta-primary" onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-3.5 w-3.5" /> New task
          </button>
        }
      />
      <div className="px-6 pb-10">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard label="AI-generated" icon={Sparkles} value={String(ai)} hint="From live metrics" />
          <KpiCard
            label="Overdue"
            icon={AlertTriangle}
            value={String(overdue)}
            deltaTone={overdue ? "negative" : "positive"}
          />
          <KpiCard label="Due in ≤ 2 days" icon={Clock} value={String(dueSoon)} />
          <KpiCard label="Completed" icon={CheckCircle2} value={String(done)} />
        </div>

        {(overdue > 0 || dueSoon > 0) && (
          <Card className="mt-6 border-warning/30 bg-warning/5">
            <div className="flex items-center gap-3 px-5 py-3 text-sm">
              <Bell className="h-4 w-4 text-warning" />
              <span className="text-foreground">
                <strong>{overdue + dueSoon}</strong> task{overdue + dueSoon === 1 ? "" : "s"} need attention this week.
              </span>
              <span className="ml-auto text-xs text-muted-foreground">
                Reminders sent to assignees · {new Date().toLocaleDateString()}
              </span>
            </div>
          </Card>
        )}

        {showForm && (
          <Card className="mt-6">
            <CardHeader title="New task" subtitle="Manually log work for the ops team." />
            <NewTaskForm
              onSubmit={(t) => {
                setList((prev) => [t, ...prev]);
                setShowForm(false);
              }}
              onCancel={() => setShowForm(false)}
            />
          </Card>
        )}

        <Card className="mt-6">
          <CardHeader
            title="All tasks"
            subtitle={`${filtered.length} of ${list.length} tasks`}
            right={
              <div className="flex items-center gap-1.5">
                {(["all", "open", "ai", "manual"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={cn(
                      "rounded-md border px-2.5 py-1 text-[11px] font-medium capitalize transition",
                      filter === f
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            }
          />
          <div className="divide-y divide-border">
            {filtered.map((t) => (
              <TaskRow key={t.id} task={t} onStatus={(s) =>
                setList((prev) => prev.map((x) => (x.id === t.id ? { ...x, status: s } : x)))
              } />
            ))}
            {filtered.length === 0 && (
              <div className="px-5 py-8 text-center text-sm text-muted-foreground">No tasks match this filter.</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function TaskRow({ task, onStatus }: { task: Task; onStatus: (s: TaskStatus) => void }) {
  const [open, setOpen] = useState(false);
  const d = daysUntil(task.dueDate);
  const overdue = task.status !== "done" && d < 0;
  return (
    <div className="px-5 py-3">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-start gap-3 text-left">
        <div className="mt-0.5">
          {task.source === "ai" ? (
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
          ) : (
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ListChecks className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">{task.title}</span>
            <span className="text-[11px] text-muted-foreground">{task.id}</span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>{task.assignee}</span>
            <span>·</span>
            <span className={overdue ? "font-medium text-destructive" : ""}>
              Due {new Date(task.dueDate).toLocaleDateString()}
              {overdue ? ` (${Math.abs(d)}d overdue)` : d <= 2 && task.status !== "done" ? ` (in ${d}d)` : ""}
            </span>
            {task.relatedTo && (
              <>
                <span>·</span>
                <span>{task.relatedTo}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StatusPill tone={priorityTone[task.priority]}>{task.priority}</StatusPill>
          <StatusPill tone={statusTone[task.status]}>{task.status.replace("_", " ")}</StatusPill>
        </div>
      </button>
      {open && (
        <div className="ml-10 mt-3 rounded-lg border border-border bg-muted/30 p-3 text-sm">
          <p className="text-foreground">{task.description}</p>
          {task.trigger && (
            <p className="mt-2 text-xs text-muted-foreground">
              <Sparkles className="mr-1 inline h-3 w-3 text-primary" />
              AI trigger: <span className="font-medium text-foreground">{task.trigger}</span>
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(["todo", "in_progress", "blocked", "done"] as TaskStatus[]).map((s) => (
              <button
                key={s}
                onClick={() => onStatus(s)}
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[11px] capitalize transition",
                  task.status === s
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {s.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NewTaskForm({ onSubmit, onCancel }: { onSubmit: (t: Task) => void; onCancel: () => void }) {
  const [f, setF] = useState({
    title: "",
    description: "",
    assignee: "RevX Ops",
    startDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    priority: "medium" as TaskPriority,
  });
  return (
    <form
      className="grid gap-3 px-5 py-4 md:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!f.title.trim()) return;
        onSubmit({
          id: `T-${Math.floor(1000 + Math.random() * 9000)}`,
          ...f,
          status: "todo",
          source: "manual",
        });
      }}
    >
      <Field label="Title" className="md:col-span-2">
        <input className="form-input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required />
      </Field>
      <Field label="Description" className="md:col-span-2">
        <textarea
          className="form-input min-h-[72px]"
          value={f.description}
          onChange={(e) => setF({ ...f, description: e.target.value })}
        />
      </Field>
      <Field label="Assignee">
        <input className="form-input" value={f.assignee} onChange={(e) => setF({ ...f, assignee: e.target.value })} />
      </Field>
      <Field label="Priority">
        <select
          className="form-input"
          value={f.priority}
          onChange={(e) => setF({ ...f, priority: e.target.value as TaskPriority })}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </Field>
      <Field label="Start date">
        <input
          type="date"
          className="form-input"
          value={f.startDate}
          onChange={(e) => setF({ ...f, startDate: e.target.value })}
        />
      </Field>
      <Field label="Due date">
        <input
          type="date"
          className="form-input"
          value={f.dueDate}
          onChange={(e) => setF({ ...f, dueDate: e.target.value })}
        />
      </Field>
      <div className="flex items-center justify-end gap-2 md:col-span-2">
        <button type="button" className="cta cta-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="cta cta-primary">
          Create task
        </button>
      </div>
    </form>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
