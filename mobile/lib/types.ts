export type BusinessRole = "PRIMARY_ADMIN" | "ADMIN" | "EMPLOYEE";
export type BookRole = "ADMIN" | "EMPLOYEE";
export type EntryType = "CASH_IN" | "CASH_OUT";

export interface User {
  id: string;
  name: string;
  email: string;
  role: BusinessRole;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: BusinessRole;
  isPending: boolean;
  bookCount: number;
  invitationId: string | null;
}

export interface BookMemberSummary {
  id: string;
  name: string;
  role: BookRole;
}

export interface Book {
  id: string;
  name: string;
  memberCount: number;
  members: BookMemberSummary[];
  updatedAt: string;
  netBalanceRupees: number;
}

export interface Category {
  id: string;
  name: string;
}

export interface CustomFieldDefinition {
  id: string;
  label: string;
}

export interface Attachment {
  id: string;
  fileUrl: string;
  fileName: string;
  mimeType: string;
}

export interface Entry {
  id: string;
  bookId: string;
  type: EntryType;
  amountPaise: number;
  note: string | null;
  paymentMode: string;
  category: Category | null;
  customFields: Record<string, string> | null;
  createdBy: { id: string; name: string };
  attachments: Attachment[];
  createdAt: string;
}

export interface BookSummary {
  netBalanceRupees: number;
  totalInRupees: number;
  totalOutRupees: number;
  entryCount: number;
}
