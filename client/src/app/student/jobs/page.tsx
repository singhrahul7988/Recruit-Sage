"use client";
import React, { useState, useEffect } from "react";
import StudentLayout from "../../../components/StudentLayout";
import { 
  MapPin, 
  DollarSign, 
  Calendar, 
  CheckCircle, 
  XCircle, 
  Building2, 
  AlertTriangle,
  Search,
  Filter,
  Briefcase
} from "lucide-react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";

export default function JobFeed() {
  const router = useRouter();
  const [jobs, setJobs] = useState<any[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [studentProfile, setStudentProfile] = useState({ cgpa: 0, branch: "" });
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("All"); // All, Eligible, Ineligible

  // 1. FETCH REAL JOBS
  useEffect(() => {
    const fetchJobs = async () => {
        const storedUser = localStorage.getItem("user");
        if(!storedUser) {
            setErrorMsg("Session missing. Please log in again.");
            setLoading(false);
            return;
        }
        
        const user = JSON.parse(storedUser);
        
        if (!user.collegeId) {
            setErrorMsg("Your account is not linked to a college. Please contact the placement team.");
            setLoading(false);
            return;
        }

        // Save profile for eligibility check
        setStudentProfile({ 
            cgpa: parseFloat(user.cgpa || "0"), 
            branch: user.branch || "" 
        });

        try {
            // Fetch jobs specifically for this student's college
            const url = `/api/jobs/feed/${user.collegeId}`;
            const { data } = await api.get(url);
            setJobs(data);
            setFilteredJobs(data);
        } catch (error: any) {
            setErrorMsg(error.response?.data?.message || "Failed to load jobs.");
        } finally {
            setLoading(false);
        }
    };
    fetchJobs();
  }, []);

  // 2. Filter Logic
  useEffect(() => {
    let result = jobs;

    // Search Filter
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(job => 
        job.title.toLowerCase().includes(lowerQuery) ||
        (job.companyId?.name || "").toLowerCase().includes(lowerQuery) ||
        (job.location || "").toLowerCase().includes(lowerQuery)
      );
    }

    // Eligibility Filter
    if (filterType === "Eligible") {
      result = result.filter(job => {
        const isCgpaOk = studentProfile.cgpa >= (job.criteria?.minCgpa || 0);
        const isBranchOk = !job.criteria?.branches?.length || job.criteria.branches.includes(studentProfile.branch);
        return isCgpaOk && isBranchOk;
      });
    }

    setFilteredJobs(result);
  }, [searchQuery, filterType, jobs, studentProfile]);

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
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Job Openings</h1>
            <p className="text-gray-500 mt-1">
              Based on your Profile (CGPA: <span className="font-bold text-black">{studentProfile.cgpa}</span>)
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
             <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input 
                type="text" 
                placeholder="Search roles, companies..." 
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-64"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="flex bg-gray-100 p-1 rounded-lg">
              <button 
                onClick={() => setFilterType("All")}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${filterType === "All" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
              >
                All
              </button>
              <button 
                onClick={() => setFilterType("Eligible")}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${filterType === "Eligible" ? "bg-white text-green-700 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
              >
                Eligible
              </button>
            </div>
          </div>
        </div>

        {/* DEBUG MESSAGE BOX */}
        {errorMsg && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2">
                <AlertTriangle size={20}/> 
                <span>{errorMsg}</span>
            </div>
        )}

        {filteredJobs.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-dashed border-gray-300">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Briefcase className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-gray-900 font-medium mb-1">No jobs found</h3>
                <p className="text-gray-500 text-sm">Try adjusting your filters or search query.</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredJobs.map((job) => {
                // ELIGIBILITY LOGIC
                const isCgpaOk = studentProfile.cgpa >= (job.criteria?.minCgpa || 0);
                const isBranchOk = !job.criteria?.branches?.length || job.criteria.branches.includes(studentProfile.branch);
                const isEligible = isCgpaOk && isBranchOk; 
                
                let ineligibilityReason = "";
                if (!isCgpaOk) ineligibilityReason = `Req: ${job.criteria?.minCgpa}+ CGPA`;
                else if (!isBranchOk) ineligibilityReason = `Branch mismatch`;

                return (
                <div 
                  key={job._id} 
                  onClick={() => router.push(`/student/jobs/${job._id}`)}
                  className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all cursor-pointer group relative overflow-hidden"
                >
                    {/* Eligibility Badge */}
                    <div className={`absolute top-4 right-4 flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${
                    isEligible 
                      ? "bg-green-50 text-green-700 border-green-100" 
                      : "bg-red-50 text-red-700 border-red-100"
                    }`}>
                      {isEligible ? <CheckCircle size={12}/> : <XCircle size={12}/>}
                      {isEligible ? "Eligible" : ineligibilityReason}
                    </div>

                    <div className="p-6">
                      <div className="w-12 h-12 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-lg font-bold mb-4 group-hover:scale-110 transition-transform">
                        {job.companyId?.name?.[0] || "C"}
                      </div>

                      <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors line-clamp-1">{job.title}</h3>
                      <p className="text-sm text-gray-500 font-medium mb-4 flex items-center gap-1">
                        <Building2 size={14} /> {job.companyId?.name || "Company"}
                      </p>

                      <div className="space-y-2 mb-6">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <MapPin size={16} className="text-gray-400" />
                          <span className="truncate">{job.location || "Remote"}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <DollarSign size={16} className="text-gray-400" />
                          <span>{job.ctc}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar size={16} className="text-gray-400" />
                          <span>Apply by {new Date(job.deadline).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                         <span className="text-xs font-medium text-gray-400">Posted {new Date(job.createdAt).toLocaleDateString()}</span>
                         <span className="text-sm font-medium text-blue-600 group-hover:translate-x-1 transition-transform">View Details &rarr;</span>
                      </div>
                    </div>
                </div>
                );
            })}
            </div>
        )}
      </div>
    </StudentLayout>
  );
}
