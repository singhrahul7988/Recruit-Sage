"use client";
import React, { useState, useEffect } from "react";
import StudentLayout from "../../../components/StudentLayout";
import api from "@/lib/api";
import { 
  User, 
  Lock, 
  Bell, 
  Shield, 
  Save, 
  Loader2,
  CheckCircle,
  AlertCircle
} from "lucide-react";

export default function StudentSettings() {
  const [activeTab, setActiveTab] = useState("personal");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Form States
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    bio: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
    notifications: {
      email: true,
      sms: true,
      browser: true
    }
  });

  useEffect(() => {
    // Load initial data from localStorage
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setFormData(prev => ({
        ...prev,
        firstName: user.name.split(" ")[0] || "",
        lastName: user.name.split(" ").slice(1).join(" ") || "",
        email: user.email || "",
        phone: user.phone || "",
        bio: user.bio || "",
        notifications: user.notificationPreferences || { email: true, sms: true, browser: true }
      }));
    }
  }, []);

  const getErrorMessage = (error: unknown) => {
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

    return "Failed to update settings";
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleToggle = (key: string) => {
    setFormData(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: !prev.notifications[key as keyof typeof prev.notifications]
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
        const payload: Record<string, unknown> = {};
        
        if (activeTab === "personal") {
            payload.name = `${formData.firstName} ${formData.lastName}`.trim();
            payload.phone = formData.phone;
            payload.bio = formData.bio;
        } else if (activeTab === "password") {
            if (!formData.currentPassword) {
                throw new Error("Current password is required");
            }
            if (formData.newPassword !== formData.confirmPassword) {
                throw new Error("New passwords do not match");
            }
            if (formData.newPassword.length < 6) {
                throw new Error("Password must be at least 6 characters");
            }
            payload.currentPassword = formData.currentPassword;
            payload.newPassword = formData.newPassword;
        } else if (activeTab === "notifications") {
            payload.notificationPreferences = formData.notifications;
        }

        const res = await api.put("/api/student/settings", payload);
        
        // Update LocalStorage
        const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
        const updatedUser = { ...storedUser, ...res.data.user };
        localStorage.setItem("user", JSON.stringify(updatedUser));

        setSuccessMsg("Settings updated successfully!");
        
        // Clear password fields
        if (activeTab === "password") {
            setFormData(prev => ({ ...prev, currentPassword: "", newPassword: "", confirmPassword: "" }));
        }

    } catch (error: unknown) {
        setErrorMsg(getErrorMessage(error));
    } finally {
        setLoading(false);
    }
  };

  const tabs = [
    { id: "personal", label: "Personal Info", icon: User },
    { id: "password", label: "Password & Security", icon: Lock },
    { id: "notifications", label: "Notifications", icon: Bell },
  ];

  return (
    <StudentLayout>
      <div className="p-8 max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Account Settings</h1>

        <div className="flex flex-col md:flex-row gap-8">
            {/* Sidebar */}
            <aside className="w-full md:w-64 shrink-0 space-y-2">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => { setActiveTab(tab.id); setSuccessMsg(""); setErrorMsg(""); }}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                            activeTab === tab.id 
                            ? "bg-white text-blue-600 shadow-sm border border-gray-200" 
                            : "text-gray-600 hover:bg-gray-100"
                        }`}
                    >
                        <tab.icon size={18} />
                        {tab.label}
                    </button>
                ))}
            </aside>

            {/* Content Area */}
            <div className="flex-1">
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8">
                    
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">
                                {tabs.find(t => t.id === activeTab)?.label}
                            </h2>
                            <p className="text-sm text-gray-500 mt-1">
                                Update your {tabs.find(t => t.id === activeTab)?.label.toLowerCase()} details here.
                            </p>
                        </div>
                        {activeTab === "personal" && (
                            <button className="text-sm text-blue-600 font-medium hover:underline">
                                View Public Profile
                            </button>
                        )}
                    </div>

                    {successMsg && (
                        <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center gap-2">
                            <CheckCircle size={18} />
                            {successMsg}
                        </div>
                    )}

                    {errorMsg && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2">
                            <AlertCircle size={18} />
                            {errorMsg}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        {activeTab === "personal" && (
                            <div className="space-y-6">
                                {/* Photo */}
                                <div className="flex items-center gap-6 pb-6 border-b border-gray-100">
                                    <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 text-2xl font-bold overflow-hidden">
                                        {/* Placeholder for image */}
                                        {formData.firstName[0]}{formData.lastName[0]}
                                    </div>
                                    <div>
                                        <button type="button" className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 shadow-sm transition-colors">
                                            Change Photo
                                        </button>
                                        <button type="button" className="ml-3 text-sm text-red-600 hover:text-red-700 font-medium">
                                            Remove
                                        </button>
                                        <p className="text-xs text-gray-500 mt-2">JPG, GIF or PNG. Max size of 800K</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                                        <input 
                                            type="text" 
                                            name="firstName"
                                            value={formData.firstName}
                                            onChange={handleChange}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                                        <input 
                                            type="text" 
                                            name="lastName"
                                            value={formData.lastName}
                                            onChange={handleChange}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                                        <input 
                                            type="email" 
                                            name="email"
                                            value={formData.email}
                                            disabled
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                                        <input 
                                            type="tel" 
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                                    <textarea 
                                        name="bio"
                                        value={formData.bio}
                                        onChange={handleChange}
                                        rows={4}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                        placeholder="Tell us a little about yourself..."
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Brief description for your profile card.</p>
                                </div>
                            </div>
                        )}

                        {activeTab === "password" && (
                            <div className="space-y-6 max-w-lg">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                                    <input 
                                        type="password" 
                                        name="newPassword"
                                        value={formData.newPassword}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                                    <input 
                                        type="password" 
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                    />
                                </div>
                                
                                <div className="bg-blue-50 p-4 rounded-lg text-sm text-blue-700 flex items-start gap-3">
                                    <Shield className="shrink-0 mt-0.5" size={18} />
                                    <div>
                                        <p className="font-semibold mb-1">Secure your account</p>
                                        <p className="opacity-90">Two-factor authentication adds an extra layer of security to your account. To log in, you&apos;ll need to provide a 4 digit code.</p>
                                        <button type="button" className="text-blue-800 font-bold mt-2 hover:underline">Enable 2FA</button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === "notifications" && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                                    <div>
                                        <h3 className="font-medium text-gray-900">Email Notifications</h3>
                                        <p className="text-sm text-gray-500">Receive updates about job applications via email.</p>
                                    </div>
                                    <button 
                                        type="button"
                                        onClick={() => handleToggle("email")}
                                        className={`w-12 h-6 rounded-full transition-colors relative ${formData.notifications.email ? "bg-blue-600" : "bg-gray-200"}`}
                                    >
                                        <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${formData.notifications.email ? "left-7" : "left-1"}`} />
                                    </button>
                                </div>

                                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                                    <div>
                                        <h3 className="font-medium text-gray-900">SMS Notifications</h3>
                                        <p className="text-sm text-gray-500">Receive urgent alerts like interview schedules via SMS.</p>
                                    </div>
                                    <button 
                                        type="button"
                                        onClick={() => handleToggle("sms")}
                                        className={`w-12 h-6 rounded-full transition-colors relative ${formData.notifications.sms ? "bg-blue-600" : "bg-gray-200"}`}
                                    >
                                        <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${formData.notifications.sms ? "left-7" : "left-1"}`} />
                                    </button>
                                </div>

                                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                                    <div>
                                        <h3 className="font-medium text-gray-900">Browser Push Notifications</h3>
                                        <p className="text-sm text-gray-500">Receive real-time updates while using the app.</p>
                                    </div>
                                    <button 
                                        type="button"
                                        onClick={() => handleToggle("browser")}
                                        className={`w-12 h-6 rounded-full transition-colors relative ${formData.notifications.browser ? "bg-blue-600" : "bg-gray-200"}`}
                                    >
                                        <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${formData.notifications.browser ? "left-7" : "left-1"}`} />
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="mt-8 pt-6 border-t border-gray-100 flex justify-end">
                            <button 
                                type="submit"
                                disabled={loading}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 shadow-sm disabled:opacity-50 transition-all"
                            >
                                {loading ? <Loader2 className="animate-spin w-5 h-5" /> : <Save size={18} />}
                                Save Changes
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
      </div>
    </StudentLayout>
  );
}
