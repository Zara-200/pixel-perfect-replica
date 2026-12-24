import { CalendarCheck, LayoutDashboard, Mail, NotebookText } from "lucide-react";

export const NAV_ITEMS = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Smart Email Generator", url: "/email", icon: Mail },
  { title: "Meeting Notes Summarizer", url: "/meetings", icon: NotebookText },
  { title: "AI Task Planner", url: "/planner", icon: CalendarCheck },
] as const;
