"use client";
import React, { useEffect, useMemo, useState } from "react";
import CompanyLayout from "../../../components/CompanyLayout";
import { Search, ArrowUpRight, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import TopBarActions from "../../../components/TopBarActions";
import api from "@/lib/api";

type InterviewItem = {
  _id: string;
  scheduledAt: string;
  durationMinutes: number;
  status: "Scheduled" | "Completed" | "Cancelled" | "Rescheduled";
  mode: "Online" | "Offline";
  location?: string;
  notes?: string;
  roundNumber: number;
  type: string;
  studentId?: {
    _id: string;
    name: string;
    email?: string;
    branch?: string;
  };
  jobId?: {
    _id: string;
    title: string;
  };
};

type ApplicationOption = {
  _id: string;
  status: string;
  studentId?: {
    name: string;
    branch?: string;
  };
  jobId?: {
    title: string;
  };
};

export default function InterviewsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [scheduleDate, setScheduleDate] = useState(new Date());
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [showForm, setShowForm] = useState(false);
  const [interviews, setInterviews] = useState<InterviewItem[]>([]);
  const [applications, setApplications] = useState<ApplicationOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    applicationId: "",
    scheduledAt: "",
    durationMinutes: "30",
    type: "Technical",
    roundNumber: "1",
    mode: "Online",
    location: "",
    notes: "",
  });

  const getStoredUserId = () => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) return "";
    try {
      return JSON.parse(storedUser)._id || "";
    } catch {
      return "";
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const userId = getStoredUserId();
      if (!userId) {
        setErrorMsg("Session missing. Please log in again.");
        setLoading(false);
        return;
      }

      const [interviewRes, appRes] = await Promise.all([
        api.get(`/api/jobs/company/${userId}/interviews`),
        api.get(`/api/jobs/company/${userId}/applications`),
      ]);

      setInterviews(interviewRes.data || []);
      setApplications((appRes.data || []).filter((item: ApplicationOption) => item.status !== "Rejected"));
      setErrorMsg("");
    } catch (error: any) {
      setErrorMsg(error.response?.data?.message || "Failed to load interviews.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredInterviews = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return interviews.filter((interview) => {
      if (!term) return true;
      return [
        interview.studentId?.name,
        interview.jobId?.title,
        interview.studentId?.branch,
        interview.type,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [interviews, searchTerm]);

  const feedbackRequired = useMemo(
    () => interviews.filter((interview) => interview.status === "Scheduled" && new Date(interview.scheduledAt).getTime() < Date.now()),
    [interviews]
  );

  const handlePrevDay = () => {
    setScheduleDate((prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() - 1));
  };

  const handleNextDay = () => {
    setScheduleDate((prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + 1));
  };

  const handlePrevMonth = () => {
    setCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleAddInterview = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      setSubmitting(true);
      const userId = getStoredUserId();
      if (!userId) {
        setActionMessage("Session missing. Please log in again.");
        return;
      }

      await api.post(`/api/jobs/company/${userId}/interviews`, {
        ...formData,
        durationMinutes: Number(formData.durationMinutes),
        roundNumber: Number(formData.roundNumber),
      });

      setActionMessage("Interview scheduled.");
      setShowForm(false);
      setFormData({
        applicationId: "",
        scheduledAt: "",
        durationMinutes: "30",
        type: "Technical",
        roundNumber: "1",
        mode: "Online",
        location: "",
        notes: "",
      });
      await loadData();
    } catch (error: any) {
      setActionMessage(error.response?.data?.message || "Failed to schedule interview.");
    } finally {
      setSubmitting(false);
    }
  };

  const updateInterviewStatus = async (id: string, status: InterviewItem["status"]) => {
    try {
      await api.put(`/api/jobs/interviews/${id}/status`, { status });
      setActionMessage(`Interview marked ${status.toLowerCase()}.`);
      await loadData();
    } catch (error: any) {
      setActionMessage(error.response?.data?.message || "Failed to update interview.");
    }
  };

  const monthLabel = calendarMonth.toLocaleString("en-US", { month: "long", year: "numeric" });
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
  const scheduleLabel = scheduleDate.toLocaleString("en-US", { month: "long", day: "numeric" });

  return (
    <CompanyLayout>
      <div className="px-8 py-6">
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-900">Interview Schedule</h1>
            <span className="text-sm text-slate-400">Live recruiter calendar</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
              <Search size={16} className="text-slate-400" />
              <input
                placeholder="Search candidate or job..."
                className="outline-none text-sm w-48 text-slate-600"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <TopBarActions settingsPath="/company/settings" />
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-semibold"
            >
              Schedule Interview <ArrowUpRight size={14} />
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

        {showForm && (
          <div className="mb-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-semibold text-slate-800">Schedule New Interview</div>
              <button type="button" onClick={() => setShowForm(false)} className="text-xs text-slate-500">
                Close
              </button>
            </div>
            <form onSubmit={handleAddInterview} className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select
                className="p-3 border border-slate-200 rounded-lg text-sm bg-white md:col-span-2"
                value={formData.applicationId}
                onChange={(event) => setFormData({ ...formData, applicationId: event.target.value })}
                required
              >
                <option value="">Select candidate</option>
                {applications.map((application) => (
                  <option key={application._id} value={application._id}>
                    {application.studentId?.name || "Student"} • {application.jobId?.title || "Role"}
                  </option>
                ))}
              </select>
              <input
                type="datetime-local"
                className="p-3 border border-slate-200 rounded-lg text-sm"
                value={formData.scheduledAt}
                onChange={(event) => setFormData({ ...formData, scheduledAt: event.target.value })}
                required
              />
              <select
                className="p-3 border border-slate-200 rounded-lg text-sm bg-white"
                value={formData.durationMinutes}
                onChange={(event) => setFormData({ ...formData, durationMinutes: event.target.value })}
              >
                <option value="30">30 min</option>
                <option value="45">45 min</option>
                <option value="60">60 min</option>
              </select>
              <input
                placeholder="Interview type"
                className="p-3 border border-slate-200 rounded-lg text-sm"
                value={formData.type}
                onChange={(event) => setFormData({ ...formData, type: event.target.value })}
              />
              <input
                type="number"
                min="1"
                className="p-3 border border-slate-200 rounded-lg text-sm"
                value={formData.roundNumber}
                onChange={(event) => setFormData({ ...formData, roundNumber: event.target.value })}
              />
              <select
                className="p-3 border border-slate-200 rounded-lg text-sm bg-white"
                value={formData.mode}
                onChange={(event) => setFormData({ ...formData, mode: event.target.value })}
              >
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
              </select>
              <input
                placeholder={formData.mode === "Online" ? "Meeting link" : "Venue"}
                className="p-3 border border-slate-200 rounded-lg text-sm"
                value={formData.location}
                onChange={(event) => setFormData({ ...formData, location: event.target.value })}
              />
              <textarea
                placeholder="Notes"
                className="p-3 border border-slate-200 rounded-lg text-sm md:col-span-4"
                value={formData.notes}
                onChange={(event) => setFormData({ ...formData, notes: event.target.value })}
                rows={3}
              />
              <div className="md:col-span-4 flex items-center gap-3">
                <button disabled={submitting} className="bg-blue-600 text-white px-5 py-3 rounded-lg text-sm font-semibold disabled:opacity-60">
                  {submitting ? "Scheduling..." : "Add Interview"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar size={16} className="text-slate-500" />
                <div className="text-sm font-semibold text-slate-700">Today, {scheduleLabel}</div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handlePrevDay} className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500">
                  <ChevronLeft size={16} />
                </button>
                <button type="button" onClick={handleNextDay} className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500">
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {loading ? (
                <div className="text-sm text-slate-500">Loading interviews...</div>
              ) : filteredInterviews.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-400">No interviews scheduled.</div>
              ) : (
                filteredInterviews.map((interview) => (
                  <div key={interview._id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="text-xs text-slate-400 w-28">
                          {new Date(interview.scheduledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-800">{interview.studentId?.name || "Student"}</div>
                          <div className="text-xs text-slate-500">
                            {interview.jobId?.title || "Role"} • Round {interview.roundNumber} • {interview.type}
                          </div>
                          <div className="text-xs text-slate-400 mt-1">{interview.durationMinutes} min • {interview.mode}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            interview.status === "Completed"
                              ? "bg-emerald-50 text-emerald-600"
                              : interview.status === "Scheduled"
                              ? "bg-blue-50 text-blue-600"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {interview.status}
                        </span>
                        {interview.mode === "Online" && interview.location && (
                          <a
                            href={interview.location}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600"
                          >
                            Join Meeting
                          </a>
                        )}
                        {interview.status !== "Completed" && (
                          <button
                            type="button"
                            onClick={() => updateInterviewStatus(interview._id, "Completed")}
                            className="px-3 py-1.5 rounded-lg border border-emerald-200 text-emerald-600 text-sm font-semibold"
                          >
                            Mark Complete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm font-semibold text-slate-800">{monthLabel}</div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={handlePrevMonth} className="h-7 w-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500">
                    <ChevronLeft size={14} />
                  </button>
                  <button type="button" onClick={handleNextMonth} className="h-7 w-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500">
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2 text-center text-xs text-slate-400">
                {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
                  <div key={`${day}-${index}`}>{day}</div>
                ))}
                {Array.from({ length: daysInMonth }).map((_, index) => (
                  <div
                    key={index}
                    className={`h-7 w-7 rounded-full flex items-center justify-center mx-auto ${
                      index + 1 === scheduleDate.getDate() &&
                      calendarMonth.getMonth() === scheduleDate.getMonth() &&
                      calendarMonth.getFullYear() === scheduleDate.getFullYear()
                        ? "bg-blue-600 text-white"
                        : "text-slate-500"
                    }`}
                  >
                    {index + 1}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="text-sm font-semibold text-slate-800 mb-3">Follow-up Required</div>
              <div className="space-y-3">
                {feedbackRequired.length === 0 ? (
                  <div className="text-xs text-slate-500">All scorecards are up to date.</div>
                ) : (
                  feedbackRequired.map((item) => (
                    <div key={item._id} className="border border-slate-100 rounded-xl p-3">
                      <div className="text-sm font-semibold text-slate-800">{item.studentId?.name || "Candidate"}</div>
                      <div className="text-xs text-slate-500">{item.jobId?.title || "Role"}</div>
                      <button
                        type="button"
                        onClick={() => updateInterviewStatus(item._id, "Completed")}
                        className="mt-3 w-full px-3 py-2 rounded-lg border border-blue-200 text-blue-600 text-sm font-semibold"
                      >
                        Submit Scorecard
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </CompanyLayout>
  );
}
