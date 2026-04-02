import { Request, Response } from "express";
import fs from "fs";
import path from "path";
import Application from "../models/Application";
import Job from "../models/Job";
import Interview from "../models/Interview";
import StudentAcademic from "../models/StudentAcademic";
import User from "../models/User";
import Notification from "../models/Notification";
import StudentDocument from "../models/StudentDocument";

type AuthRequest = Request & {
  userId?: string;
  file?: Express.Multer.File;
};

const createEmptyAcademicProfile = async (userId: string) => {
  const user = await User.findById(userId).select("cgpa");
  return StudentAcademic.create({
    studentId: userId,
    cgpa: Number.parseFloat(String(user?.cgpa || "0")) || 0,
    facultyAdvisor: {
      name: "Not Assigned",
      email: "",
      role: "",
      officeHours: "",
    },
    courses: [],
    certifications: [],
    internships: [],
    projects: [],
  });
};

const getOrCreateAcademicProfile = async (userId: string) => {
  let academic = await StudentAcademic.findOne({ studentId: userId });
  if (!academic) {
    academic = await createEmptyAcademicProfile(userId);
  }
  return academic;
};

const formatBytes = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
};

const resolveUploadPath = (url: string) => {
  const relativePath = url.replace(/^\/+/, "");
  if (relativePath.startsWith("uploads/")) {
    return path.resolve(process.cwd(), relativePath);
  }
  return path.resolve(process.cwd(), "uploads", relativePath);
};

const serializeDocument = (document: any) => ({
  ...document.toObject(),
  downloadUrl: `/api/student/documents/${document._id}/download`,
});
// Get Student Dashboard Stats & Overview Data
export const getDashboardData = async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).userId;

    // 1. Get Application Stats
    const applications = await Application.find({ studentId: userId });
    const totalApplied = applications.length;
    const inReview = applications.filter(app => app.status === "Under Review" || app.status === "Applied").length;
    const interviews = applications.filter(app => app.status === "Interview Scheduled").length;
    const offers = applications.filter(app => app.status === "Offer Received").length;

    // 2. Get Upcoming Interviews
    // Fetch from dedicated Interview model
    const upcomingInterviews = await Interview.find({ 
      studentId: userId, 
      status: "Scheduled",
      scheduledAt: { $gte: new Date() }
    })
    .sort({ scheduledAt: 1 })
    .limit(3);

    // 3. Get Active Applications (Recent ones)
    const activeApplications = await Application.find({ 
      studentId: userId,
      status: { $in: ["Applied", "Under Review", "Interview Scheduled"] }
    })
    .sort({ updatedAt: -1 })
    .limit(5)
    .populate({
      path: "jobId",
      select: "title location companyId",
      populate: {
        path: "companyId",
        select: "name",
      },
    });

    // 4. Get Notices (Real data from Notifications)
    const notifications = await Notification.find({ userId: userId, read: false })
      .sort({ createdAt: -1 })
      .limit(5);

    const notices = notifications.map(n => ({
      id: (n._id as any).toString(),
      title: n.title,
      date: n.createdAt.toLocaleDateString(), // simplified date
      type: n.type === "drive_posted" ? "urgent" : "info"
    }));

    res.json({
      stats: { totalApplied, inReview, interviews, offers },
      upcomingInterviews,
      activeApplications: activeApplications.map((application: any) => ({
        ...application.toObject(),
        jobId: application.jobId
          ? {
              ...application.jobId.toObject(),
              companyName: application.jobId.companyId?.name || "Company",
            }
          : null,
      })),
      notices
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching dashboard data", error });
  }
};

// Get Academic Profile
export const getAcademicProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).userId;
    const academic = await getOrCreateAcademicProfile(String(userId));

    res.json(academic);
  } catch (error) {
    res.status(500).json({ message: "Error fetching academic profile", error });
  }
};

// Apply for a Job
export const applyForJob = async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).userId;
    const { jobId } = req.body;

    const existing = await Application.findOne({ studentId: userId, jobId });
    if (existing) {
      return res.status(400).json({ message: "Already applied to this job" });
    }

    // Check Eligibility
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    const studentAcademic = await getOrCreateAcademicProfile(String(userId));

    if (job.criteria) {
       if (job.criteria.minCgpa && studentAcademic.cgpa < job.criteria.minCgpa) {
          return res.status(400).json({ message: `Not eligible. Required CGPA: ${job.criteria.minCgpa}, Your CGPA: ${studentAcademic.cgpa}` });
       }
       
       if (job.criteria.branches && job.criteria.branches.length > 0) {
          const user = await User.findById(userId);
          if (!user?.branch || !job.criteria.branches.includes(user.branch)) {
             return res.status(400).json({ 
                 message: `Not eligible. Allowed branches: ${job.criteria.branches.join(", ")}. Your branch: ${user?.branch || "N/A"}` 
             });
          }
       }
    }

    const application = await Application.create({
      studentId: userId,
      jobId,
      status: "Applied",
      timeline: [{ status: "Applied", date: new Date(), note: "Application submitted" }]
    });

    res.status(201).json(application);
  } catch (error) {
    res.status(500).json({ message: "Error applying for job", error });
  }
};

// Get Applications
export const getApplications = async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).userId;
    const applications = await Application.find({ studentId: userId })
      .populate({
        path: "jobId",
        populate: {
          path: "companyId",
          select: "name",
        },
      })
      .sort({ updatedAt: -1 });
    res.json(
      applications.map((application: any) => ({
        ...application.toObject(),
        jobId: application.jobId
          ? {
              ...application.jobId.toObject(),
              companyName: application.jobId.companyId?.name || "Company",
            }
          : null,
      }))
    );
  } catch (error) {
    res.status(500).json({ message: "Error fetching applications", error });
  }
};

// Get Interviews
export const getInterviews = async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).userId;
    const interviews = await Interview.find({ studentId: userId }).sort({ scheduledAt: 1 });
    res.json(interviews);
  } catch (error) {
    res.status(500).json({ message: "Error fetching interviews", error });
  }
};

// Update Academic Profile (Portfolio)
export const updateAcademicProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).userId;
    const { internships, certifications, projects } = req.body;

    // VALIDATION
    if (internships && !Array.isArray(internships)) {
        return res.status(400).json({ message: "Internships must be an array" });
    }
    if (certifications && !Array.isArray(certifications)) {
        return res.status(400).json({ message: "Certifications must be an array" });
    }
    if (projects && !Array.isArray(projects)) {
        return res.status(400).json({ message: "Projects must be an array" });
    }

    // Validate Projects Structure
    if (projects) {
        for (const p of projects) {
            if (!p.title || !p.description) {
                return res.status(400).json({ message: "Project title and description are required" });
            }
        }
    }

    const academic = await getOrCreateAcademicProfile(String(userId));

    if (internships) academic.internships = internships;
    if (certifications) academic.certifications = certifications;
    if (projects) academic.projects = projects;

    await academic.save();
    res.json(academic);
  } catch (error) {
    res.status(500).json({ message: "Error updating academic profile", error });
  }
};

// --- Documents ---

export const getDocuments = async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).userId;
    const documents = await StudentDocument.find({ studentId: userId }).sort({ createdAt: -1 });
    res.json(documents.map(serializeDocument));
  } catch (error) {
    res.status(500).json({ message: "Error fetching documents", error });
  }
};

export const uploadDocument = async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.userId;
    const file = authReq.file;
    const { title, type } = req.body;

    if (!file) {
      res.status(400).json({ message: "A file is required." });
      return;
    }
    if (!title || !type) {
      res.status(400).json({ message: "Document title and type are required." });
      return;
    }

    const newDoc = await StudentDocument.create({
      studentId: userId,
      title,
      type,
      url: `student-documents/${file.filename}`,
      fileName: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: formatBytes(file.size),
      status: "Pending"
    });

    res.status(201).json(serializeDocument(newDoc));
  } catch (error) {
    res.status(500).json({ message: "Error uploading document", error });
  }
};

export const downloadDocument = async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).userId;
    const { id } = req.params;

    const doc = await StudentDocument.findOne({ _id: id, studentId: userId });
    if (!doc) {
      res.status(404).json({ message: "Document not found" });
      return;
    }

    const absolutePath = resolveUploadPath(doc.url);
    if (!fs.existsSync(absolutePath)) {
      res.status(404).json({ message: "Document file is missing" });
      return;
    }

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.type(doc.mimeType || "application/octet-stream");
    res.download(absolutePath, doc.originalName);
  } catch (error) {
    res.status(500).json({ message: "Error downloading document", error });
  }
};

export const deleteDocument = async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).userId;
    const { id } = req.params;

    const doc = await StudentDocument.findOneAndDelete({ _id: id, studentId: userId });

    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    try {
      fs.unlinkSync(resolveUploadPath(doc.url));
    } catch {
      // Ignore missing files so metadata cleanup still succeeds.
    }

    res.json({ message: "Document deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting document", error });
  }
};

// --- Settings ---

export const updateSettings = async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).userId;
    const {
      name,
      phone,
      bio,
      currentPassword,
      newPassword,
      password,
      notificationPreferences,
    } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (bio) user.bio = bio;
    
    const nextPassword = String(newPassword || password || "").trim();
    if (nextPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password is required." });
      }

      const passwordMatches = await user.matchPassword(String(currentPassword));
      if (!passwordMatches) {
        return res.status(400).json({ message: "Current password is incorrect." });
      }

      if (nextPassword.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters." });
      }

      user.password = nextPassword; // Hashed by pre-save hook
    }

    if (notificationPreferences) {
      user.notificationPreferences = {
        ...user.notificationPreferences,
        ...notificationPreferences
      };
    }

    await user.save();

    res.json({ 
      message: "Settings updated successfully", 
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        bio: user.bio,
        notificationPreferences: user.notificationPreferences
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Error updating settings", error });
  }
};
