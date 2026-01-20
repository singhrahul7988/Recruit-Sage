import mongoose, { Document, Schema } from "mongoose";

export interface IApplication extends Document {
  studentId: mongoose.Types.ObjectId;
  jobId: mongoose.Types.ObjectId;
  status: "Applied" | "Under Review" | "Interview Scheduled" | "Offer Received" | "Rejected";
  appliedAt: Date;
  timeline: {
    status: string;
    date: Date;
    note?: string;
  }[];
}

const ApplicationSchema = new Schema<IApplication>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
    status: { 
      type: String, 
      enum: ["Applied", "Under Review", "Interview Scheduled", "Offer Received", "Rejected"],
      default: "Applied"
    },
    appliedAt: { type: Date, default: Date.now },
    timeline: [
      {
        status: { type: String, required: true },
        date: { type: Date, default: Date.now },
        note: { type: String }
      }
    ]
  },
  { timestamps: true }
);

// Prevent duplicate applications
ApplicationSchema.index({ studentId: 1, jobId: 1 }, { unique: true });

const Application = mongoose.model<IApplication>("Application", ApplicationSchema);
export default Application;
