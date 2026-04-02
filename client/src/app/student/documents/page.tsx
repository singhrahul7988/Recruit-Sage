"use client";
import React, { useState, useEffect, useRef } from "react";
import StudentLayout from "../../../components/StudentLayout";
import api from "@/lib/api";
import { 
  FileText, 
  Upload, 
  Trash2, 
  Download,
  CheckCircle, 
  Clock, 
  Shield, 
  MoreVertical,
  File,
  Cloud,
  Loader2
} from "lucide-react";

interface Document {
  _id: string;
  title: string;
  type: string;
  downloadUrl: string;
  size: string;
  originalName: string;
  verified: boolean;
  status: "Pending" | "Verified" | "Rejected";
  createdAt: string;
}

const allowedMimeTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
]);

const maxUploadSizeBytes = 5 * 1024 * 1024;

const getErrorMessage = (error: unknown) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as { response?: { data?: { message?: unknown } } }).response?.data?.message === "string"
  ) {
    return (error as { response: { data: { message: string } } }).response.data.message;
  }
  return "Upload failed";
};

export default function StudentDocuments() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // New Document Form
  const [newDocTitle, setNewDocTitle] = useState("");
  const [newDocType, setNewDocType] = useState("Resume");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const res = await api.get("/api/student/documents");
      setDocuments(res.data);
    } catch (err) {
      console.error("Failed to fetch documents", err);
    } finally {
      setLoading(false);
    }
  };

  const resetUploadForm = () => {
    setNewDocTitle("");
    setNewDocType("Resume");
    setSelectedFile(null);
    setUploadError("");
    setShowUploadModal(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileSelection = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      setUploadError("");
      return;
    }

    if (!allowedMimeTypes.has(file.type)) {
      setSelectedFile(null);
      setUploadError("Only PDF, DOC, DOCX, JPG, JPEG, and PNG files are allowed.");
      return;
    }

    if (file.size > maxUploadSizeBytes) {
      setSelectedFile(null);
      setUploadError("File size must be 5 MB or smaller.");
      return;
    }

    setSelectedFile(file);
    setUploadError("");
  };

  const handleUpload = async () => {
    if (!newDocTitle || !selectedFile) return;
    setUploading(true);
    setUploadError("");
    try {
        const formData = new FormData();
        formData.append("title", newDocTitle);
        formData.append("type", newDocType);
        formData.append("file", selectedFile);

        await api.post("/api/student/documents", formData, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });

        resetUploadForm();
        await fetchDocuments();
    } catch (error: unknown) {
        setUploadError(getErrorMessage(error));
    } finally {
        setUploading(false);
    }
  };

  const handleDownload = async (doc: Document) => {
    try {
      const response = await api.get(doc.downloadUrl, {
        responseType: "blob",
      });
      const blobUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = doc.originalName || `${doc.title}.pdf`;
      link.click();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      alert("Failed to download document");
    }
  };

  const handleDelete = async (id: string) => {
      if(!confirm("Are you sure you want to delete this document?")) return;
      try {
          await api.delete(`/api/student/documents/${id}`);
          setDocuments(documents.filter(d => d._id !== id));
      } catch {
          alert("Failed to delete");
      }
  };

  const filteredDocs = filter === "All" ? documents : documents.filter(d => d.type === filter);

  // Stats
  const totalSize = documents.reduce((acc, doc) => acc + parseFloat(doc.size), 0).toFixed(1);
  const verifiedCount = documents.filter(d => d.status === "Verified").length;
  const pendingCount = documents.filter(d => d.status === "Pending").length;

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center h-screen">
          <Loader2 className="animate-spin text-blue-600 w-10 h-10" />
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="p-8 max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex justify-between items-center">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Document Vault</h1>
                <p className="text-gray-500 mt-1">Manage and secure your important career documents.</p>
            </div>
            <div className="flex items-center gap-4">
                <div className="relative">
                    <input 
                        type="text" 
                        placeholder="Search documents..." 
                        className="pl-4 pr-10 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
                    />
                </div>
            </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div>
                    <p className="text-gray-500 text-sm font-medium">Total Storage</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalSize} MB <span className="text-gray-400 text-sm font-normal">/ 500 MB</span></h3>
                </div>
                <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
                    <Cloud size={24} />
                </div>
            </div>
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div>
                    <p className="text-gray-500 text-sm font-medium">Verified Docs</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-1">{verifiedCount} <span className="text-gray-400 text-sm font-normal">files</span></h3>
                </div>
                <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center text-green-600">
                    <Shield size={24} />
                </div>
            </div>
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div>
                    <p className="text-gray-500 text-sm font-medium">Pending Verification</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-1">{pendingCount} <span className="text-gray-400 text-sm font-normal">files</span></h3>
                </div>
                <div className="w-12 h-12 bg-yellow-50 rounded-lg flex items-center justify-center text-yellow-600">
                    <Clock size={24} />
                </div>
            </div>
        </div>

        {/* Filters & Actions */}
        <div className="flex justify-between items-center">
            <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
                {["All", "Resume", "Transcript", "Certificate", "ID"].map(f => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                            filter === f ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"
                        }`}
                    >
                        {f === "All" ? "All Files" : f + "s"}
                    </button>
                ))}
            </div>
            <button 
                onClick={() => setShowUploadModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 shadow-sm"
            >
                <Upload size={18} />
                Upload New
            </button>
        </div>

        {/* Document Grid */}
        {filteredDocs.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-xl border border-dashed border-gray-300">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <File className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-gray-900 font-medium mb-1">No documents found</h3>
                <p className="text-gray-500 text-sm">Upload your resume or transcripts to get started.</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredDocs.map((doc) => (
                    <div key={doc._id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all p-5 relative group">
                        <div className="flex justify-between items-start mb-4">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                doc.type === "Resume" ? "bg-red-50 text-red-600" :
                                doc.type === "Transcript" ? "bg-blue-50 text-blue-600" :
                                "bg-gray-100 text-gray-600"
                            }`}>
                                <FileText size={20} />
                            </div>
                            <button className="text-gray-400 hover:text-gray-600">
                                <MoreVertical size={18} />
                            </button>
                        </div>
                        
                        <h3 className="font-bold text-gray-900 mb-1 truncate">{doc.title}</h3>
                        <p className="text-xs text-gray-500 mb-4">{doc.size} • Updated {new Date(doc.createdAt).toLocaleDateString()}</p>
                        
                        <div className="flex items-center justify-between mt-auto">
                            <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full border ${
                                doc.status === "Verified" ? "bg-green-50 text-green-700 border-green-100" :
                                doc.status === "Rejected" ? "bg-red-50 text-red-700 border-red-100" :
                                "bg-yellow-50 text-yellow-700 border-yellow-100"
                            }`}>
                                {doc.status === "Verified" ? <CheckCircle size={10} /> : doc.status === "Rejected" ? <Shield size={10} /> : <Clock size={10} />}
                                {doc.status === "Verified" ? "VERIFIED" : doc.status.toUpperCase()}
                            </span>
                            
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    onClick={() => handleDownload(doc)}
                                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                >
                                    <Download size={16} />
                                </button>
                                <button 
                                    onClick={() => handleDelete(doc._id)}
                                    className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        )}

        {/* Upload Modal */}
        {showUploadModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl animate-in fade-in zoom-in duration-200">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Upload Document</h3>
                    
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Document Title</label>
                            <input 
                                type="text" 
                                value={newDocTitle}
                                onChange={(e) => setNewDocTitle(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                placeholder="e.g. Fall 2024 Resume"
                            />
                        </div>
                        
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Document Type</label>
                            <select 
                                value={newDocType}
                                onChange={(e) => setNewDocType(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            >
                                <option value="Resume">Resume / CV</option>
                                <option value="Transcript">Transcript / Marksheet</option>
                                <option value="Certificate">Certificate</option>
                                <option value="ID">Identity Proof</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full border-2 border-dashed border-gray-300 rounded-lg p-8 text-center bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer"
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                                className="hidden"
                                onChange={(e) => handleFileSelection(e.target.files?.[0] || null)}
                            />
                            <Upload className="mx-auto h-10 w-10 text-gray-400 mb-2" />
                            <p className="text-sm text-gray-600">
                                {selectedFile ? selectedFile.name : "Click to select a file"}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                                PDF, JPG, PNG, DOC, DOCX up to 5 MB
                            </p>
                            {selectedFile && (
                                <p className="text-xs text-blue-600 mt-2">
                                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB selected
                                </p>
                            )}
                        </button>
                        {uploadError && (
                            <p className="text-sm text-red-600">{uploadError}</p>
                        )}
                    </div>

                    <div className="flex justify-end gap-3 mt-6">
                        <button 
                            onClick={resetUploadForm}
                            className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded-lg"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleUpload}
                            disabled={!newDocTitle || !selectedFile || uploading}
                            className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                        >
                            {uploading && <Loader2 className="animate-spin w-4 h-4" />}
                            Upload
                        </button>
                    </div>
                </div>
            </div>
        )}

      </div>
    </StudentLayout>
  );
}
