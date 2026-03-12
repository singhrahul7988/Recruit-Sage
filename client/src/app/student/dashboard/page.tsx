"use client";
import React, { useEffect, useState } from "react";
import StudentLayout from "../../../components/StudentLayout";
import api from "../../../lib/api";
import {
  Send,
  Hourglass,
  Calendar,
  Trophy,
  FileText,
  Search,
  Megaphone,
  Video,
  MapPin,
  Clock,
  GraduationCap,
  FolderOpen,
} from "lucide-react";
import { useRouter } from "next/navigation";

export default function StudentDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [userName, setUserName] = useState("Student");

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const userStr = localStorage.getItem("user");
        if (userStr) {
          const user = JSON.parse(userStr);
          setUserName(user.name || "Student");
        }

        const res = await api.get("/api/student/dashboard");
        setData(res.data);
      } catch (err) {
        console.error("Failed to fetch dashboard data", err);
        setData({
          stats: { totalApplied: 0, inReview: 0, interviews: 0, offers: 0 },
          upcomingInterviews: [],
          activeApplications: [],
          notices: [],
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="p-8 max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Welcome back, {userName}!</h1>
            <p className="text-slate-500 mt-1">Here is what&apos;s happening with your placements today.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/student/profile")}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-colors shadow-sm"
            >
              <FileText size={18} /> Update Resume
            </button>
            <button
              onClick={() => router.push("/student/jobs")}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
            >
              <Search size={18} /> Browse Jobs
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Total Applied" value={data?.stats?.totalApplied || 0} icon={Send} color="text-blue-600" bg="bg-blue-50" />
          <StatCard title="In Review" value={data?.stats?.inReview || 0} icon={Hourglass} color="text-yellow-600" bg="bg-yellow-50" />
          <StatCard title="Interviews" value={data?.stats?.interviews || 0} icon={Calendar} color="text-purple-600" bg="bg-purple-50" />
          <StatCard title="Offers" value={data?.stats?.offers || 0} icon={Trophy} color="text-green-600" bg="bg-green-50" extraClass="bg-green-50/50" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                  <Calendar size={20} className="text-blue-600" /> Upcoming Interviews
                </h3>
                <button onClick={() => router.push("/student/interviews")} className="text-sm text-blue-600 font-medium hover:underline">
                  View Calendar
                </button>
              </div>

              <div className="space-y-4">
                {data?.upcomingInterviews?.length > 0 ? (
                  data.upcomingInterviews.map((interview: any) => {
                    const date = new Date(interview.scheduledAt || Date.now());
                    return (
                      <div key={interview._id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-100">
                        <div className="flex items-center gap-4">
                          <div className="flex flex-col items-center justify-center w-12 h-12 bg-white rounded-lg border border-slate-200 shadow-sm text-center">
                            <span className="text-xs font-bold text-red-500 uppercase">{date.toLocaleString("default", { month: "short" })}</span>
                            <span className="text-lg font-bold text-slate-900">{date.getDate()}</span>
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900">{interview.companyName || "Company"}</h4>
                            <p className="text-sm text-slate-500">
                              {interview.jobTitle || "Role"} • {interview.type} (Round {interview.roundNumber})
                            </p>
                            <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                              <span className="flex items-center gap-1">
                                <Clock size={12} /> {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} ({interview.durationMinutes}m)
                              </span>
                              <span className="flex items-center gap-1">
                                {interview.mode === "Online" ? <Video size={12} /> : <MapPin size={12} />}
                                {interview.mode}
                              </span>
                            </div>
                          </div>
                        </div>
                        {interview.mode === "Online" && interview.location ? (
                          <a
                            href={interview.location}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 bg-white border border-slate-200 text-sm font-medium rounded-lg hover:bg-slate-50"
                          >
                            Join
                          </a>
                        ) : (
                          <button
                            onClick={() => router.push("/student/interviews")}
                            className="px-4 py-2 bg-white border border-slate-200 text-sm font-medium rounded-lg hover:bg-slate-50"
                          >
                            Details
                          </button>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-slate-400">No upcoming interviews scheduled.</div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-slate-900">Active Applications</h3>
                <button onClick={() => router.push("/student/jobs")} className="text-sm text-blue-600 font-medium hover:underline">
                  View All ({data?.stats?.totalApplied || 0})
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 uppercase bg-slate-50/50 border-b border-slate-100">
                    <tr>
                      <th className="py-3 pl-2">Company</th>
                      <th className="py-3">Role</th>
                      <th className="py-3">Applied On</th>
                      <th className="py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data?.activeApplications?.length > 0 ? (
                      data.activeApplications.map((app: any) => (
                        <tr key={app._id} className="group hover:bg-slate-50 transition-colors">
                          <td className="py-4 pl-2 font-medium text-slate-900 flex items-center gap-3">
                            <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500">
                              {app.jobId?.companyName?.[0] || "C"}
                            </div>
                            {app.jobId?.companyName || "Company"}
                          </td>
                          <td className="py-4 text-slate-600">{app.jobId?.title || "Role"}</td>
                          <td className="py-4 text-slate-500">{new Date(app.appliedAt).toLocaleDateString()}</td>
                          <td className="py-4">
                            <StatusBadge status={app.status} />
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400">
                          No active applications yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg text-slate-900">ATS Score</h3>
                <span className="bg-blue-50 text-blue-700 text-xs font-bold px-2 py-1 rounded">Profile health</span>
              </div>

              <div className="flex items-center gap-6 mb-6">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" aria-hidden="true">
                    <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-100" />
                    <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" strokeDasharray="251.2" strokeDashoffset="50" className="text-blue-600" />
                  </svg>
                  <span className="absolute text-3xl font-bold text-slate-900">{Math.min(100, 60 + ((data?.stats?.offers || 0) * 5 + (data?.stats?.totalApplied || 0) * 2))}</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">Keep your documents and profile updated.</p>
                  <button onClick={() => router.push("/student/profile")} className="text-sm text-blue-600 hover:underline">
                    Improve Score
                  </button>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Keyword Match</span>
                  <span className="font-medium text-slate-900">{data?.stats?.totalApplied > 0 ? "Good" : "Starter"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Activity</span>
                  <span className="font-medium text-slate-900">{data?.stats?.inReview > 0 ? "Active" : "Low"}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h3 className="font-bold text-lg text-slate-900 mb-4 flex items-center gap-2">
                <Megaphone size={20} className="text-orange-500" /> Notices
              </h3>
              <div className="space-y-4">
                {data?.notices?.length > 0 ? (
                  data.notices.map((notice: any) => (
                    <div key={notice.id} className="relative pl-4 border-l-2 border-slate-200 hover:border-blue-500 transition-colors">
                      <div className={`absolute -left-[5px] top-1.5 w-2 h-2 rounded-full ${notice.type === "urgent" ? "bg-red-500" : "bg-blue-500"}`}></div>
                      <p className="text-sm font-medium text-slate-900 leading-tight mb-1">{notice.title}</p>
                      <p className="text-xs text-slate-400">{notice.date}</p>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-slate-400">No new notices.</div>
                )}
              </div>
              <button
                onClick={() => router.push("/student/notices")}
                className="w-full mt-4 py-2 text-xs font-bold text-slate-500 uppercase tracking-wide border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                View All Notices
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h3 className="font-bold text-xs uppercase text-slate-400 tracking-wider mb-4">Quick Links</h3>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => router.push("/student/academics")}
                  className="p-3 border border-slate-100 rounded-lg hover:border-blue-200 hover:bg-blue-50 transition-all flex flex-col items-center gap-2"
                >
                  <GraduationCap className="text-blue-600" size={24} />
                  <span className="text-xs font-medium text-slate-600">Academics</span>
                </button>
                <button
                  onClick={() => router.push("/student/documents")}
                  className="p-3 border border-slate-100 rounded-lg hover:border-green-200 hover:bg-green-50 transition-all flex flex-col items-center gap-2"
                >
                  <FolderOpen className="text-green-600" size={24} />
                  <span className="text-xs font-medium text-slate-600">Documents</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}

function StatCard({ title, value, icon: Icon, color, bg, extraClass = "" }: any) {
  return (
    <div className={`bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow ${extraClass}`}>
      <div className={`p-3 rounded-lg ${bg} ${color}`}>
        <Icon size={24} />
      </div>
      <div>
        <p className="text-sm text-slate-500 font-medium">{title}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Applied: "bg-gray-100 text-gray-600",
    "Under Review": "bg-yellow-100 text-yellow-700",
    "Interview Scheduled": "bg-purple-100 text-purple-700",
    "Offer Received": "bg-green-100 text-green-700",
    Rejected: "bg-red-100 text-red-700",
  };

  return <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${styles[status] || styles.Applied}`}>{status}</span>;
}
