"use client";
import React, { useState } from "react";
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
    <div className="min-h-screen bg-gray-50 flex font-sans">
      
      {/* --- SIDEBAR --- */}
      <aside 
        className={`bg-white border-r border-gray-200 fixed left-0 top-0 h-screen transition-all duration-300 z-50 flex flex-col ${
          isCollapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Header */}
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          {!isCollapsed ? (
            <div className="flex items-center gap-2 text-blue-600 animate-in fade-in duration-300">
              <Hexagon size={28} fill="currentColor" className="text-blue-600" />
              <span className="text-xl font-bold text-gray-900 tracking-tight">Recruit Sage</span>
            </div>
          ) : (
            <div className="w-full flex justify-center">
              <Hexagon size={28} fill="currentColor" className="text-blue-600" />
            </div>
          )}
          
          <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 rounded-full bg-white text-gray-400 hover:text-blue-600 transition-colors absolute -right-3 top-8 shadow-sm border border-gray-200 z-50"
          >
            {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-6 px-3 space-y-6">
          {menuItems.map((group, idx) => (
            <div key={idx}>
              {!isCollapsed && (
                <h3 className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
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
                          ? "bg-blue-50 text-blue-600 font-medium" 
                          : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                      } ${isCollapsed ? "justify-center" : ""}`}
                    >
                      <item.icon size={20} className={`shrink-0 ${isActive ? "text-blue-600" : "text-gray-400 group-hover:text-gray-600"}`} />
                      
                      {!isCollapsed && (
                        <span className="truncate text-sm">{item.name}</span>
                      )}

                      {isActive && !isCollapsed && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-blue-600 rounded-r-full" />
                      )}

                      {/* Tooltip on Collapse */}
                      {isCollapsed && (
                        <div className="absolute left-16 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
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

        {/* Footer User Profile (Small) */}
        <div className="p-4 border-t border-gray-100">
           {!isCollapsed ? (
             <div className="flex items-center gap-3">
               <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-xs">
                 KB
               </div>
               <div className="flex-1 overflow-hidden">
                 <p className="text-sm font-medium text-gray-900 truncate">Kapil B.</p>
                 <p className="text-xs text-gray-500 truncate">Student • Batch 2024</p>
               </div>
               <button onClick={handleLogout} className="text-gray-400 hover:text-red-500">
                 <LogOut size={16} />
               </button>
             </div>
           ) : (
             <button onClick={handleLogout} className="w-full flex justify-center text-gray-400 hover:text-red-500">
               <LogOut size={20} />
             </button>
           )}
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
