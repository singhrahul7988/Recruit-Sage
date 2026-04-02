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
  downloadDocument,
  deleteDocument,
  updateSettings
} from "../controllers/studentController";

const router = express.Router();
const uploadDir = path.resolve(process.cwd(), "uploads", "student-documents");
fs.mkdirSync(uploadDir, { recursive: true });

const allowedMimeTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
]);

const allowedExtensions = new Set([".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png"]);
const maxUploadSizeBytes = 5 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const baseName = path.basename(file.originalname, extension) || "document";
    const safeBaseName = baseName.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);
    cb(null, `${Date.now()}-${safeBaseName}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: maxUploadSizeBytes,
  },
  fileFilter: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedMimeTypes.has(file.mimetype) || !allowedExtensions.has(extension)) {
      cb(new Error("Only PDF, DOC, DOCX, JPG, JPEG, and PNG files up to 5 MB are allowed."));
      return;
    }
    cb(null, true);
  },
});

const handleDocumentUpload: express.RequestHandler = (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      res.status(400).json({ message: "File size must be 5 MB or smaller." });
      return;
    }

    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
      return;
    }

    res.status(400).json({ message: "Upload failed." });
  });
};

router.get("/dashboard", protect, getDashboardData);
router.get("/academic", protect, getAcademicProfile);
router.put("/academic", protect, updateAcademicProfile);
router.post("/apply", protect, applyForJob);
router.get("/applications", protect, getApplications);
router.get("/interviews", protect, getInterviews);

// Documents
router.get("/documents", protect, getDocuments);
router.post("/documents", protect, handleDocumentUpload, uploadDocument);
router.get("/documents/:id/download", protect, downloadDocument);
router.delete("/documents/:id", protect, deleteDocument);

// Settings
router.put("/settings", protect, updateSettings);

export default router;
