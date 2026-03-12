"use client";
import React, { useEffect, useMemo, useState } from "react";
import CompanyLayout from "../../../components/CompanyLayout";
import { Search, ArrowUpRight, ClipboardCheck, Timer, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import TopBarActions from "../../../components/TopBarActions";
import api from "@/lib/api";

type ApplicationItem = {
  _id: string;
  status: "Applied" | "Under Review" | "Interview Scheduled" | "Offer Received" | "Rejected";
  appliedAt: string;
  updatedAt: string;
  studentId?: {
    _id: string;
    name: string;
    email?: string;
    branch?: string;
    cgpa?: string;
    phone?: string;
  };
  jobId?: {
    _id: string;
    title: string;
    collegeId?: {
      _id: string;
      name: string;
    };
  };
};

const stageOrder = [
  { title: "Applied", status: "Applied" as const },
  { title: "Screening", status: "Under Review" as const },
  { title: "Interview", status: "Interview Scheduled" as const },
  { title: "Offers", status: "Offer Received" as const },
];

const nextStatusMap: Record<string, ApplicationItem["status"]> = {
  Applied: "Under Review",
  "Under Review": "Interview Scheduled",
  "Interview Scheduled": "Offer Received",
  "Offer Received": "Offer Received",
  Rejected: "Rejected",
};

export default function CandidatesPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [collapsedStages, setCollapsedStages] = useState<Record<string, boolean>>({});
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  const loadApplications = async () => {
    try {
      setLoading(true);
      const storedUser = localStorage.getItem("user");
      if (!storedUser) {
        setErrorMsg("Session missing. Please log in again.");
        setLoading(false);
        return;
      }

      const user = JSON.parse(storedUser);
      const { data } = await api.get(`/api/jobs/company/${user._id}/applications`);
      setApplications(data || []);
      setErrorMsg("");
    } catch (error: any) {
      setErrorMsg(error.response?.data?.message || "Failed to load candidates.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const stats = useMemo(() => {
    const totalCandidates = applications.length;
    const offers = applications.filter((item) => item.status === "Offer Received").length;
    const inProcess = applications.filter((item) => ["Under Review", "Interview Scheduled"].includes(item.status)).length;
    const avgScore = applications.length
      ? Math.round(
          applications.reduce((sum, item) => sum + Number.parseFloat(item.studentId?.cgpa || "0"), 0) / applications.length
        )
      : 0;

    return [
      { title: "Total Candidates", value: totalCandidates, icon: Users, color: "blue" },
      { title: "In Process", value: inProcess, icon: ClipboardCheck, color: "purple" },
      { title: "Offers", value: offers, icon: Timer, color: "emerald" },
      { title: "Avg CGPA", value: avgScore, icon: Timer, color: "amber" },
    ];
  }, [applications]);

  const filteredPipeline = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return stageOrder.map((stage) => {
      const cards = applications.filter((application) => application.status === stage.status).filter((application) => {
        if (!term) return true;
        const haystack = [
          application.studentId?.name,
          application.studentId?.branch,
          application.studentId?.email,
          application.jobId?.title,
          application.jobId?.collegeId?.name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(term);
      });
      return { ...stage, cards };
    });
  }, [applications, searchTerm]);

  const toggleStage = (title: string) => {
    setCollapsedStages((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const updateStatus = async (applicationId: string, status: ApplicationItem["status"]) => {
    try {
      setUpdatingId(applicationId);
      await api.put(`/api/jobs/applications/${applicationId}/status`, { status });
      setActionMessage(`Candidate moved to ${status}.`);
      await loadApplications();
    } catch (error: any) {
      setActionMessage(error.response?.data?.message || "Failed to update candidate status.");
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <CompanyLayout>
      <div className="px-8 py-6">
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Candidates</h1>
            <p className="text-sm text-slate-500">Review applicants across all active jobs.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
              <Search size={16} className="text-slate-400" />
              <input
                placeholder="Search by name, branch, role..."
                className="outline-none text-sm w-48 text-slate-600"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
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

        {(errorMsg || actionMessage) && (
          <div
            className={`mb-6 rounded-lg px-4 py-3 text-sm ${
              errorMsg ? "border border-red-200 bg-red-50 text-red-700" : "border border-amber-200 bg-amber-50 text-amber-700"
            }`}
          >
            {errorMsg || actionMessage}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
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
                      : stat.color === "emerald"
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-amber-50 text-amber-600"
                  }`}
                >
                  <stat.icon size={18} />
                </div>
              </div>
              <div className="text-2xl font-semibold text-slate-900">{loading ? "..." : stat.value}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
          {filteredPipeline.map((stage) => {
            const isCollapsed = collapsedStages[stage.title];
            return (
              <div key={stage.title} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="text-sm font-semibold text-slate-800">
                    {stage.title} <span className="text-xs text-slate-400 ml-2">{stage.cards.length}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleStage(stage.title)}
                    className="text-xs text-slate-400"
                    title={isCollapsed ? "Expand stage" : "Collapse stage"}
                  >
                    ...
                  </button>
                </div>
                {isCollapsed ? (
                  <div className="text-xs text-slate-400">Stage collapsed. Click the menu to expand.</div>
                ) : loading ? (
                  <div className="text-xs text-slate-400">Loading candidates...</div>
                ) : stage.cards.length === 0 ? (
                  <div className="text-xs text-slate-400">No candidates in this stage.</div>
                ) : (
                  <div className="space-y-4">
                    {stage.cards.map((application) => (
                      <div key={application._id} className="border border-slate-100 rounded-xl p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-semibold text-slate-800">{application.studentId?.name || "Student"}</div>
                            <div className="text-xs text-slate-500">{application.studentId?.branch || "Branch N/A"}</div>
                          </div>
                          <span className="text-xs text-slate-400">{new Date(application.appliedAt).toLocaleDateString()}</span>
                        </div>
                        <div className="mt-3 text-xs text-slate-500">{application.jobId?.title || "Role"}</div>
                        <div className="mt-1 text-xs text-slate-400">
                          {application.jobId?.collegeId?.name || "College"} • CGPA {application.studentId?.cgpa || "N/A"}
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {application.status !== "Offer Received" && application.status !== "Rejected" && (
                            <button
                              type="button"
                              disabled={updatingId === application._id}
                              onClick={() => updateStatus(application._id, nextStatusMap[application.status])}
                              className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold disabled:opacity-60"
                            >
                              {application.status === "Interview Scheduled" ? "Mark Offer" : "Move Forward"}
                            </button>
                          )}
                          {application.status !== "Rejected" && (
                            <button
                              type="button"
                              disabled={updatingId === application._id}
                              onClick={() => updateStatus(application._id, "Rejected")}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold disabled:opacity-60"
                            >
                              Reject
                            </button>
                          )}
                          {application.status === "Under Review" && (
                            <button
                              type="button"
                              onClick={() => router.push("/company/interviews")}
                              className="px-3 py-1.5 rounded-lg border border-emerald-200 text-emerald-600 text-xs font-semibold"
                            >
                              Schedule
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </CompanyLayout>
  );
}
