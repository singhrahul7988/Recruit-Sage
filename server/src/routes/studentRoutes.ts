import express from "express";
import fs from "fs";
import path from "path";
import multer from "multer";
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
const uploadDir = path.resolve(process.cwd(), "uploads", "student-documents");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, "_");
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({ storage });

router.get("/dashboard", protect, getDashboardData);
router.get("/academic", protect, getAcademicProfile);
router.put("/academic", protect, updateAcademicProfile);
router.post("/apply", protect, applyForJob);
router.get("/applications", protect, getApplications);
router.get("/interviews", protect, getInterviews);

// Documents
router.get("/documents", protect, getDocuments);
router.post("/documents", protect, upload.single("file"), uploadDocument);
router.delete("/documents/:id", protect, deleteDocument);

// Settings
router.put("/settings", protect, updateSettings);

export default router;
