"use client";

import {
  LayoutDashboard,
  Kanban,
  Settings,
  Sparkles,
  Layers,
} from "lucide-react";

export default function Sidebar() {
  return (
    <aside className="hidden md:flex w-64 min-h-screen flex-col border-r border-slate-200 bg-white p-5">
      <div className="flex items-center gap-3 mb-10">
        <div className="bg-violet-600 text-white p-2 rounded-xl">
          <Layers size={24} />
        </div>
        <div>
          <h1 className="font-bold text-xl text-slate-900">
            TaskFlow
          </h1>
          <p className="text-xs text-slate-500">
            AI Workspace
          </p>
        </div>
      </div>

      <p className="text-xs font-semibold text-slate-400 mb-4">
        WORKSPACE
      </p>

      <nav className="space-y-2">
        <a
          href="/dashboard"
          className="flex items-center gap-3 p-3 rounded-lg bg-violet-50 text-violet-700 font-medium"
        >
          <LayoutDashboard size={19} />
          Dashboard
        </a>

        <div className="flex items-center gap-3 p-3 text-slate-600">
          <Kanban size={19} />
          My Boards
        </div>

        <div className="flex items-center gap-3 p-3 text-slate-600">
          <Sparkles size={19} />
          AI Assistant
        </div>

        <div className="flex items-center gap-3 p-3 text-slate-600">
          <Settings size={19} />
          Settings
        </div>
      </nav>

      <div className="mt-auto border-t border-slate-200 pt-5">
        <p className="text-sm font-semibold text-slate-800">
          My Workspace
        </p>
        <p className="text-xs text-slate-500">
          Free Plan
        </p>
      </div>
    </aside>
  );
}