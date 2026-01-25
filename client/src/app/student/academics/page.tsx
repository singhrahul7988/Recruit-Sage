"use client";
import React, { useEffect, useState } from "react";
import StudentLayout from "../../../components/StudentLayout";
import api from "../../../lib/api";
import { 
  GraduationCap, 
  BookOpen, 
  CheckCircle, 
  AlertTriangle,
  Mail,
  Clock,
  ExternalLink,
  Code
} from "lucide-react";

export default function StudentAcademics() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get("/api/student/academic");
        setData(res.data);
      } catch (err) {
        console.error("Failed to fetch academic data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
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
        
        {/* --- Header --- */}
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Student Academics <span className="text-gray-400 font-normal text-lg">/ Overview</span></h1>
          <div className="bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-500 shadow-sm">
            Last updated: Today, 10:30 AM
          </div>
        </div>

        {/* --- Stats Grid --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <AcademicStatCard 
            title="CGPA" 
            value={`${data?.cgpa || 0} / 10`} 
            icon={GraduationCap} 
            color="text-blue-600" 
            bg="bg-blue-50" 
          />
          <AcademicStatCard 
            title="Credits Earned" 
            value={`${data?.creditsEarned || 0} / ${data?.totalCredits || 160}`} 
            icon={BookOpen} 
            color="text-purple-600" 
            bg="bg-purple-50" 
          />
          <AcademicStatCard 
            title="Attendance" 
            value={`${data?.attendance || 0}%`} 
            subtext="Good"
            icon={CheckCircle} 
            color="text-green-600" 
            bg="bg-green-50" 
          />
          <AcademicStatCard 
            title="Active Backlogs" 
            value={data?.activeBacklogs || 0} 
            subtext={data?.activeBacklogs === 0 ? "All Clear" : "Needs Attention"}
            subtextColor={data?.activeBacklogs === 0 ? "text-green-600" : "text-red-600"}
            icon={AlertTriangle} 
            color="text-orange-600" 
            bg="bg-orange-50" 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* --- Left Column --- */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Course Performance */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-gray-900">Course Performance</h3>
                <div className="flex gap-2">
                  <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-md text-sm font-medium">Sem 5</span>
                  <span className="px-3 py-1 text-gray-400 text-sm font-medium hover:text-gray-600 cursor-pointer">Sem 4</span>
                  <span className="px-3 py-1 text-gray-400 text-sm font-medium hover:text-gray-600 cursor-pointer">All</span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b border-gray-100">
                    <tr>
                      <th className="py-3 pl-2">Code</th>
                      <th className="py-3">Course Title</th>
                      <th className="py-3 text-center">Credits</th>
                      <th className="py-3 text-center">Grade</th>
                      <th className="py-3 text-right pr-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data?.courses?.filter((c: any) => c.semester === 5).map((course: any, idx: number) => (
                      <tr key={idx} className="group hover:bg-gray-50 transition-colors">
                        <td className="py-4 pl-2 font-medium text-gray-500">{course.code}</td>
                        <td className="py-4 font-medium text-gray-900">{course.title}</td>
                        <td className="py-4 text-center text-gray-600">{course.credits}</td>
                        <td className="py-4 text-center">
                          <span className={`px-2 py-1 rounded font-bold text-xs ${
                            course.grade?.includes("A") || course.grade === "O" ? "bg-green-100 text-green-700" : 
                            course.grade?.includes("B") ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-700"
                          }`}>
                            {course.grade}
                          </span>
                        </td>
                        <td className="py-4 text-right pr-2">
                          <span className="text-green-600 font-bold text-xs bg-green-50 px-2 py-1 rounded-full">Pass</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center text-sm">
                <span className="text-gray-500">SEMESTER GPA (SGPA)</span>
                <span className="font-bold text-xl text-gray-900">8.85</span>
              </div>
            </div>

            {/* Academic Projects */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-gray-900">Academic Projects</h3>
                <button className="text-blue-600 font-medium text-sm hover:underline">+ Add Project</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data?.projects?.map((project: any, idx: number) => (
                  <div key={idx} className="border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                        {idx % 2 === 0 ? <ExternalLink size={20} /> : <Code size={20} />}
                      </div>
                      <div className="flex gap-2 text-gray-400">
                        <ExternalLink size={16} className="hover:text-blue-600 cursor-pointer" />
                        <Code size={16} className="hover:text-blue-600 cursor-pointer" />
                      </div>
                    </div>
                    <h4 className="font-bold text-gray-900 mb-2">{project.title}</h4>
                    <p className="text-sm text-gray-500 mb-4 line-clamp-2">{project.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {project.technologies.map((tech: string, tIdx: number) => (
                        <span key={tIdx} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded font-medium">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* --- Right Column --- */}
          <div className="space-y-8">
            
            {/* Faculty Advisor */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <h3 className="font-bold text-xs uppercase text-gray-400 tracking-wider mb-4">FACULTY ADVISOR</h3>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden">
                  {/* Placeholder for image */}
                  <div className="w-full h-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                    {data?.facultyAdvisor?.name?.[0]}
                  </div>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">{data?.facultyAdvisor?.name}</h4>
                  <p className="text-xs text-gray-500">{data?.facultyAdvisor?.role}</p>
                </div>
              </div>
              <div className="space-y-3 text-sm text-gray-600">
                <div className="flex items-center gap-3">
                  <Mail size={16} className="text-gray-400" />
                  <span>{data?.facultyAdvisor?.email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Clock size={16} className="text-gray-400" />
                  <span>{data?.facultyAdvisor?.officeHours}</span>
                </div>
              </div>
              <button className="w-full mt-6 py-2 border border-gray-200 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                Request Meeting
              </button>
            </div>

            {/* Certifications */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-xs uppercase text-gray-400 tracking-wider">CERTIFICATIONS</h3>
                <span className="text-xs text-blue-600 font-bold cursor-pointer hover:underline">View All</span>
              </div>
              <div className="space-y-4">
                {data?.certifications?.map((cert: any, idx: number) => (
                  <div key={idx} className="flex gap-3">
                    <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-500 shrink-0">
                      <Trophy size={14} />
                    </div>
                    <div>
                      <h5 className="font-bold text-sm text-gray-900 leading-tight">{cert.name}</h5>
                      <p className="text-xs text-gray-500 mt-1">Issued {cert.date} • {cert.validUntil ? `Valid until ${cert.validUntil}` : "No Expiry"}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Current Semester */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <h3 className="font-bold text-xs uppercase text-gray-400 tracking-wider mb-4">CURRENT SEMESTER (6TH)</h3>
              <div className="space-y-2">
                {data?.courses?.filter((c: any) => c.semester === 6).map((course: any, idx: number) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${idx === 0 ? "bg-green-500" : idx === 1 ? "bg-blue-500" : idx === 2 ? "bg-yellow-500" : "bg-purple-500"}`}></div>
                      <span className="font-medium text-sm text-gray-900">{course.title}</span>
                    </div>
                    <span className="text-xs font-bold text-gray-400">{course.code}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </StudentLayout>
  );
}

function AcademicStatCard({ title, value, subtext, subtextColor, icon: Icon, color, bg }: any) {
  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
      <div className={`w-12 h-12 rounded-lg ${bg} flex items-center justify-center ${color}`}>
        <Icon size={24} />
      </div>
      <div>
        <p className="text-xs text-gray-500 uppercase font-bold tracking-wide">{title}</p>
        <h4 className="text-2xl font-bold text-gray-900 mt-1 flex items-baseline gap-2">
          {value}
          {subtext && <span className={`text-sm font-medium ${subtextColor || "text-green-600"}`}>{subtext}</span>}
        </h4>
      </div>
    </div>
  );
}

// Icon helper for certification
import { Trophy } from "lucide-react";
