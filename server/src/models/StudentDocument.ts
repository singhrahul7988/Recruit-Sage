import mongoose, { Document, Schema } from "mongoose";

export interface IDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  title: string;
  type: "Resume" | "Transcript" | "Certificate" | "ID" | "Other";
  url: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  size: string; // e.g. "2.4 MB"
  verified: boolean;
  status: "Pending" | "Verified" | "Rejected";
  createdAt: Date;
}

const DocumentSchema  = new Schema<IDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    type: { 
      type: String, 
      enum: ["Resume", "Transcript", "Certificate", "ID", "Other"],
      default: "Other" 
    },
    url: { type: String, required: true },
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, default: "application/octet-stream" },
    size: { type: String, default: "0 KB" },
    verified: { type: Boolean, default: false },
    status: { 
      type: String, 
      enum: ["Pending", "Verified", "Rejected"],
      default: "Pending" 
    }
  },
  { timestamps: true }
);

const StudentDocument = mongoose.model<IDocument>("StudentDocument", DocumentSchema);
export default StudentDocument;
