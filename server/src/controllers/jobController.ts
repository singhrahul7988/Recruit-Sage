import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Job from '../models/Job';
import Partnership from '../models/Partnership';
import User from '../models/User';
import Application from '../models/Application';
import Interview from '../models/Interview';
import { createNotificationsForUsers, getCollegeTeamUserIds } from '../utils/notificationUtils';

type AuthRequest = Request & { userId?: string };

const COMPANY_APPLICATION_STATUSES = [
  "Applied",
  "Under Review",
  "Interview Scheduled",
  "Offer Received",
  "Rejected",
] as const;

const getCompanyJobs = async (companyId: string) => {
  const companyObjectId = new mongoose.Types.ObjectId(companyId);
  return Job.find({ companyId: companyObjectId }).lean();
};

const buildApplicantCountMap = async (jobIds: mongoose.Types.ObjectId[]) => {
  if (!jobIds.length) {
    return new Map<string, number>();
  }

  const counts = await Application.aggregate([
    {
      $match: {
        jobId: { $in: jobIds },
      },
    },
    {
      $group: {
        _id: "$jobId",
        count: { $sum: 1 },
      },
    },
  ]);

  return new Map<string, number>(
    counts.map((item) => [String(item._id), Number(item.count || 0)])
  );
};

// @desc    Create a new Job Drive
// @route   POST /api/jobs/create
export const createJob = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const {
      companyId: bodyCompanyId,
      collegeId,
      title,
      ctc,
      deadline,
      minCgpa,
      branches,
      rounds,
      description,
      location
    } = req.body;

    if (!title || !ctc || !deadline || !collegeId) {
      res.status(400).json({ message: "Missing required fields." });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(collegeId)) {
      res.status(400).json({ message: "Invalid college ID." });
      return;
    }

    if (bodyCompanyId && String(bodyCompanyId) !== String(req.userId)) {
      res.status(403).json({ message: "Requester mismatch." });
      return;
    }

    const requester = await User.findById(req.userId).select('role name');
    if (!requester || requester.role !== 'company') {
      res.status(403).json({ message: "Only companies can create drives." });
      return;
    }

    const targetCollege = await User.findById(collegeId).select('role');
    if (!targetCollege || targetCollege.role !== 'college') {
      res.status(400).json({ message: "Target college not found." });
      return;
    }

    const parsedMinCgpa = Number(minCgpa ?? 0);
    if (Number.isNaN(parsedMinCgpa) || parsedMinCgpa < 0 || parsedMinCgpa > 10) {
      res.status(400).json({ message: "Invalid minimum CGPA." });
      return;
    }

    const parsedDeadline = new Date(deadline);
    if (Number.isNaN(parsedDeadline.getTime())) {
      res.status(400).json({ message: "Invalid deadline." });
      return;
    }

    const parsedRounds = Array.isArray(rounds)
      ? rounds.filter((round: any) => String(round).trim().length > 0)
      : typeof rounds === "string"
      ? rounds.split(",").map((round) => round.trim()).filter(Boolean)
      : [];

    if (parsedRounds.length === 0) {
      res.status(400).json({ message: "Rounds are required." });
      return;
    }

    const parsedBranches = Array.isArray(branches)
      ? branches.map((branch: any) => String(branch).trim()).filter(Boolean)
      : [];

    console.log(`[Job] Creating job for College ID: ${collegeId}`);

    // 1. Convert to ObjectId to ensure database matching
    const companyObjectId = new mongoose.Types.ObjectId(req.userId);
    const collegeObjectId = new mongoose.Types.ObjectId(collegeId);

    // 2. Security Check: Are they connected?
    const isPartner = await Partnership.findOne({
      requesterId: { $in: [companyObjectId, collegeObjectId] },
      recipientId: { $in: [companyObjectId, collegeObjectId] },
      status: 'Active'
    });

    if (!isPartner) {
      const companyIdLog = String(req.userId);
      console.log(`[Job] Failed: No active partnership between ${companyIdLog} and ${collegeId}`);
      res.status(403).json({ message: "You must be connected with this college to post jobs." });
      return;
    }

    // 3. Create Job
    const job = new Job({
      companyId: companyObjectId,
      collegeId: collegeObjectId,
      title,
      description,
      location,
      ctc,
      deadline: parsedDeadline,
      criteria: {
        minCgpa: parsedMinCgpa,
        branches: parsedBranches
      },
      rounds: parsedRounds
    });

    await job.save();
    console.log(`[Job] Job created successfully: ${job._id}`);

    const collegeTeam = await getCollegeTeamUserIds(String(collegeObjectId));
    await createNotificationsForUsers(collegeTeam, {
      type: "drive_posted",
      title: "New drive posted",
      detail: `${requester.name || "A company"} posted ${title}.`,
    });

    res.status(201).json(job);
  } catch (error: any) {
    console.error("[Job] Creation Error:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Jobs posted by a specific Company
// @route   GET /api/jobs/company/:companyId
export const getJobsByCompany = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }
    if (String(authReq.userId) !== String(req.params.companyId)) {
      res.status(403).json({ message: "Not authorized to view this company's jobs." });
      return;
    }

    const requester = await User.findById(authReq.userId).select('role');
    if (!requester || requester.role !== 'company') {
      res.status(403).json({ message: "Only companies can view this job list." });
      return;
    }

    // Convert to ObjectId
    const companyObjectId = new mongoose.Types.ObjectId(req.params.companyId);
    
    const jobs = await Job.find({ companyId: companyObjectId })
      .populate('collegeId', 'name') 
      .sort({ createdAt: -1 });

    const applicantCountMap = await buildApplicantCountMap(
      jobs.map((job: any) => new mongoose.Types.ObjectId(String(job._id)))
    );

    const mappedJobs = jobs.map((job: any) => ({
      ...job.toObject(),
      applicantCount: applicantCountMap.get(String(job._id)) || 0,
    }));
    
    res.json(mappedJobs);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get a Job by ID
// @route   GET /api/jobs/:id
export const getJobById = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid job ID format' });
      return;
    }

    const job = await Job.findById(id)
      .populate('companyId', 'name email')
      .populate('collegeId', 'name email');

    if (!job) {
      res.status(404).json({ message: 'Job not found' });
      return;
    }

    const requester = await User.findById(authReq.userId).select('role collegeId');
    if (!requester) {
      res.status(404).json({ message: "User not found." });
      return;
    }

    const jobCompanyId = String((job.companyId as any)?._id ?? job.companyId);
    const jobCollegeId = String((job.collegeId as any)?._id ?? job.collegeId);
    const requesterCollegeId = requester.collegeId ? String(requester.collegeId) : "";

    const isCompanyOwner = requester.role === "company" && String(requester._id) === jobCompanyId;
    const isCollegeOwner = requester.role === "college" && String(requester._id) === jobCollegeId;
    const isCollegeMember = requester.role === "college_member" && requesterCollegeId === jobCollegeId;
    const isStudent = requester.role === "student" && requesterCollegeId === jobCollegeId;

    if (!isCompanyOwner && !isCollegeOwner && !isCollegeMember && !isStudent) {
      res.status(403).json({ message: "Not authorized to view this job." });
      return;
    }

    res.json(job);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Jobs for a Student/College
// @route   GET /api/jobs/feed/:collegeId
export const getJobsForCollege = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const { collegeId } = req.params;
    
    // 1. Validate ID Format
    if (!mongoose.Types.ObjectId.isValid(collegeId)) {
        console.log(`[Job Feed] Invalid College ID format: ${collegeId}`);
        res.status(400).json({ message: "Invalid College ID format" });
        return;
    }

    const requester = await User.findById(authReq.userId).select('role collegeId');
    if (!requester) {
      res.status(404).json({ message: "User not found." });
      return;
    }

    const isCollegeOwner = requester.role === "college" && String(requester._id) === String(collegeId);
    const isCollegeMember = requester.role === "college_member" && String(requester.collegeId || "") === String(collegeId);
    const isStudent = requester.role === "student" && String(requester.collegeId || "") === String(collegeId);

    if (!isCollegeOwner && !isCollegeMember && !isStudent) {
      res.status(403).json({ message: "Not authorized to view this job feed." });
      return;
    }

    // 2. Convert to ObjectId
    const collegeObjectId = new mongoose.Types.ObjectId(collegeId);
    
    console.log(`[Job Feed] Searching for jobs with College ID: ${collegeObjectId}`);

    // 3. Find Open jobs
    const jobs = await Job.find({ 
        collegeId: collegeObjectId, 
        status: 'Open' 
    })
    .populate('companyId', 'name email')
    .sort({ createdAt: -1 });
    
    console.log(`[Job Feed] Found ${jobs.length} jobs.`);

    res.json(jobs);
  } catch (error: any) {
    console.error("[Job Feed] Error:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update Job Status
// @route   PUT /api/jobs/:id/status
export const updateJobStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const { id } = req.params;
    const { status } = req.body;

    if (!["Open", "Closed", "Interviewing"].includes(status)) {
      res.status(400).json({ message: "Invalid status value." });
      return;
    }

    const job = await Job.findById(id).populate("companyId", "name");
    if (!job) {
      res.status(404).json({ message: "Job not found." });
      return;
    }

    const requester = await User.findById(authReq.userId).select("role collegeId");
    if (!requester) {
      res.status(404).json({ message: "User not found." });
      return;
    }

    const jobCompanyId = String((job.companyId as any)?._id ?? job.companyId);
    const jobCollegeId = String(job.collegeId);
    const requesterCollegeId = requester.collegeId ? String(requester.collegeId) : "";

    const isCompanyOwner = requester.role === "company" && String(requester._id) === jobCompanyId;
    const isCollegeOwner = requester.role === "college" && String(requester._id) === jobCollegeId;
    const isCollegeMember = requester.role === "college_member" && requesterCollegeId === jobCollegeId;

    if (!isCompanyOwner && !isCollegeOwner && !isCollegeMember) {
      res.status(403).json({ message: "Not authorized to update this job." });
      return;
    }

    job.status = status;
    await job.save();

    const companyId = jobCompanyId ? [jobCompanyId] : [];
    await createNotificationsForUsers(companyId, {
      type: "drive_status",
      title: "Drive status updated",
      detail: `${job.title} is now marked ${status}.`,
    });

    res.json(job);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Company dashboard summary
// @route   GET /api/jobs/company/:companyId/dashboard
export const getCompanyDashboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const { companyId } = req.params;
    if (String(authReq.userId) !== String(companyId)) {
      res.status(403).json({ message: "Not authorized to view this dashboard." });
      return;
    }

    const requester = await User.findById(authReq.userId).select("role name");
    if (!requester || requester.role !== "company") {
      res.status(403).json({ message: "Only companies can view this dashboard." });
      return;
    }

    const jobs = await Job.find({ companyId: new mongoose.Types.ObjectId(companyId) })
      .select("_id title status deadline createdAt")
      .lean();
    const jobIds = jobs.map((job) => new mongoose.Types.ObjectId(String(job._id)));

    const applications = jobIds.length
      ? await Application.find({ jobId: { $in: jobIds } })
          .populate("studentId", "name branch cgpa email")
          .populate("jobId", "title")
          .sort({ updatedAt: -1 })
          .lean()
      : [];

    const interviews = jobIds.length
      ? await Interview.find({ jobId: { $in: jobIds } })
          .sort({ scheduledAt: 1 })
          .limit(5)
          .lean()
      : [];

    const totalCandidates = applications.length;
    const offers = applications.filter((app: any) => app.status === "Offer Received").length;
    const accepted = offers;
    const offerAcceptance = totalCandidates > 0 ? Math.round((accepted / totalCandidates) * 100) : 0;
    const closedOffers = applications.filter((app: any) => app.status === "Offer Received" && app.appliedAt && app.updatedAt);
    const avgTimeToHireDays =
      closedOffers.length > 0
        ? Math.max(
            1,
            Math.round(
              closedOffers.reduce((sum: number, app: any) => {
                const appliedAt = new Date(app.appliedAt).getTime();
                const updatedAt = new Date(app.updatedAt).getTime();
                return sum + Math.max(updatedAt - appliedAt, 0);
              }, 0) /
                closedOffers.length /
                (1000 * 60 * 60 * 24)
            )
          )
        : 0;

    const pipeline = [
      { title: "Applied", statuses: ["Applied"] },
      { title: "Screening", statuses: ["Under Review"] },
      { title: "Interview", statuses: ["Interview Scheduled"] },
      { title: "Offers", statuses: ["Offer Received"] },
    ].map((stage) => {
      const cards = applications
        .filter((application: any) => stage.statuses.includes(application.status))
        .slice(0, 6)
        .map((application: any) => ({
          id: String(application._id),
          name: application.studentId?.name || "Student",
          meta: `${application.studentId?.branch || "Branch N/A"}${application.studentId?.cgpa ? ` • CGPA ${application.studentId.cgpa}` : ""}`,
          role: application.jobId?.title || "Role",
          status: application.status,
          appliedAt: application.appliedAt,
          email: application.studentId?.email || "",
        }));

      return {
        title: stage.title,
        count: cards.length,
        cards,
      };
    });

    const nextInterview = interviews.find((item: any) => new Date(item.scheduledAt).getTime() >= Date.now());

    res.json({
      stats: {
        totalCandidates,
        offerAcceptance,
        avgTimeToHireDays,
        activeJobs: jobs.filter((job) => job.status === "Open").length,
      },
      pipeline,
      nextInterview,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || "Failed to load company dashboard." });
  }
};

// @desc    Get company applications across all jobs
// @route   GET /api/jobs/company/:companyId/applications
export const getCompanyApplications = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const { companyId } = req.params;
    if (String(authReq.userId) !== String(companyId)) {
      res.status(403).json({ message: "Not authorized to view these applications." });
      return;
    }

    const requester = await User.findById(authReq.userId).select("role");
    if (!requester || requester.role !== "company") {
      res.status(403).json({ message: "Only companies can view applications." });
      return;
    }

    const jobs = await getCompanyJobs(companyId);
    const jobIds = jobs.map((job) => new mongoose.Types.ObjectId(String(job._id)));

    if (!jobIds.length) {
      res.json([]);
      return;
    }

    const applications = await Application.find({ jobId: { $in: jobIds } })
      .populate("studentId", "name email branch cgpa phone")
      .populate({
        path: "jobId",
        select: "title collegeId createdAt",
        populate: {
          path: "collegeId",
          select: "name",
        },
      })
      .sort({ updatedAt: -1 })
      .lean();

    res.json(applications);
  } catch (error: any) {
    res.status(500).json({ message: error.message || "Failed to load applications." });
  }
};

// @desc    Update company application status
// @route   PUT /api/jobs/applications/:id/status
export const updateApplicationStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const { id } = req.params;
    const { status, note } = req.body as { status?: string; note?: string };

    if (!status || !COMPANY_APPLICATION_STATUSES.includes(status as (typeof COMPANY_APPLICATION_STATUSES)[number])) {
      res.status(400).json({ message: "Invalid application status." });
      return;
    }

    const requester = await User.findById(authReq.userId).select("role");
    if (!requester || requester.role !== "company") {
      res.status(403).json({ message: "Only companies can update applications." });
      return;
    }

    const application = await Application.findById(id).populate("jobId", "companyId title");
    if (!application) {
      res.status(404).json({ message: "Application not found." });
      return;
    }

    const jobCompanyId = String((application.jobId as any)?.companyId || "");
    if (jobCompanyId !== String(authReq.userId)) {
      res.status(403).json({ message: "Not authorized to update this application." });
      return;
    }

    application.status = status as any;
    application.timeline.push({
      status,
      date: new Date(),
      note: note?.trim() || undefined,
    });
    await application.save();

    res.json(application);
  } catch (error: any) {
    res.status(500).json({ message: error.message || "Failed to update application." });
  }
};

// @desc    Get interviews for a company
// @route   GET /api/jobs/company/:companyId/interviews
export const getCompanyInterviews = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const { companyId } = req.params;
    if (String(authReq.userId) !== String(companyId)) {
      res.status(403).json({ message: "Not authorized to view these interviews." });
      return;
    }

    const requester = await User.findById(authReq.userId).select("role");
    if (!requester || requester.role !== "company") {
      res.status(403).json({ message: "Only companies can view interviews." });
      return;
    }

    const jobs = await getCompanyJobs(companyId);
    const jobIds = jobs.map((job) => new mongoose.Types.ObjectId(String(job._id)));

    if (!jobIds.length) {
      res.json([]);
      return;
    }

    const interviews = await Interview.find({ jobId: { $in: jobIds } })
      .populate("studentId", "name email branch")
      .populate("jobId", "title")
      .sort({ scheduledAt: 1 })
      .lean();

    res.json(interviews);
  } catch (error: any) {
    res.status(500).json({ message: error.message || "Failed to load interviews." });
  }
};

// @desc    Schedule interview for an application
// @route   POST /api/jobs/company/:companyId/interviews
export const scheduleInterview = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const { companyId } = req.params;
    const {
      applicationId,
      scheduledAt,
      durationMinutes,
      mode,
      location,
      type,
      roundNumber,
      notes,
    } = req.body;

    if (String(authReq.userId) !== String(companyId)) {
      res.status(403).json({ message: "Not authorized to schedule interviews." });
      return;
    }

    const requester = await User.findById(authReq.userId).select("role name");
    if (!requester || requester.role !== "company") {
      res.status(403).json({ message: "Only companies can schedule interviews." });
      return;
    }

    if (!applicationId || !scheduledAt) {
      res.status(400).json({ message: "Application and schedule time are required." });
      return;
    }

    const application = await Application.findById(applicationId)
      .populate("jobId", "companyId title")
      .populate("studentId", "name");
    if (!application) {
      res.status(404).json({ message: "Application not found." });
      return;
    }

    if (String((application.jobId as any)?.companyId || "") !== String(authReq.userId)) {
      res.status(403).json({ message: "Not authorized to schedule this interview." });
      return;
    }

    const parsedSchedule = new Date(scheduledAt);
    if (Number.isNaN(parsedSchedule.getTime())) {
      res.status(400).json({ message: "Invalid interview time." });
      return;
    }

    const interview = await Interview.create({
      studentId: application.studentId,
      jobId: application.jobId,
      applicationId: application._id,
      companyName: requester.name || "Company",
      jobTitle: (application.jobId as any)?.title || "Role",
      type: type || "Technical",
      roundNumber: Number(roundNumber || 1),
      scheduledAt: parsedSchedule,
      durationMinutes: Number(durationMinutes || 30),
      mode: mode === "Offline" ? "Offline" : "Online",
      location: location || "",
      status: "Scheduled",
      notes: notes?.trim() || undefined,
    });

    application.status = "Interview Scheduled";
    application.timeline.push({
      status: "Interview Scheduled",
      date: new Date(),
      note: notes?.trim() || "Interview scheduled by recruiter.",
    });
    await application.save();

    res.status(201).json(interview);
  } catch (error: any) {
    res.status(500).json({ message: error.message || "Failed to schedule interview." });
  }
};

// @desc    Update interview status
// @route   PUT /api/jobs/interviews/:id/status
export const updateInterviewStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as AuthRequest;
    if (!authReq.userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const { id } = req.params;
    const { status, notes } = req.body as { status?: string; notes?: string };

    if (!["Scheduled", "Completed", "Cancelled", "Rescheduled"].includes(String(status))) {
      res.status(400).json({ message: "Invalid interview status." });
      return;
    }

    const requester = await User.findById(authReq.userId).select("role");
    if (!requester || requester.role !== "company") {
      res.status(403).json({ message: "Only companies can update interviews." });
      return;
    }

    const interview = await Interview.findById(id).populate("jobId", "companyId");
    if (!interview) {
      res.status(404).json({ message: "Interview not found." });
      return;
    }

    if (String((interview.jobId as any)?.companyId || "") !== String(authReq.userId)) {
      res.status(403).json({ message: "Not authorized to update this interview." });
      return;
    }

    interview.status = status as any;
    if (typeof notes === "string") {
      interview.notes = notes.trim();
    }
    await interview.save();

    res.json(interview);
  } catch (error: any) {
    res.status(500).json({ message: error.message || "Failed to update interview." });
  }
};
