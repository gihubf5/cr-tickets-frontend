export interface User {
  UserType: string;
  User: string;
  Email: string;
  Phone: string;
  hasPassword?: boolean;
}

export interface Ticket {
  DateTime: string;
  User: string;
  TicketNo: string;
  Client: string;
  Description: string;
  Status: string;
  CRType: string;
  TicketType?: string;
  RadarTaskId?: string;
  VersionReleaseNo: string;
  ReleaseId?: number;
  ReleaseStatus?: string;
  ReleaseType?: 'Main' | 'Patch';
  ReleaseFreezeDate?: string;
  Developer: string;
  Tester?: string;
  TestingNotes?: string;
  OverallTestResult?: 'Success' | 'Need Improvement' | 'Failed';
  TestingRound?: number;
  HoldNote?: string;
  DeclinedReason?: string;
  ArchivedAt?: string;
  Remarks: string;
  PayType: string;
  Department: string;
  EstimatedHours?: number;
  RowIndex?: number;
}

export interface TicketTestCase {
  id: number;
  Round: number;
  Description: string;
  Result: 'Pass' | 'Fail';
  CreatedAt: string;
  CreatedBy: string;
}

export interface TicketActivityEntry {
  FromStatus: string | null;
  ToStatus: string;
  Note: string | null;
  Actor: string;
  ActorRole: string;
  CreatedAt: string;
}

export interface DeveloperLog {
  LogID: number;
  Date: string;
  Developer: string;
  TicketNo: string;
  IsLeave?: boolean;
  ScheduledStart: string;
  ScheduledEnd: string;
  EstimatedHours?: number;
  EstHours?: string | number;
  ActualHours: number;
  Notes: string;
  Status: string;
}

export interface TicketComment {
  CommentID: number;
  TicketNo: string;
  User: string;
  Comment: string;
  DateTime: string;
}

export interface TicketFile {
  FileID: number;
  TicketNo: string;
  FileName: string;
  MimeType: string;
  FileUrl: string;
  Description: string;
  UploadedBy: string;
  FileSize: number;
}

export interface TicketTypeOption {
  code: string;
  name: string;
}

export type ReleaseStatus = 'Planning' | 'Active' | 'Released' | 'Closed';

export type ReleaseType = 'Main' | 'Patch';

export interface ReleaseEffortEntry {
  Developer: string;
  AvailableDays: number;
}

export interface ReleaseOption {
  id: number;
  name: string;
  status: ReleaseStatus;
  releaseType: ReleaseType;
  plannedDevFreezeDate?: string;
  plannedMergeReviewStartDate?: string;
  plannedTestReleaseDate?: string;
  plannedFinalReleaseDate?: string;
  actualTestReleaseDate?: string;
  actualReleaseDate?: string;
  description?: string;
  totalTickets?: number;
  openTickets?: number;
  effort?: ReleaseEffortEntry[];
}

export interface MasterData {
  clients: string[];
  crTypes: string[];
  versions: string[];
  userTypes: string[];
  developers: string[];
  supportStaff: string[];
  ticketTypes: TicketTypeOption[];
  releases: ReleaseOption[];
}

export interface MasterEntry {
  id: number;
  name: string;
  code?: string;
  is_active: boolean;
  sort_order?: number;
}

export type MasterType = 'user-types' | 'clients' | 'cr-types' | 'ticket-types';

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  ticketNo: string;
  date: string;
}

export type PageType =
  | 'dashboard'
  | 'tickets' | 'createTicket' | 'ticketDetail' | 'archivedTickets'
  | 'myTickets' | 'search'
  | 'currentTasks' | 'pastTickets' | 'holdTickets' | 'mySchedule' | 'logWork'
  | 'developers' | 'devAssignments' | 'schedule' | 'reports' | 'users' | 'masters'
  | 'leaveReport' | 'taskAnalysis' | 'workloadForecast' | 'ticketStatusReport' | 'reassignmentReport'
  | 'releases' | 'testingQueue'
  | 'profile';
