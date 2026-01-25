import { Request, Response } from "express";
import Application from "../models/Application";
import Job from "../models/Job";
import Interview from "../models/Interview";
import StudentAcademic from "../models/StudentAcademic";
import User from "../models/User";
import Notification from "../models/Notification";
import StudentDocument from "../models/StudentDocument";
// Get Student Dashboard Stats & Overview Data
export const getDashboardData = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;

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
    .populate("jobId", "title companyName location");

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

    // Fallback if no notifications (for demo feel)
    if (notices.length === 0) {
        notices.push(
            { id: "1", title: "Welcome to your dashboard!", date: "Today", type: "info" }
        );
    }

    res.json({
      stats: { totalApplied, inReview, interviews, offers },
      upcomingInterviews,
      activeApplications,
      notices
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching dashboard data", error });
  }
};

// Get Academic Profile (Auto-create if missing for demo)
export const getAcademicProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    let academic = await StudentAcademic.findOne({ studentId: userId });

    if (!academic) {
      // Seed default data for the demo
      academic = await StudentAcademic.create({
        studentId: userId,
        cgpa: 8.90,
        creditsEarned: 142,
        totalCredits: 160,
        attendance: 92,
        activeBacklogs: 0,
        currentSemester: 6,
        courses: [
          { code: "CS501", title: "Operating Systems", credits: 4, grade: "A", status: "Pass", semester: 5 },
          { code: "CS502", title: "DBMS", credits: 4, grade: "A-", status: "Pass", semester: 5 },
          { code: "CS503", title: "Computer Networks", credits: 3, grade: "B+", status: "Pass", semester: 5 },
          { code: "MA501", title: "Advanced Statistics", credits: 3, grade: "A", status: "Pass", semester: 5 },
          { code: "HU501", title: "Technical Writing", credits: 2, grade: "O", status: "Pass", semester: 5 },
          { code: "CS601", title: "Machine Learning", credits: 4, status: "In Progress", semester: 6 },
          { code: "CS602", title: "Compiler Design", credits: 4, status: "In Progress", semester: 6 },
          { code: "CS603", title: "Cloud Computing", credits: 3, status: "In Progress", semester: 6 }
        ],
        facultyAdvisor: {
          name: "Dr. Sarah Jenkins",
          email: "s.jenkins@university.edu",
          role: "Assoc. Professor, CS",
          officeHours: "Tue/Thu 2-4 PM"
        },
        certifications: [
          { name: "AWS Certified Cloud Practitioner", issuer: "AWS", date: "Aug 2023", validUntil: "2026" },
          { name: "Google Data Analytics Pro", issuer: "Google", date: "May 2023" }
        ],
        internships: [
          { role: "Frontend Developer Intern", company: "TechCorp Inc.", duration: "May 2023 - July 2023", description: "Built responsive UI components using React." },
          { role: "Data Science Intern", company: "DataViz LLC", duration: "Jan 2023 - Mar 2023", description: "Analyzed customer trends using Python." }
        ],
        projects: [
          { 
            title: "E-commerce Microservices", 
            description: "Scalable backend using Spring Boot and Docker", 
            technologies: ["Java", "Spring Boot", "Docker"] 
          },
          { 
            title: "Sentiment Analysis Dashboard", 
            description: "Real-time Twitter sentiment analysis tool", 
            technologies: ["Python", "React", "NLP"] 
          }
        ]
      });
    }

    res.json(academic);
  } catch (error) {
    res.status(500).json({ message: "Error fetching academic profile", error });
  }
};

// Apply for a Job
export const applyForJob = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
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

    const studentAcademic = await StudentAcademic.findOne({ studentId: userId });
    // Allow application if profile missing? Maybe not.
    if (!studentAcademic) {
       return res.status(400).json({ message: "Academic profile missing. Please contact admin." });
    }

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
    const userId = (req as any).userId;
    const applications = await Application.find({ studentId: userId })
      .populate("jobId")
      .sort({ updatedAt: -1 });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: "Error fetching applications", error });
  }
};

// Get Interviews
export const getInterviews = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    let interviews = await Interview.find({ studentId: userId }).sort({ scheduledAt: 1 });

    // Seed data if empty (for demo purposes)
    if (interviews.length === 0) {
      // Find an application to attach interview to
      const application = await Application.findOne({ studentId: userId }).populate("jobId");
      
      if (application) {
        const job = application.jobId as any;
        const newInterview = await Interview.create({
          studentId: userId,
          jobId: application.jobId,
          applicationId: application._id,
          companyName: job.companyName || "Tech Corp", // Fallback if job doesn't have companyName populated/typed
          jobTitle: job.title,
          type: "Technical",
          roundNumber: 1,
          scheduledAt: new Date(Date.now() + 86400000 * 2), // 2 days from now
          durationMinutes: 60,
          mode: "Online",
          location: "https://meet.google.com/abc-defg-hij",
          status: "Scheduled",
          notes: "Please prepare for system design questions."
        });
        
        // Update application status
        application.status = "Interview Scheduled";
        await application.save();
        
        interviews = [newInterview];
      }
    }

    res.json(interviews);
  } catch (error) {
    res.status(500).json({ message: "Error fetching interviews", error });
  }
};

// Update Academic Profile (Portfolio)
export const updateAcademicProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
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

    let academic = await StudentAcademic.findOne({ studentId: userId });

    if (!academic) {
      academic = new StudentAcademic({ studentId: userId });
    }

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
    const userId = (req as any).userId;
    const documents = await StudentDocument.find({ studentId: userId }).sort({ createdAt: -1 });
    res.json(documents);
  } catch (error) {
    res.status(500).json({ message: "Error fetching documents", error });
  }
};

export const uploadDocument = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { title, type, size } = req.body;

    // In a real app, we would handle file upload here (e.g., to S3 or disk)
    // For now, we simulate it by creating a record with a fake URL
    const newDoc = await StudentDocument.create({
      studentId: userId,
      title,
      type,
      url: `https://fake-storage.com/${userId}/${Date.now()}.pdf`,
      size: size || "1.2 MB",
      status: "Pending"
    });

    res.status(201).json(newDoc);
  } catch (error) {
    res.status(500).json({ message: "Error uploading document", error });
  }
};

export const deleteDocument = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;

    const doc = await StudentDocument.findOneAndDelete({ _id: id, studentId: userId });

    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    res.json({ message: "Document deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting document", error });
  }
};

// --- Settings ---

export const updateSettings = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const { name, phone, bio, password, notificationPreferences } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (bio) user.bio = bio;
    
    if (password) {
      user.password = password; // Will be hashed by pre-save hook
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
