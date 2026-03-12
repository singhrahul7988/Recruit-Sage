import express from 'express';
import {
  createJob,
  getCompanyApplications,
  getCompanyDashboard,
  getCompanyInterviews,
  getJobById,
  getJobsByCompany,
  getJobsForCollege,
  scheduleInterview,
  updateApplicationStatus,
  updateInterviewStatus,
  updateJobStatus,
} from '../controllers/jobController';
import authMiddleware from '../middleware/authMiddleware';

const router = express.Router();

router.post('/create', authMiddleware, createJob);
router.get('/company/:companyId/dashboard', authMiddleware, getCompanyDashboard);
router.get('/company/:companyId/applications', authMiddleware, getCompanyApplications);
router.get('/company/:companyId/interviews', authMiddleware, getCompanyInterviews);
router.post('/company/:companyId/interviews', authMiddleware, scheduleInterview);
router.get('/company/:companyId', authMiddleware, getJobsByCompany);
router.get('/feed/:collegeId', authMiddleware, getJobsForCollege);
router.get('/:id', authMiddleware, getJobById);
router.put('/:id/status', authMiddleware, updateJobStatus);
router.put('/applications/:id/status', authMiddleware, updateApplicationStatus);
router.put('/interviews/:id/status', authMiddleware, updateInterviewStatus);

export default router;
