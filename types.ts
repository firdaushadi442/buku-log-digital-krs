
export interface User {
  email: string;
  name: string;
  ic?: string;
  form?: string;
  role?: 'murid' | 'guru' | 'admin';
}

export interface ActivitySchedule {
  id: number;
  date: string;
  activity: string;
  place: string;
}

export interface WeeklyLog {
  id: number;
  date: string;
  time: string;
  place: string;
  type: string;
  objective: string;
  content: string;
  reflection: string;
  img1: string;
  img2: string;
  attendance?: string;
  img1_loading?: boolean;
  img2_loading?: boolean;
  teacherNote?: string;
  teacherSignature?: string;
}

export interface Achievement {
  id: number;
  name: string;
  level: string;
  result: string;
}

export interface TeacherProfile {
  email: string;
  profileImage: string;
  name: string;
  ic: string;
  dob: string;
  address: string;
  phone: string;
  
  // Perkhidmatan
  positionKRS: string;
  rankKRS: string;
  commissionNo: string;
  school: string;
  districtState: string;

  // Akademik
  highestEdu: string;
  option: string;

  // Kursus
  basicCourse: string;
  advCourse: string;
  courseDetails: string; // Tahun & Tempat
  experience: string;

  // Sumbangan
  heldPositions: string;
  contributions: string;
}

export interface AppData {
  schoolName: string;
  studentName: string;
  ic: string;
  form: string;
  memberId: string;
  year: number;
  dob: string;
  address: string;
  phone: string;
  guardian: string;
  teacher: string;
  profileImage: string;
  principal: string;
  teacherAdvisor: string;
  chairman: string;
  secretary: string;
  treasurer: string;
  committee: string;
  schedule: ActivitySchedule[];
  logs: WeeklyLog[];
  skills: Record<string, boolean>;
  skillsNotes: string;
  achievements: Achievement[];
  studentSummary: string;
  teacherComment: string;
  teacherSignature?: string;
}

export type ViewMode = 'edit' | 'preview' | 'teacher_dashboard';
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

// Helper types for Dashboard
export interface DashboardStudent {
  email: string;
  ic: string;
  name: string;
  form: string;
  teacher: string;
  logCount: number;
  completeness: number;
  isReviewed: boolean; // New field for review status
}

export interface DashboardTeacher {
  email: string;
  name: string;
  rank: string;
  school: string;
  profileCompleteness: number; // New field for profile stats
}
