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
  Developer: string;
  Remarks: string;
  PayType: string;
  Department: string;
  EstimatedHours?: number;
  RowIndex?: number;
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

export interface MasterData {
  clients: string[];
  statuses: string[];
  crTypes: string[];
  versions: string[];
  userTypes: string[];
  developers: string[];
  ticketTypes: TicketTypeOption[];
}

export interface MasterEntry {
  id: number;
  name: string;
  code?: string;
  is_active: boolean;
  sort_order?: number;
}

export type MasterType = 'user-types' | 'clients' | 'statuses' | 'cr-types' | 'versions' | 'ticket-types';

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
  | 'tickets' | 'createTicket' | 'ticketDetail'
  | 'myTickets' | 'search'
  | 'currentTasks' | 'pastTickets' | 'holdTickets' | 'mySchedule' | 'logWork'
  | 'developers' | 'devAssignments' | 'schedule' | 'reports' | 'users' | 'masters'
  | 'leaveReport' | 'taskAnalysis' | 'workloadForecast'
  | 'profile';
