export interface CandidateInfo {
  photo?: string;
  name?: string;
  gender?: string;
  age?: string;
  politicalStatus?: string;
  phone?: string;
  email?: string;
  hometown?: string;
  currentLocation?: string;
  ethnicity?: string;
  graduationYear?: string;
  graduationDate?: string;
  graduationDateMode?: boolean;
  highestDegree?: string;
  expectedSalary?: string;
  availableDate?: string;
  recentPatent?: string;
  intentPosition1?: string;
  intentPosition2?: string;
  intentLocation1?: string;
  intentLocation2?: string;
  hobbies?: string;
}

export interface Education {
  id: string;
  timeRange?: string;
  startDate?: string;
  endDate?: string;
  dateMode?: boolean;
  school?: string;
  department?: string;
  major?: string;
  degree?: string;
  degreeType?: string;
  studyForm?: string;
  isHighest?: boolean;
  labName?: string;
  tutorName?: string;
  researchDirection?: string;
  rank?: string;
  gpaScore?: string;
  gpaTotal?: string;
}

export interface CampusExperience {
  id: string;
  description?: string;
}

export interface Internship {
  id: string;
  timeRange?: string;
  startDate?: string;
  endDate?: string;
  dateMode?: boolean;
  company?: string;
  position?: string;
  skills?: string;
  description?: string;
}

export interface ProjectExperience {
  id: string;
  timeRange?: string;
  startDate?: string;
  endDate?: string;
  dateMode?: boolean;
  name?: string;
  role?: string;
  description?: string;
}

export interface Paper {
  id: string;
  name?: string;
  type?: string;
  authorOrder?: string;
  publishTime?: string;
  exactDate?: string;
  dateMode?: boolean;
  link?: string;
  description?: string;
}

export interface Competition {
  id: string;
  timeRange?: string;
  startDate?: string;
  endDate?: string;
  dateMode?: boolean;
  name?: string;
  type?: string;
  result?: string;
  description?: string;
}

export interface Award {
  id: string;
  time?: string;
  exactDate?: string;
  dateMode?: boolean;
  name?: string;
  type?: string;
  result?: string;
  description?: string;
}

export interface Patent {
  id: string;
  type?: string;
  publishTime?: string;
  exactDate?: string;
  dateMode?: boolean;
  name?: string;
  number?: string;
  description?: string;
}

export interface SoftwareCopyright {
  id: string;
  time?: string;
  exactDate?: string;
  dateMode?: boolean;
  name?: string;
  type?: string;
  description?: string;
}

export interface Skills {
  techStack?: string;
  foreignLanguage?: string;
  certificates?: string;
  selfDescription?: string;
}

export interface ResumeTheme {
  primaryColor?: string;
  secondaryColor?: string;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  fontFamily?: string;
  borderRadius?: string;
  headerStyle?: 'centered' | 'split' | 'minimal';
}

export type AIProvider = 'custom' | 'deepseek' | 'doubao' | 'gemini';

export interface AIConfig {
  provider: AIProvider;
  baseUrl: string;
  apiKey: string;
  model: string;
  supportsVision: boolean;
  autoPolishDescriptions: boolean;
}

export interface ResumeData {
  candidateInfo: CandidateInfo;
  education: Education[];
  campusExperience: CampusExperience[];
  internships: Internship[];
  projects: ProjectExperience[];
  papers: Paper[];
  competitions: Competition[];
  awards: Award[];
  patents: Patent[];
  softwareCopyrights: SoftwareCopyright[];
  skills: Skills;
  style?: 'modern' | 'classic' | 'minimal';
  theme?: ResumeTheme;
  styleReference?: {
    image?: string;
    link?: string;
  };
}
