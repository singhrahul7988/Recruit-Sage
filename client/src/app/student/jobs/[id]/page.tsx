"use client";
import React, { useEffect, useState } from "react";
import StudentLayout from "../../../../components/StudentLayout";
import { ArrowLeft, MapPin, DollarSign, Calendar, CheckCircle, FileText, Briefcase, Building2, AlertTriangle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";

export default function JobDetails({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [selectedResume, setSelectedResume] = useState("default"); // Mock selection
  const [isApplied, setIsApplied] = useState(false);
  const [job, setJob] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [studentCgpa, setStudentCgpa] = useState<number>(0);

  useEffect(() => {
    const fetchData = async () => {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
          try {
             const u = JSON.parse(storedUser);
             setStudentCgpa(parseFloat(u.cgpa || "0"));
          } catch(e) {}
      }

      try {
        // 1. Fetch Job Details
        const jobRes = await api.get(`/api/jobs/${params.id}`);
        setJob(jobRes.data);

        // 2. Check if already applied
        // We can fetch all applications and check, or try to apply and catch 400 "Already applied"
        // But for UI state, let's fetch applications
        const appsRes = await api.get("/api/student/applications");
        const hasApplied = appsRes.data.some((app: any) => 
            (app.jobId._id === params.id) || (app.jobId === params.id)
        );
        setIsApplied(hasApplied);

      } catch (error: any) {
        setErrorMsg(error.response?.data?.message || "Failed to load job details");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [params.id]);

  const handleApply = async () => {
    if (!selectedResume) {
      alert("Please select a resume first!");
      return;
    }
    
    setApplying(true);
    try {
        await api.post("/api/student/apply", { jobId: params.id });
        setIsApplied(true);
        setShowApplyModal(false);
        // alert("Application Submitted Successfully!"); // Optional: Replace with toast
    } catch (error: any) {
        alert(error.response?.data?.message || "Failed to apply");
    } finally {
        setApplying(false);
    }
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

  if (!job || errorMsg) {
    return (
      <StudentLayout>
        <div className="p-8">
            <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-500 hover:text-blue-600 mb-6 transition-colors">
            <ArrowLeft size={20} /> Back to Feed
            </button>
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2">
                <AlertTriangle size={20}/> 
                <span>{errorMsg || "Job not found."}</span>
            </div>
        </div>
      </StudentLayout>
    );
  }

  const companyName = job.companyId?.name || "Company";
  const rounds = Array.isArray(job.rounds) ? job.rounds : [];
  const isEligible = job.criteria?.minCgpa ? studentCgpa >= job.criteria.minCgpa : true;

  return (
    <StudentLayout>
      <div className="p-8 max-w-5xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-500 hover:text-blue-600 mb-6 transition-colors font-medium">
          <ArrowLeft size={18} /> Back to Jobs
        </button>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {/* Cover Header */}
          <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-700 relative">
             <div className="absolute inset-0 bg-black/10"></div>
          </div>
          
          <div className="px-8 pb-8">
            <div className="relative -top-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="flex flex-col md:flex-row items-start md:items-end gap-6">
                <div className="w-24 h-24 bg-white rounded-xl shadow-md flex items-center justify-center text-4xl font-bold text-blue-600 border-4 border-white">
                  {companyName[0]}
                </div>
                <div className="mb-1">
                  <h1 className="text-3xl font-bold text-gray-900">{job.title}</h1>
                  <p className="text-gray-600 font-medium flex items-center gap-2 mt-1">
                    <Building2 size={16}/> {companyName}
                  </p>
                </div>
              </div>
              
              <button 
                onClick={() => setShowApplyModal(true)}
                disabled={isApplied || !isEligible}
                className={`px-8 py-3 rounded-lg font-bold shadow-sm transition-all mb-1 min-w-[140px] flex justify-center ${
                  isApplied 
                    ? "bg-green-100 text-green-700 border border-green-200 cursor-default" 
                    : (!isEligible 
                        ? "bg-red-50 text-red-600 border border-red-200 cursor-not-allowed" 
                        : "bg-blue-600 hover:bg-blue-700 text-white hover:shadow-md")
                }`}
              >
                {isApplied ? (
                    <span className="flex items-center gap-2"><CheckCircle size={18}/> Applied</span>
                ) : (!isEligible ? (
                    <span className="flex items-center gap-2"><AlertTriangle size={18}/> Not Eligible</span>
                ) : "Apply Now")}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-y border-gray-100 py-6 mb-8 mt-2">
              <div className="flex items-center gap-3 text-gray-700 font-medium p-3 bg-gray-50 rounded-lg">
                <div className="p-2 bg-white rounded-md text-green-600 shadow-sm"><DollarSign size={20} /></div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">CTC / Salary</p>
                  <p className="text-gray-900">{job.ctc}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-gray-700 font-medium p-3 bg-gray-50 rounded-lg">
                <div className="p-2 bg-white rounded-md text-blue-600 shadow-sm"><MapPin size={20} /></div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Location</p>
                  <p className="text-gray-900">{job.location || "Remote"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-gray-700 font-medium p-3 bg-gray-50 rounded-lg">
                <div className="p-2 bg-white rounded-md text-orange-600 shadow-sm"><Calendar size={20} /></div>
                <div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Apply By</p>
                  <p className="text-gray-900">{new Date(job.deadline).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-8">
                <section>
                  <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <FileText size={20} className="text-blue-600" /> Description
                  </h3>
                  <div className="text-gray-600 leading-relaxed whitespace-pre-line bg-gray-50 p-6 rounded-xl border border-gray-100">
                    {job.description || "No description provided."}
                  </div>
                </section>

                <section>
                    <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                        <CheckCircle size={20} className="text-blue-600" /> Eligibility & Criteria
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                            <span className="block text-sm text-gray-500 mb-1">Minimum CGPA</span>
                            <span className="text-lg font-bold text-gray-900">{job.criteria?.minCgpa || 0}</span>
                        </div>
                        <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                            <span className="block text-sm text-gray-500 mb-1">Eligible Branches</span>
                            <div className="flex flex-wrap gap-2 mt-1">
                                {job.criteria?.branches?.length > 0 ? (
                                    job.criteria.branches.map((b: string) => (
                                        <span key={b} className="px-2 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded">
                                            {b}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-gray-900 font-medium">All Branches</span>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
              </div>

              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                  <h3 className="font-bold text-gray-900 mb-4">Selection Process</h3>
                  <div className="space-y-4 relative before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
                    {rounds.map((round: string, index: number) => (
                      <div key={index} className="relative flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold z-10 border-2 border-white shadow-sm">
                          {index + 1}
                        </div>
                        <span className="text-gray-700 font-medium">{round}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
                    <h3 className="font-bold text-blue-800 mb-2">Need Help?</h3>
                    <p className="text-sm text-blue-600 mb-4">
                        If you have questions about this role or the application process, contact the placement cell.
                    </p>
                    <button className="w-full py-2 bg-white text-blue-600 text-sm font-medium rounded-lg border border-blue-200 hover:bg-blue-50 transition-colors">
                        Contact Placement Cell
                    </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* --- Apply Modal --- */}
        {showApplyModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl transform transition-all">
              <h3 className="text-xl font-bold mb-4">Confirm Application</h3>
              <p className="text-gray-600 mb-6">
                You are applying for <span className="font-bold text-gray-900">{job.title}</span> at {companyName}.
              </p>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Resume</label>
                <select 
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                  value={selectedResume}
                  onChange={(e) => setSelectedResume(e.target.value)}
                >
                  <option value="default">Default Resume (PDF)</option>
                  <option value="custom">Upload New...</option>
                </select>
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => setShowApplyModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50"
                  disabled={applying}
                >
                  Cancel
                </button>
                <button 
                  onClick={handleApply}
                  disabled={applying}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                  {applying && <Loader2 className="w-4 h-4 animate-spin" />}
                  {applying ? "Submitting..." : "Confirm Apply"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
