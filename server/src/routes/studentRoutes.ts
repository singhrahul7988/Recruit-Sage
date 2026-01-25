import express from "express";
import { protect } from "../middleware/authMiddleware";
import { 
  getDashboardData, 
  getAcademicProfile, 
  applyForJob, 
  getApplications,
  getInterviews,
  updateAcademicProfile,
  getDocuments,
  uploadDocument,
  deleteDocument,
  updateSettings
} from "../controllers/studentController";

const router = express.Router();

router.get("/dashboard", protect, getDashboardData);
router.get("/academic", protect, getAcademicProfile);
router.put("/academic", protect, updateAcademicProfile);
router.post("/apply", protect, applyForJob);
router.get("/applications", protect, getApplications);
router.get("/interviews", protect, getInterviews);

// Documents
router.get("/documents", protect, getDocuments);
router.post("/documents", protect, uploadDocument);
router.delete("/documents/:id", protect, deleteDocument);

// Settings
router.put("/settings", protect, updateSettings);

export default router;
