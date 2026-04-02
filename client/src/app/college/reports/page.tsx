"use client";

import React, { useEffect, useMemo, useState } from "react";
import CollegeLayout from "../../../components/CollegeLayout";
import TopBarActions from "../../../components/TopBarActions";
import api from "@/lib/api";
import { Download, FileText, Loader2, RotateCcw, Search } from "lucide-react";

type ReportType =
  | "Placement Summary"
  | "Offer Analysis"
  | "Company Engagement"
  | "Unplaced Students";

type ExportFormat = "CSV" | "PDF";

interface FilterResponse {
  years: string[];
  departments: string[];
  departmentsByYear: Record<string, string[]>;
}

interface PlacementRecord {
  _id: string;
  studentId: string;
  studentName: string;
  department: string;
  classYear: string;
  companyName: string;
  jobProfile: string;
  offersReceived: number;
  ctcLpa: number;
  placedStatus: "Yes" | "No";
  offerDate: string | null;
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

interface RecordsResponse {
  total: number;
  records: PlacementRecord[];
}

interface ReportPayload {
  headers: string[];
  rows: Array<Array<string | number>>;
  summary: Array<{ label: string; value: string | number }>;
}

interface GeneratedReport {
  id: string;
  name: string;
  type: ReportType;
  generatedOn: string;
  format: ExportFormat;
  status: "Ready";
  filters: string;
  rowCount: number;
  payload: ReportPayload;
}

const getErrorMessage = (error: unknown, fallback: string) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as { response?: { data?: { message?: unknown } } }).response?.data?.message === "string"
  ) {
    return (error as { response: { data: { message: string } } }).response.data.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};

const quickReports: Array<{ title: ReportType; description: string; tag: string }> = [
  {
    title: "Placement Summary",
    description: "Overall stats, placed vs unplaced, salary ranges, and monthly movement.",
    tag: "Executive",
  },
  {
    title: "Offer Analysis",
    description: "Placed students, offers received, CTC, and offer dates.",
    tag: "Operations",
  },
  {
    title: "Company Engagement",
    description: "Recruiter participation, drives, offers, and salary patterns.",
    tag: "Corporate",
  },
  {
    title: "Unplaced Students",
    description: "Students still unplaced in the selected cohort.",
    tag: "Action Required",
  },
];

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
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

const openPrintableReport = (title: string, summary: ReportPayload["summary"], payload: ReportPayload) => {
  const printableWindow = window.open("", "_blank", "noopener,noreferrer,width=980,height=720");
  if (!printableWindow) {
    return false;
  }

  const summaryMarkup = summary
    .map(
      (item) =>
        `<div style="padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
          <div style="font-size:12px;color:#64748b;">${item.label}</div>
          <div style="font-size:18px;font-weight:700;color:#0f172a;">${item.value}</div>
        </div>`
    )
    .join("");

  const tableMarkup = payload.rows
    .map(
      (row) =>
        `<tr>${row
          .map(
            (value) =>
              `<td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#334155;">${value}</td>`
          )
          .join("")}</tr>`
    )
    .join("");

  printableWindow.document.write(`
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
          h1 { margin: 0 0 8px; font-size: 28px; }
          p { margin: 0 0 20px; color: #64748b; }
          .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 24px; }
          table { width: 100%; border-collapse: collapse; }
          th { text-align: left; padding: 10px 12px; font-size: 12px; color: #475569; background: #f8fafc; border-bottom: 1px solid #cbd5e1; }
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        <p>Generated on ${new Date().toLocaleString()}</p>
        <div class="summary">${summaryMarkup}</div>
        <table>
          <thead>
            <tr>${payload.headers
              .map((header) => `<th>${header}</th>`)
              .join("")}</tr>
          </thead>
          <tbody>${tableMarkup}</tbody>
        </table>
        <script>
          window.onload = function () {
            window.print();
          };
        </script>
      </body>
    </html>
  `);
  printableWindow.document.close();
  return true;
};

const formatDateLabel = (value: string | null) => {
  if (!value) {
    return "N/A";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "N/A";
  }
  return date.toLocaleDateString();
};

export default function CollegeReportsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [reportType, setReportType] = useState<ReportType>("Placement Summary");
  const [yearFilter, setYearFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [format, setFormat] = useState<ExportFormat>("CSV");
  const [filters, setFilters] = useState<FilterResponse>({
    years: [],
    departments: [],
    departmentsByYear: {},
  });
  const [generatedReports, setGeneratedReports] = useState<GeneratedReport[]>([]);
  const [actionMessage, setActionMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingFilters, setLoadingFilters] = useState(true);

  useEffect(() => {
    const loadFilters = async () => {
      try {
        const response = await api.get<FilterResponse>("/api/placements/filters");
        setFilters(response.data);
      } catch {
        setActionMessage("Failed to load placement filters.");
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

  const filteredReports = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      return generatedReports;
    }
    return generatedReports.filter(
      (report) =>
        report.name.toLowerCase().includes(term) ||
        report.type.toLowerCase().includes(term) ||
        report.filters.toLowerCase().includes(term)
    );
  }, [generatedReports, searchTerm]);

  const resetBuilder = () => {
    setReportType("Placement Summary");
    setYearFilter("All");
    setDepartmentFilter("All");
    setStartDate("");
    setEndDate("");
    setFormat("CSV");
    setActionMessage("");
  };

  const buildPayload = (
    type: ReportType,
    stats: PlacementStatsResponse,
    records: PlacementRecord[],
    companies: CompaniesResponse["companies"]
  ): ReportPayload => {
    const rangeStart = startDate ? new Date(startDate) : null;
    const rangeEnd = endDate ? new Date(endDate) : null;
    const placedRecords = records.filter((record) => record.placedStatus === "Yes");
    const datedPlacedRecords = placedRecords.filter((record) => {
      if (!rangeStart && !rangeEnd) {
        return true;
      }
      if (!record.offerDate) {
        return false;
      }
      const offerDate = new Date(record.offerDate);
      if (Number.isNaN(offerDate.getTime())) {
        return false;
      }
      if (rangeStart && offerDate < rangeStart) {
        return false;
      }
      if (rangeEnd) {
        const inclusiveEnd = new Date(rangeEnd);
        inclusiveEnd.setHours(23, 59, 59, 999);
        if (offerDate > inclusiveEnd) {
          return false;
        }
      }
      return true;
    });

    if (type === "Placement Summary") {
      const placementRate =
        stats.totals.totalStudents > 0
          ? `${Math.round((stats.totals.placedStudents / stats.totals.totalStudents) * 100)}%`
          : "0%";

      const summary = [
        { label: "Total Students", value: stats.totals.totalStudents },
        { label: "Placed Students", value: stats.totals.placedStudents },
        { label: "Total Offers", value: stats.totals.totalOffers },
        { label: "Placement Rate", value: placementRate },
        { label: "Avg CTC", value: `${stats.salary.average} LPA` },
      ];

      const rows: Array<Array<string | number>> = [
        ...summary.map((item) => ["Summary", item.label, item.value, ""]),
        ...stats.analytics.departments.map((item) => [
          "Department",
          item.department,
          item.placed,
          item.eligible,
        ]),
        ...stats.salary.ranges.map((item) => ["Salary Range", item.label, item.count, `${item.percent}%`]),
        ...stats.trends.months.map((item) => ["Monthly Trend", item.label, item.placed, item.unplaced]),
      ];

      return {
        headers: ["Category", "Label", "Primary Value", "Secondary Value"],
        rows,
        summary,
      };
    }

    if (type === "Offer Analysis") {
      return {
        headers: [
          "Student ID",
          "Student Name",
          "Department",
          "Company",
          "Job Profile",
          "Offers",
          "CTC (LPA)",
          "Offer Date",
        ],
        rows: datedPlacedRecords.map((record) => [
          record.studentId,
          record.studentName,
          record.department,
          record.companyName,
          record.jobProfile,
          record.offersReceived,
          record.ctcLpa,
          formatDateLabel(record.offerDate),
        ]),
        summary: [
          { label: "Placed Records", value: datedPlacedRecords.length },
          { label: "Date Filter", value: startDate || endDate ? "Applied" : "All offers" },
          { label: "Avg CTC", value: `${stats.salary.average} LPA` },
        ],
      };
    }

    if (type === "Company Engagement") {
      return {
        headers: [
          "Company",
          "Drive Count",
          "Total Offers",
          "Placed Students",
          "Avg CTC (LPA)",
          "Max CTC (LPA)",
          "Status",
        ],
        rows: companies.map((company) => [
          company.name,
          company.driveCount,
          company.totalOffers,
          company.placedStudents,
          company.averageCtc,
          company.maxCtc,
          company.isActivePartner ? "Active Partner" : company.isExternal ? "External" : "Mapped",
        ]),
        summary: [
          { label: "Participating Companies", value: companies.length },
          { label: "Active Partners", value: companies.filter((company) => company.isActivePartner).length },
          { label: "Total Offers", value: companies.reduce((sum, company) => sum + company.totalOffers, 0) },
        ],
      };
    }

    const unplacedRows = records
      .filter((record) => record.placedStatus === "No")
      .map((record) => [
        record.studentId,
        record.studentName,
        record.department,
        record.classYear,
        record.companyName,
        record.jobProfile,
      ]);

    return {
      headers: ["Student ID", "Student Name", "Department", "Class Year", "Company", "Job Profile"],
      rows: unplacedRows,
      summary: [
        { label: "Unplaced Students", value: unplacedRows.length },
        { label: "Selected Year", value: yearFilter },
        { label: "Selected Department", value: departmentFilter },
      ],
    };
  };

  const handleGenerate = async () => {
    setLoading(true);
    setActionMessage("");

    try {
      const params = buildQueryParams(yearFilter, departmentFilter);
      const [statsResponse, recordsResponse, companiesResponse] = await Promise.all([
        api.get<PlacementStatsResponse>(`/api/placements/stats?${params.toString()}`),
        api.get<RecordsResponse>(`/api/placements/records?${params.toString()}`),
        api.get<CompaniesResponse>(`/api/placements/companies?${params.toString()}`),
      ]);

      const payload = buildPayload(
        reportType,
        statsResponse.data,
        recordsResponse.data.records,
        companiesResponse.data.companies
      );

      if (payload.rows.length === 0) {
        throw new Error("No reportable data found for the selected filters.");
      }

      const reportName = `${reportType.replace(/\s+/g, "_")}_${yearFilter}_${departmentFilter}`;
      const newReport: GeneratedReport = {
        id: `report-${Date.now()}`,
        name: reportName,
        type: reportType,
        generatedOn: new Date().toLocaleString(),
        format,
        status: "Ready",
        filters: `${yearFilter} / ${departmentFilter}`,
        rowCount: payload.rows.length,
        payload,
      };

      setGeneratedReports((current) => [newReport, ...current]);
      setActionMessage(`Generated ${reportType} with ${payload.rows.length} rows of live placement data.`);

      await api.post("/api/notifications/report-ready", {
        title: "Report ready",
        detail: `${reportType} report for ${yearFilter} / ${departmentFilter} is ready.`,
      });
    } catch (error: unknown) {
      setActionMessage(getErrorMessage(error, "Failed to generate report."));
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = (report: GeneratedReport) => {
    if (report.format === "CSV") {
      downloadCsv(report.payload.headers, report.payload.rows, `${report.name}.csv`);
      setActionMessage(`Downloaded ${report.name}.csv`);
      return;
    }

    const opened = openPrintableReport(report.name, report.payload.summary, report.payload);
    setActionMessage(
      opened
        ? `Opened print dialog for ${report.name}. Save it as PDF from the browser print window.`
        : "Unable to open the print view for this report."
    );
  };

  const handleDownloadHistory = () => {
    const headers = ["Report Name", "Type", "Generated On", "Format", "Status", "Filters", "Rows"];
    const rows = filteredReports.map((report) => [
      report.name,
      report.type,
      report.generatedOn,
      report.format,
      report.status,
      report.filters,
      report.rowCount,
    ]);
    downloadCsv(headers, rows, "placement_report_history.csv");
    setActionMessage("Downloaded report history.");
  };

  return (
    <CollegeLayout>
      <div className="px-8 py-6">
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Reports Center</h1>
            <p className="text-sm text-slate-500">
              Generate exports from live placement records instead of local demo data.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
              <Search size={16} className="text-slate-400" />
              <input
                placeholder="Search generated reports..."
                className="outline-none text-sm w-52 text-slate-600"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
            <TopBarActions settingsPath="/college/settings" />
          </div>
        </header>

        {actionMessage && (
          <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            {actionMessage}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm mb-6">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <div>
              <div className="text-sm font-semibold text-slate-800">Custom Report Builder</div>
              <p className="text-xs text-slate-500">Each report is generated from the current placement APIs.</p>
            </div>
            <button
              type="button"
              onClick={resetBuilder}
              className="inline-flex items-center gap-2 text-xs text-slate-500 font-semibold"
            >
              <RotateCcw size={14} />
              Reset
            </button>
          </div>
          <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase">Report Type</label>
              <select
                className="mt-2 w-full p-3 border border-slate-200 rounded-lg text-sm bg-white"
                value={reportType}
                onChange={(event) => setReportType(event.target.value as ReportType)}
              >
                {quickReports.map((report) => (
                  <option key={report.title} value={report.title}>
                    {report.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase">Class Year</label>
              <select
                className="mt-2 w-full p-3 border border-slate-200 rounded-lg text-sm bg-white"
                value={yearFilter}
                onChange={(event) => setYearFilter(event.target.value)}
                disabled={loadingFilters}
              >
                <option value="All">All Years</option>
                {filters.years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase">Department</label>
              <select
                className="mt-2 w-full p-3 border border-slate-200 rounded-lg text-sm bg-white"
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                disabled={loadingFilters}
              >
                <option value="All">All Departments</option>
                {availableDepartments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="mt-2 w-full p-3 border border-slate-200 rounded-lg text-sm bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="mt-2 w-full p-3 border border-slate-200 rounded-lg text-sm bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase">Format</label>
              <select
                className="mt-2 w-full p-3 border border-slate-200 rounded-lg text-sm bg-white"
                value={format}
                onChange={(event) => setFormat(event.target.value as ExportFormat)}
              >
                <option value="CSV">CSV</option>
                <option value="PDF">PDF</option>
              </select>
            </div>
          </div>
          <div className="px-6 pb-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading || loadingFilters}
              className="inline-flex items-center gap-2 bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
              Generate Report
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          {quickReports.map((report) => (
            <div key={report.title} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="text-sm font-semibold text-slate-800">{report.title}</div>
              <div className="text-xs text-slate-500 mt-2">{report.description}</div>
              <span className="inline-flex mt-4 text-[11px] uppercase tracking-wider bg-slate-100 text-slate-500 px-2 py-1 rounded-full">
                {report.tag}
              </span>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-200">
            <div>
              <div className="text-sm font-semibold text-slate-800">Generated Reports</div>
              <div className="text-xs text-slate-500">History for this session, backed by live placement data.</div>
            </div>
            <button
              type="button"
              onClick={handleDownloadHistory}
              disabled={filteredReports.length === 0}
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 disabled:text-slate-300"
            >
              <Download size={16} />
              Export History
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="text-xs uppercase text-slate-400 border-b border-slate-200">
                <tr>
                  <th className="p-4">Report</th>
                  <th className="p-4">Filters</th>
                  <th className="p-4">Generated On</th>
                  <th className="p-4">Format</th>
                  <th className="p-4">Rows</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredReports.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">
                      No reports generated yet.
                    </td>
                  </tr>
                ) : (
                  filteredReports.map((report) => (
                    <tr key={report.id} className="hover:bg-slate-50">
                      <td className="p-4">
                        <div className="font-semibold text-slate-800">{report.name}</div>
                        <div className="text-xs text-slate-500">{report.type}</div>
                      </td>
                      <td className="p-4 text-slate-500">{report.filters}</td>
                      <td className="p-4 text-slate-500">{report.generatedOn}</td>
                      <td className="p-4">
                        <span className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-600">
                          {report.format}
                        </span>
                      </td>
                      <td className="p-4 text-slate-500">{report.rowCount}</td>
                      <td className="p-4">
                        <span className="text-xs px-2 py-1 rounded-full bg-emerald-50 text-emerald-600">
                          {report.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownloadReport(report)}
                          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600"
                        >
                          <Download size={14} />
                          Download
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </CollegeLayout>
  );
}
