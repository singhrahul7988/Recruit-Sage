import mongoose, { Document, Schema } from "mongoose";

export interface IStudentAcademic extends Document {
  studentId: mongoose.Types.ObjectId;
  cgpa: number;
  creditsEarned: number;
  totalCredits: number;
  attendance: number;
  activeBacklogs: number;
  currentSemester: number;
  courses: {
    code: string;
    title: string;
    credits: number;
    grade?: string;
    status: "Pass" | "Fail" | "In Progress";
    semester: number;
  }[];
  facultyAdvisor: {
    name: string;
    email: string;
    role: string;
    officeHours: string;
    image?: string;
  };
  certifications: {
    name: string;
    issuer: string;
    date: string;
    validUntil?: string;
  }[];
  internships: {
    role: string;
    company: string;
    duration: string;
    description?: string;
  }[];
  projects: {
    title: string;
    description: string;
    technologies: string[];
    link?: string;
  }[];
}

const StudentAcademicSchema = new Schema<IStudentAcademic>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    cgpa: { type: Number, default: 0 },
    creditsEarned: { type: Number, default: 0 },
    totalCredits: { type: Number, default: 160 },
    attendance: { type: Number, default: 0 },
    activeBacklogs: { type: Number, default: 0 },
    currentSemester: { type: Number, default: 1 },
    courses: [
      {
        code: String,
        title: String,
        credits: Number,
        grade: String,
        status: { type: String, enum: ["Pass", "Fail", "In Progress"], default: "In Progress" },
        semester: Number
      }
    ],
    facultyAdvisor: {
      name: { type: String, default: "Not Assigned" },
      email: String,
      role: String,
      officeHours: String,
      image: String
    },
    certifications: [
      {
        name: String,
        issuer: String,
        date: String,
        validUntil: String
      }
    ],
    internships: [
      {
        role: String,
        company: String,
        duration: String,
        description: String
      }
    ],
    projects: [
      {
        title: String,
        description: String,
        technologies: [String],
        link: String
      }
    ]
  },
  { timestamps: true }
);

const StudentAcademic = mongoose.model<IStudentAcademic>("StudentAcademic", StudentAcademicSchema);
export default StudentAcademic;
