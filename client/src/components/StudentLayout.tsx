"use client";
import React, { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  Briefcase, 
  GraduationCap, 
  Calendar, 
  FolderOpen, 
  User, 
  Settings, 
  LogOut, 
  ChevronLeft, 
  ChevronRight,
  Hexagon
} from "lucide-react";
import { useRouter, usePathname } from "next/navigation";

interface LayoutProps {
  children: React.ReactNode;
}

export default function StudentLayout({ children }: LayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [userName, setUserName] = useState("Student");
  const [userEmail, setUserEmail] = useState("student@college.edu");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        setUserName(user.name || "Student");
        setUserEmail(user.email || "student@college.edu");
      } catch {
        // Fallback
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/");
  };

  const menuItems = [
    { section: "TALENT SUITE", items: [
      { name: "Dashboard", icon: LayoutDashboard, path: "/student/dashboard" },
      { name: "Job Openings", icon: Briefcase, path: "/student/jobs" },
      { name: "Interviews", icon: Calendar, path: "/student/interviews" },
    ]},
    { section: "MANAGEMENT", items: [
      { name: "My Profile", icon: User, path: "/student/profile" },
      { name: "Academics", icon: GraduationCap, path: "/student/academics" },
      { name: "Documents", icon: FolderOpen, path: "/student/documents" },
      { name: "Settings", icon: Settings, path: "/student/settings" },
    ]}
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      
      {/* --- SIDEBAR --- */}
      <aside 
        className={`bg-white border-r border-slate-200 fixed left-0 top-0 h-screen transition-all duration-300 z-50 flex flex-col ${
          isCollapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Header */}
        <div className={`px-6 py-5 border-b border-slate-200 flex items-center ${isCollapsed ? "justify-center" : "gap-3"}`}>
          <div className="h-10 w-10 rounded-xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0">
             <Hexagon size={20} fill="currentColor" />
          </div>
          {!isCollapsed && (
            <div>
              <div className="text-sm font-semibold text-blue-600 uppercase tracking-wide">Recruit Sage</div>
              <div className="text-xs text-slate-500">Student Portal</div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={`p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors absolute -right-3 top-20 shadow-md border border-slate-200 ${
              isCollapsed ? "left-12" : ""
            }`}
          >
            {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-6 px-3 space-y-6">
          {menuItems.map((group, idx) => (
            <div key={idx}>
              {!isCollapsed && (
                <h3 className="px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  {group.section}
                </h3>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = pathname.startsWith(item.path);
                  return (
                    <button
                      key={item.name}
                      onClick={() => router.push(item.path)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group relative ${
                        isActive 
                          ? "bg-blue-50 text-blue-700 font-semibold" 
                          : "text-slate-600 hover:bg-slate-100"
                      } ${isCollapsed ? "justify-center" : ""}`}
                    >
                      <item.icon size={18} className={`shrink-0 ${isActive ? "text-blue-700" : "text-slate-500 group-hover:text-slate-700"}`} />
                      
                      {!isCollapsed && (
                        <span className="truncate text-sm">{item.name}</span>
                      )}

                      {/* Tooltip on Collapse */}
                      {isCollapsed && (
                        <div className="absolute left-14 bg-slate-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
                          {item.name}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer User Profile & Logout */}
        <div className="px-4 py-4 border-t border-slate-200">
          <div className={`flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors ${isCollapsed ? "justify-center" : ""}`}>
            <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm flex-shrink-0">
              {userName.charAt(0).toUpperCase()}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-slate-700 truncate">{userName}</div>
                <div className="text-xs text-slate-400 truncate">{userEmail}</div>
              </div>
            )}
            {!isCollapsed && (
              <button onClick={() => router.push("/student/settings")} className="text-slate-400 hover:text-slate-600">
                <Settings size={16} />
              </button>
            )}
          </div>

          <button
            onClick={handleLogout}
            className={`mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 ${isCollapsed ? "p-2" : ""}`}
            title={isCollapsed ? "Sign Out" : ""}
          >
            <LogOut size={16} />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* --- MAIN CONTENT WRAPPER --- */}
      <main 
        className={`flex-1 transition-all duration-300 ${
          isCollapsed ? "ml-20" : "ml-64"
        }`}
      >
        {children}
      </main>

    </div>
  );
}
