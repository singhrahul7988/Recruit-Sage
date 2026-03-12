"use client";
import React, { useEffect, useMemo, useState } from "react";
import CompanyLayout from "../../../components/CompanyLayout";
import { Search, ArrowUpRight, CalendarClock, ClipboardCheck, Timer, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import TopBarActions from "../../../components/TopBarActions";
import api from "@/lib/api";

type PipelineCard = {
  id: string;
  name: string;
  meta: string;
  role: string;
  status: string;
  appliedAt?: string;
  email?: string;
};

type PipelineStage = {
  title: string;
  count: number;
  cards: PipelineCard[];
};

type DashboardResponse = {
  stats: {
    totalCandidates: number;
    offerAcceptance: number;
    avgTimeToHireDays: number;
    activeJobs: number;
  };
  pipeline: PipelineStage[];
  nextInterview?: {
    companyName: string;
    jobTitle: string;
    scheduledAt: string;
    durationMinutes: number;
  };
};

export default function CompanyDashboard() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [collapsedStages, setCollapsedStages] = useState<Record<string, boolean>>({});
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const storedUser = localStorage.getItem("user");
        if (!storedUser) {
          setErrorMsg("Session missing. Please log in again.");
          setLoading(false);
          return;
        }

        const user = JSON.parse(storedUser);
        const { data: response } = await api.get(`/api/jobs/company/${user._id}/dashboard`);
        setData(response);
      } catch (error: any) {
        setErrorMsg(error.response?.data?.message || "Failed to load dashboard.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const stats = [
    { title: "Total Candidates", value: data?.stats.totalCandidates || 0, icon: Users, color: "blue", suffix: "" },
    { title: "Offer Acceptance", value: data?.stats.offerAcceptance || 0, icon: ClipboardCheck, color: "purple", suffix: "%" },
    { title: "Avg. Time to Hire", value: data?.stats.avgTimeToHireDays || 0, icon: Timer, color: "amber", suffix: "d" },
    { title: "Active Jobs", value: data?.stats.activeJobs || 0, icon: CalendarClock, color: "emerald", suffix: "" },
  ];

  const filteredColumns = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const pipeline = data?.pipeline || [];
    return pipeline.map((column) => {
      const cards = !term
        ? column.cards
        : column.cards.filter((card) =>
            [card.name, card.meta, card.role, card.email]
              .filter(Boolean)
              .join(" ")
              .toLowerCase()
              .includes(term)
          );
      return { ...column, cards, filteredCount: cards.length };
    });
  }, [data?.pipeline, searchTerm]);

  const toggleStage = (title: string) => {
    setCollapsedStages((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  return (
    <CompanyLayout>
      <div className="px-8 py-6">
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Recruitment Pipeline</h1>
            <p className="text-sm text-slate-500">Live hiring snapshot across your posted roles.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
              <Search size={16} className="text-slate-400" />
              <input
                placeholder="Search candidate..."
                className="outline-none text-sm w-48 text-slate-600"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
            <TopBarActions settingsPath="/company/settings" />
            <button
              onClick={() => router.push("/company/create-drive")}
              className="flex items-center gap-2 bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-semibold"
            >
              New Job <ArrowUpRight size={14} />
            </button>
          </div>
        </header>

        {errorMsg && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMsg}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
              {stats.map((stat) => (
                <div key={stat.title} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-xs text-slate-500">{stat.title}</div>
                    <div
                      className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                        stat.color === "blue"
                          ? "bg-blue-50 text-blue-600"
                          : stat.color === "purple"
                          ? "bg-purple-50 text-purple-600"
                          : stat.color === "amber"
                          ? "bg-amber-50 text-amber-600"
                          : "bg-emerald-50 text-emerald-600"
                      }`}
                    >
                      <stat.icon size={18} />
                    </div>
                  </div>
                  <div className="text-2xl font-semibold text-slate-900">
                    {loading ? "..." : `${stat.value}${stat.suffix}`}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
              {filteredColumns.map((column) => {
                const isCollapsed = collapsedStages[column.title];
                return (
                  <div key={column.title} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-sm font-semibold text-slate-800">
                        {column.title} <span className="text-xs text-slate-400 ml-2">{column.filteredCount}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleStage(column.title)}
                        className="text-xs text-slate-400"
                        title={isCollapsed ? "Expand stage" : "Collapse stage"}
                      >
                        ...
                      </button>
                    </div>
                    {isCollapsed ? (
                      <div className="text-xs text-slate-400">Stage collapsed. Click the menu to expand.</div>
                    ) : (
                      <div className="space-y-4">
                        {column.cards.length === 0 ? (
                          <div className="text-xs text-slate-400">No matching candidates.</div>
                        ) : (
                          column.cards.map((card) => (
                            <div key={card.id} className="border border-slate-100 rounded-xl p-3">
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className="text-sm font-semibold text-slate-800">{card.name}</div>
                                  <div className="text-xs text-slate-500">{card.meta}</div>
                                </div>
                                {card.appliedAt && (
                                  <span className="text-xs text-slate-400">{new Date(card.appliedAt).toLocaleDateString()}</span>
                                )}
                              </div>
                              <div className="mt-3 text-xs text-slate-500">Role: {card.role}</div>
                              {card.email && <div className="mt-1 text-xs text-slate-400">{card.email}</div>}
                              <div className="mt-3 flex items-center justify-end">
                                <button
                                  type="button"
                                  onClick={() => router.push("/company/candidates")}
                                  className="text-xs text-blue-600 font-semibold"
                                >
                                  Review
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-900 text-white rounded-2xl p-5 h-fit shadow-sm">
            <div className="text-xs uppercase text-slate-400 mb-3">Upcoming Event</div>
            {data?.nextInterview ? (
              <>
                <div className="text-lg font-semibold mb-1">{data.nextInterview.jobTitle}</div>
                <div className="text-xs text-slate-300 mb-1">{new Date(data.nextInterview.scheduledAt).toLocaleString()}</div>
                <div className="text-xs text-slate-400 mb-4">{data.nextInterview.durationMinutes} minute interview</div>
              </>
            ) : (
              <>
                <div className="text-lg font-semibold mb-1">No interview scheduled</div>
                <div className="text-xs text-slate-300 mb-4">Create a shortlist and schedule the next round.</div>
              </>
            )}
            <button
              onClick={() => router.push("/company/interviews")}
              className="w-full flex items-center justify-center gap-2 bg-white text-slate-900 rounded-lg py-2 text-sm font-semibold"
            >
              View Schedule <ArrowUpRight size={14} />
            </button>
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
              <CalendarClock size={14} /> {data?.nextInterview ? "Interview queue active" : "No pending interviews"}
            </div>
          </div>
        </div>
      </div>
    </CompanyLayout>
  );
}
