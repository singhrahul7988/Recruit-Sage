"use client";
import React, { useEffect, useState } from "react";
import StudentLayout from "../../../components/StudentLayout";
import api from "../../../lib/api";
import { 
  Calendar, 
  Video, 
  MapPin, 
  Clock, 
  Briefcase, 
  CheckCircle, 
  XCircle,
  AlertCircle
} from "lucide-react";

interface Interview {
  _id: string;
  companyName: string;
  jobTitle: string;
  type: string;
  roundNumber: number;
  scheduledAt: string;
  durationMinutes: number;
  mode: "Online" | "Offline";
  location?: string;
  status: "Scheduled" | "Completed" | "Cancelled" | "Rescheduled";
  notes?: string;
}

export default function StudentInterviews() {
  const [loading, setLoading] = useState(true);
  const [interviews, setInterviews] = useState<Interview[]>([]);

  useEffect(() => {
    const fetchInterviews = async () => {
      try {
        const res = await api.get("/api/student/interviews");
        setInterviews(res.data);
      } catch (err) {
        console.error("Failed to fetch interviews", err);
      } finally {
        setLoading(false);
      }
    };
    fetchInterviews();
  }, []);

  const upcoming = interviews.filter(i => new Date(i.scheduledAt) > new Date() && i.status === "Scheduled");
  const past = interviews.filter(i => new Date(i.scheduledAt) <= new Date() || i.status !== "Scheduled");

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { 
      weekday: 'long', 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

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
        
        {/* --- Header --- */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Interviews</h1>
            <p className="text-gray-500 mt-1">Manage your upcoming schedules and view past history.</p>
          </div>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Calendar View
          </button>
        </div>

        {/* --- Upcoming Interviews --- */}
        <section>
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" />
            Upcoming Schedules
          </h2>
          
          {upcoming.length === 0 ? (
            <div className="bg-white rounded-xl p-8 text-center border border-gray-100 shadow-sm">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-gray-900 font-medium mb-1">No upcoming interviews</h3>
              <p className="text-gray-500 text-sm">When you're shortlisted, your schedule will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {upcoming.map((interview) => (
                <div key={interview._id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col md:flex-row gap-6 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-blue-600"></div>
                  
                  {/* Date Badge */}
                  <div className="flex-shrink-0 flex flex-col items-center justify-center bg-blue-50 text-blue-700 rounded-lg w-20 h-20">
                    <span className="text-xs font-bold uppercase">{new Date(interview.scheduledAt).toLocaleString('default', { month: 'short' })}</span>
                    <span className="text-2xl font-bold">{new Date(interview.scheduledAt).getDate()}</span>
                  </div>

                  <div className="flex-1 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">{interview.jobTitle}</h3>
                        <p className="text-gray-600 font-medium">{interview.companyName}</p>
                      </div>
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full border border-blue-200">
                        {interview.type}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-y-2 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        {formatTime(interview.scheduledAt)} ({interview.durationMinutes}m)
                      </div>
                      <div className="flex items-center gap-2">
                        {interview.mode === 'Online' ? <Video className="w-4 h-4 text-gray-400" /> : <MapPin className="w-4 h-4 text-gray-400" />}
                        {interview.mode}
                      </div>
                    </div>

                    {interview.notes && (
                      <div className="bg-yellow-50 text-yellow-800 text-xs p-3 rounded-md border border-yellow-100 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                        {interview.notes}
                      </div>
                    )}

                    <div className="pt-2">
                      {interview.location && interview.mode === 'Online' && (
                        <a 
                          href={interview.location} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center w-full md:w-auto px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          Join Meeting
                        </a>
                      )}
                      {interview.location && interview.mode === 'Offline' && (
                        <p className="text-sm text-gray-700">
                          <span className="font-semibold">Venue:</span> {interview.location}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* --- Past Interviews --- */}
        {past.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-gray-400" />
              Past History
            </h2>
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 font-semibold text-gray-700">Company & Role</th>
                    <th className="px-6 py-4 font-semibold text-gray-700">Date</th>
                    <th className="px-6 py-4 font-semibold text-gray-700">Type</th>
                    <th className="px-6 py-4 font-semibold text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {past.map((interview) => (
                    <tr key={interview._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{interview.companyName}</div>
                        <div className="text-gray-500 text-xs">{interview.jobTitle}</div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {formatDate(interview.scheduledAt)}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {interview.type} (Round {interview.roundNumber})
                      </td>
                      <td className="px-6 py-4">
                        {interview.status === 'Completed' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                            <CheckCircle className="w-3 h-3" /> Completed
                          </span>
                        )}
                        {interview.status === 'Cancelled' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                            <XCircle className="w-3 h-3" /> Cancelled
                          </span>
                        )}
                        {interview.status === 'Rescheduled' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
                            <Clock className="w-3 h-3" /> Rescheduled
                          </span>
                        )}
                         {interview.status === 'Scheduled' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                            <Clock className="w-3 h-3" /> Scheduled
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </StudentLayout>
  );
}
