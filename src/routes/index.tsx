import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, Clock, Mail, NotebookText } from "lucide-react";

import { NAV_ITEMS } from "@/components/app/nav";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · AI Workplace Productivity Assistant" },
      {
        name: "description",
        content: "Your productivity overview: emails drafted, meetings summarised and the week ahead.",
      },
      { property: "og:title", content: "Dashboard · AI Workplace Productivity Assistant" },
      {
        property: "og:description",
        content: "Your productivity overview: emails drafted, meetings summarised and the week ahead.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const STATS = [
  { label: "Emails drafted", value: "24", note: "+6 vs last week", icon: Mail, tone: "bg-butter" },
  { label: "Meetings summarised", value: "9", note: "3 this week", icon: NotebookText, tone: "bg-blush" },
  { label: "Tasks completed", value: "31 / 42", note: "74% of plan", icon: CalendarCheck, tone: "bg-sand" },
  { label: "Time saved", value: "5h 40m", note: "est. this week", icon: Clock, tone: "bg-butter" },
];

const FOCUS = [
  { time: "09:00", title: "Finalise Q1 budget proposal", tag: "High" },
  { time: "11:00", title: "Reply to Northwind onboarding questions", tag: "Medium" },
  { time: "14:00", title: "Prepare slides for Thursday product review", tag: "High" },
  { time: "16:30", title: "Review and approve design handoff", tag: "Low" },
];

const ACTIVITY = [
  { icon: Mail, text: "Follow-up email to Priya Shah about the supplier contract", when: "Today, 10:12" },
  { icon: NotebookText, text: "Summary of Weekly Product Sync with 5 action items", when: "Yesterday, 16:40" },
  { icon: CalendarCheck, text: "Weekly plan with 12 tasks across 5 days", when: "Monday, 08:55" },
  { icon: Mail, text: "Persuasive pitch email to Halden Logistics", when: "Monday, 08:20" },
];

const DESCRIPTIONS: Record<string, string> = {
  "/email": "Turn a few key details into a polished, personalised email.",
  "/meetings": "Paste raw notes and get decisions, owners and deadlines.",
  "/planner": "Build a realistic daily or weekly schedule from your to-dos.",
};

function Dashboard() {
  return (
    <>
      <div className="bg-brand mb-8 rounded-3xl p-6 shadow-soft sm:p-10">
        <PageHeader
          eyebrow="Dashboard"
          title="Welcome back"
          description="Here is how your week is shaping up. Pick a tool below to draft, summarise or plan in seconds."
        />
        <div className="flex flex-wrap gap-3">
          {NAV_ITEMS.slice(1).map((item) => (
            <Link
              key={item.url}
              to={item.url}
              className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-medium shadow-soft transition-transform hover:-translate-y-0.5"
            >
              <item.icon className="size-4" aria-hidden />
              {item.title}
            </Link>
          ))}
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Productivity overview</h2>
        <Badge variant="outline" className="rounded-full">
          Sample data
        </Badge>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((stat) => (
          <div key={stat.label} className="panel p-5">
            <span className={`flex size-10 items-center justify-center rounded-2xl ${stat.tone}`}>
              <stat.icon className="size-5" aria-hidden />
            </span>
            <p className="mt-4 text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-1 font-display text-3xl font-semibold">{stat.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{stat.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className="panel p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Today's focus</h2>
            <span className="text-sm text-muted-foreground">2 of 4 done</span>
          </div>
          <Progress value={50} className="mt-4 h-2" aria-label="Today's progress" />
          <ul className="mt-5 space-y-3">
            {FOCUS.map((item) => (
              <li
                key={item.title}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-background px-4 py-3"
              >
                <span className="text-sm font-semibold tabular-nums">{item.time}</span>
                <span className="min-w-0 truncate text-sm">{item.title}</span>
                <Badge
                  variant="secondary"
                  className={
                    item.tag === "High" ? "rounded-full bg-blush" : item.tag === "Medium" ? "rounded-full bg-butter" : "rounded-full bg-sand"
                  }
                >
                  {item.tag}
                </Badge>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel p-6">
          <h2 className="text-xl font-semibold">Recent activity</h2>
          <ul className="mt-5 space-y-4">
            {ACTIVITY.map((item) => (
              <li key={item.text} className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sand">
                  <item.icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-sm">{item.text}</p>
                  <p className="text-xs text-muted-foreground">{item.when}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <h2 className="mt-10 mb-3 text-xl font-semibold">Your tools</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {NAV_ITEMS.slice(1).map((item) => (
          <Link key={item.url} to={item.url} className="panel group flex flex-col p-6 transition-transform hover:-translate-y-0.5">
            <span className="bg-brand flex size-11 items-center justify-center rounded-2xl">
              <item.icon className="size-5" aria-hidden />
            </span>
            <h3 className="mt-4 text-lg font-semibold">{item.title}</h3>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{DESCRIPTIONS[item.url]}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">
              Open
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
