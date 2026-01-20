import mongoose, { Document, Schema } from "mongoose";

export interface IInterview extends Document {
  studentId: mongoose.Types.ObjectId;
  jobId: mongoose.Types.ObjectId;
  applicationId: mongoose.Types.ObjectId;
  companyName: string;
  jobTitle: string;
  type: string;
  roundNumber: number;
  scheduledAt: Date;
  durationMinutes: number;
  mode: "Online" | "Offline";
  location?: string;
  status: "Scheduled" | "Completed" | "Cancelled" | "Rescheduled";
  notes?: string;
}

const InterviewSchema = new Schema<IInterview>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
    applicationId: { type: Schema.Types.ObjectId, ref: "Application", required: true },
    companyName: { type: String, required: true },
    jobTitle: { type: String, required: true },
    type: { type: String, default: "General" },
    roundNumber: { type: Number, default: 1 },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, default: 30 },
    mode: { type: String, enum: ["Online", "Offline"], default: "Online" },
    location: { type: String },
    status: { 
      type: String, 
      enum: ["Scheduled", "Completed", "Cancelled", "Rescheduled"],
      default: "Scheduled"
    },
    notes: { type: String }
  },
  { timestamps: true }
);

const Interview = mongoose.model<IInterview>("Interview", InterviewSchema);
export default Interview;
