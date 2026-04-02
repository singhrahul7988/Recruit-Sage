"use client";

import React, { useEffect, useMemo, useState } from "react";
import CollegeLayout from "../../../components/CollegeLayout";
import TopBarActions from "../../../components/TopBarActions";
import api from "@/lib/api";
import { ChevronDown, Download, Loader2, Search } from "lucide-react";

interface FilterResponse {
  years: string[];
  departments: string[];
  departmentsByYear: Record<string, string[]>;
}

interface PlacementStatsResponse {
  availableData: boolean;
  totals: {
    totalStudents: number;
    jobProfiles: number;
    totalOffers: number;
    placedStudents: number;
  };
  analytics: {
    departments: Array<{
      department: string;
      eligible: number;
      placed: number;
    }>;
    max: number;
  };
  salary: {
    average: number;
    ranges: Array<{
      label: string;
      count: number;
      percent: number;
    }>;
  };
  trends: {
    months: Array<{
      label: string;
      placed: number;
      unplaced: number;
      total: number;
    }>;
  };
}

interface CompaniesResponse {
  companies: Array<{
    name: string;
    totalOffers: number;
    placedStudents: number;
    averageCtc: number;
    maxCtc: number;
    driveCount: number;
    jobProfiles: number;
    isActivePartner: boolean;
    isExternal: boolean;
  }>;
}

const buildQueryParams = (year: string, department: string) => {
  const params = new URLSearchParams();
  if (year !== "All") {
    params.set("year", year);
  }
  if (department !== "All") {
    params.set("department", department);
  }
  return params;
};

const downloadCsv = (headers: string[], rows: Array<Array<string | number>>, fileName: string) => {
  const csv = [
    headers.join(","),
    ...rows.map((row) =>
      row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
    ),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

export default function CollegeStatisticsPage() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [searchTerm, setSearchTerm] = useState("");
  const [yearFilter, setYearFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [filters, setFilters] = useState<FilterResponse>({
    years: [],
    departments: [],
    departmentsByYear: {},
  });
  const [stats, setStats] = useState<PlacementStatsResponse | null>(null);
  const [companies, setCompanies] = useState<CompaniesResponse["companies"]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingFilters, setLoadingFilters] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [exportMessage, setExportMessage] = useState("");

  useEffect(() => {
    const loadFilters = async () => {
      try {
        const response = await api.get<FilterResponse>("/api/placements/filters");
        setFilters(response.data);
      } catch {
        setErrorMessage("Failed to load placement filters.");
      } finally {
        setLoadingFilters(false);
      }
    };

    loadFilters();
  }, []);

  const availableDepartments = useMemo(() => {
    if (yearFilter === "All") {
      return filters.departments;
    }
    return filters.departmentsByYear[yearFilter] || [];
  }, [filters, yearFilter]);

  useEffect(() => {
    if (departmentFilter !== "All" && !availableDepartments.includes(departmentFilter)) {
      setDepartmentFilter("All");
    }
  }, [availableDepartments, departmentFilter]);

  useEffect(() => {
    const loadStatistics = async () => {
      setLoading(true);
      setErrorMessage("");

      try {
        const params = buildQueryParams(yearFilter, departmentFilter);
        const [statsResponse, companiesResponse] = await Promise.all([
          api.get<PlacementStatsResponse>(`/api/placements/stats?${params.toString()}`),
          api.get<CompaniesResponse>(`/api/placements/companies?${params.toString()}`),
        ]);
        setStats(statsResponse.data);
        setCompanies(companiesResponse.data.companies);
      } catch {
        setErrorMessage("Failed to load placement statistics.");
      } finally {
        setLoading(false);
      }
    };

    if (!loadingFilters) {
      loadStatistics();
    }
  }, [departmentFilter, loadingFilters, yearFilter]);

  const filteredCompanies = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return companies
      .filter((company) => !term || company.name.toLowerCase().includes(term))
      .sort((a, b) => b.totalOffers - a.totalOffers || a.name.localeCompare(b.name));
  }, [companies, searchTerm]);

  const trendChart = useMemo(() => {
    const data = stats?.trends.months || [];
    if (data.length === 0) {
      return null;
    }

    const width = 640;
    const height = 220;
    const maxValue = Math.max(...data.map((point) => point.total), 1);
    const step = data.length > 1 ? width / (data.length - 1) : width / 2;

    const buildPath = (key: "total" | "placed" | "unplaced") =>
      data
        .map((point, index) => {
          const x = data.length > 1 ? index * step : width / 2;
          const y = height - (point[key] / maxValue) * height;
          return `${index === 0 ? "M" : "L"} ${x} ${y}`;
        })
        .join(" ");

    return {
      width,
      height,
      maxValue,
      data,
      totalPath: buildPath("total"),
      placedPath: buildPath("placed"),
      unplacedPath: buildPath("unplaced"),
    };
  }, [stats]);

  const metrics = useMemo(() => {
    const totalStudents = stats?.totals.totalStudents || 0;
    const placedStudents = stats?.totals.placedStudents || 0;
    const totalOffers = stats?.totals.totalOffers || 0;
    const placementRate =
      totalStudents > 0 ? `${Math.round((placedStudents / totalStudents) * 100)}%` : "0%";

    return [
      {
        label: "Placement Rate",
        value: placementRate,
        detail: `${placedStudents} of ${totalStudents} students placed`,
      },
      {
        label: "Avg Package",
        value: `${stats?.salary.average || 0} LPA`,
        detail: `${stats?.salary.ranges[0]?.count || 0} records in first salary band`,
      },
      {
        label: "Active Companies",
        value: String(companies.filter((company) => company.isActivePartner).length),
        detail: `${companies.length} recruiters in current selection`,
      },
      {
        label: "Offer Letters",
        value: String(totalOffers),
        detail: `${stats?.totals.jobProfiles || 0} job profiles covered`,
      },
    ];
  }, [companies, stats]);

  const handleExport = () => {
    if (!stats) {
      setExportMessage("No statistics available to export.");
      return;
    }

    if (activeTab === "Departments") {
      downloadCsv(
        ["Department", "Eligible Students", "Placed Students", "Placement Rate"],
        stats.analytics.departments.map((item) => [
          item.department,
          item.eligible,
          item.placed,
          item.eligible > 0 ? `${Math.round((item.placed / item.eligible) * 100)}%` : "0%",
        ]),
        "department_statistics.csv"
      );
      setExportMessage("Exported department statistics.");
      return;
    }

    if (activeTab === "Companies") {
      downloadCsv(
        ["Company", "Drive Count", "Total Offers", "Placed Students", "Avg CTC", "Max CTC", "Status"],
        filteredCompanies.map((company) => [
          company.name,
          company.driveCount,
          company.totalOffers,
          company.placedStudents,
          company.averageCtc,
          company.maxCtc,
          company.isActivePartner ? "Active Partner" : company.isExternal ? "External" : "Mapped",
        ]),
        "company_statistics.csv"
      );
      setExportMessage("Exported company statistics.");
      return;
    }

    if (activeTab === "Trends") {
      downloadCsv(
        ["Month", "Total Students", "Placed Students", "Unplaced Students"],
        (stats.trends.months || []).map((item) => [item.label, item.total, item.placed, item.unplaced]),
        "placement_trends.csv"
      );
      setExportMessage("Exported trend statistics.");
      return;
    }

    downloadCsv(
      ["Metric", "Value"],
      metrics.map((metric) => [metric.label, metric.value]),
      "placement_overview.csv"
    );
    setExportMessage("Exported overview statistics.");
  };

  return (
    <CollegeLayout>
      <div className="px-8 py-6">
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Placement Statistics</h1>
            <p className="text-sm text-slate-500">Live metrics from placement records, offers, and company participation.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
              <Search size={16} className="text-slate-400" />
              <input
                placeholder="Search companies..."
                className="outline-none text-sm w-44 text-slate-600"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
            <TopBarActions settingsPath="/college/settings" />
          </div>
        </header>

        {exportMessage && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {exportMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
            {errorMessage}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 mb-6">
          {["Overview", "Departments", "Companies", "Trends"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                activeTab === tab ? "bg-blue-50 text-blue-700" : "bg-white border border-slate-200 text-slate-500"
              }`}
            >
              {tab}
            </button>
          ))}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="relative">
              <select
                value={yearFilter}
                onChange={(event) => setYearFilter(event.target.value)}
                className="appearance-none border border-slate-200 rounded-lg px-3 py-2 pr-7 text-sm text-slate-600 bg-white"
                disabled={loadingFilters}
              >
                <option value="All">All Years</option>
                {filters.years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-2 top-2.5 text-slate-400" />
            </div>
            <div className="relative">
              <select
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                className="appearance-none border border-slate-200 rounded-lg px-3 py-2 pr-7 text-sm text-slate-600 bg-white"
                disabled={loadingFilters}
              >
                <option value="All">All Departments</option>
                {availableDepartments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-2 top-2.5 text-slate-400" />
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-2 bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-semibold"
            >
              <Download size={14} />
              Export CSV
            </button>
          </div>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 shadow-sm flex items-center justify-center text-slate-500">
            <Loader2 size={18} className="animate-spin mr-3" />
            Loading placement statistics...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              {metrics.map((card) => (
                <div key={card.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <div className="text-xs text-slate-500 uppercase">{card.label}</div>
                  <div className="text-2xl font-semibold text-slate-900 mt-2">{card.value}</div>
                  <div className="text-xs text-slate-400 mt-2">{card.detail}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[2fr_1fr] gap-6 mb-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">Placement Trends</div>
                    <div className="text-xs text-slate-500">Monthly placed vs unplaced students in the current selection.</div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-blue-500"></span>
                      Total
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                      Placed
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                      Unplaced
                    </span>
                  </div>
                </div>
                {!trendChart ? (
                  <div className="text-sm text-slate-500">No trend data available for the current filters.</div>
                ) : (
                  <>
                    <svg viewBox={`0 0 ${trendChart.width} ${trendChart.height}`} className="w-full h-52">
                      <path d={trendChart.totalPath} fill="none" stroke="#2563EB" strokeWidth="3" />
                      <path d={trendChart.placedPath} fill="none" stroke="#10B981" strokeWidth="2.5" strokeDasharray="5 5" />
                      <path d={trendChart.unplacedPath} fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="4 4" />
                    </svg>
                    <div
                      className="mt-3 grid text-xs text-slate-500"
                      style={{ gridTemplateColumns: `repeat(${trendChart.data.length}, minmax(0, 1fr))` }}
                    >
                      {trendChart.data.map((point) => (
                        <div key={point.label} className="text-center">
                          {point.label}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="text-sm font-semibold text-slate-800">Salary Range Analysis</div>
                <div className="text-xs text-slate-500">Distribution of highest student CTCs.</div>
                <div className="mt-5 space-y-3 text-sm">
                  {stats?.salary.ranges.length ? (
                    stats.salary.ranges.map((item) => (
                      <div key={item.label}>
                        <div className="flex items-center justify-between text-slate-600 mb-1">
                          <span>{item.label}</span>
                          <span>{item.percent}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-blue-600"
                            style={{ width: `${Math.max(item.percent, item.count > 0 ? 8 : 0)}%` }}
                          ></div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-sm text-slate-500">No salary data available.</div>
                  )}
                </div>
              </div>
            </div>

            {(activeTab === "Overview" || activeTab === "Departments") && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">Department Performance</div>
                    <div className="text-xs text-slate-500">Eligible students, placements, and conversion rate by department.</div>
                  </div>
                </div>
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-slate-400 uppercase">
                    <tr>
                      <th className="py-2">Department</th>
                      <th className="py-2">Eligible</th>
                      <th className="py-2">Placed</th>
                      <th className="py-2">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats?.analytics.departments.length ? (
                      stats.analytics.departments.map((item) => {
                        const rate =
                          item.eligible > 0 ? `${Math.round((item.placed / item.eligible) * 100)}%` : "0%";
                        return (
                          <tr key={item.department}>
                            <td className="py-3 text-slate-700">{item.department}</td>
                            <td className="py-3 text-slate-600">{item.eligible}</td>
                            <td className="py-3 text-slate-600">{item.placed}</td>
                            <td className="py-3">
                              <span className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-full">{rate}</span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={4} className="py-6 text-slate-500">
                          No department analytics available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {(activeTab === "Overview" || activeTab === "Companies") && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">Recruiter Performance</div>
                    <div className="text-xs text-slate-500">Companies sorted by total offers in the current selection.</div>
                  </div>
                  <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded-full">
                    {filteredCompanies.length} companies
                  </span>
                </div>
                <div className="space-y-4">
                  {filteredCompanies.length ? (
                    filteredCompanies.slice(0, activeTab === "Overview" ? 6 : filteredCompanies.length).map((company) => (
                      <div key={company.name} className="border border-slate-100 rounded-xl p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                          <div>
                            <div className="font-semibold text-slate-800">{company.name}</div>
                            <div className="text-xs text-slate-500">
                              {company.isActivePartner ? "Active Partner" : company.isExternal ? "External" : "Mapped Company"}
                            </div>
                          </div>
                          <div className="text-sm text-slate-500">
                            {company.totalOffers} offers • {company.driveCount} drives
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                          <div>
                            <div className="text-xs text-slate-400">Placed Students</div>
                            <div className="font-semibold text-slate-800">{company.placedStudents}</div>
                          </div>
                          <div>
                            <div className="text-xs text-slate-400">Avg CTC</div>
                            <div className="font-semibold text-slate-800">{company.averageCtc} LPA</div>
                          </div>
                          <div>
                            <div className="text-xs text-slate-400">Max CTC</div>
                            <div className="font-semibold text-slate-800">{company.maxCtc} LPA</div>
                          </div>
                          <div>
                            <div className="text-xs text-slate-400">Job Profiles</div>
                            <div className="font-semibold text-slate-800">{company.jobProfiles}</div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-sm text-slate-500">No companies match the current filters.</div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </CollegeLayout>
  );
}
