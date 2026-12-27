export type DocumentRole = "owner" | "editor" | "viewer";

export type Profile = {
  id: string;
  email: string;
  display_name: string;
};

export type DocumentRecord = {
  id: string;
  owner_id: string;
  title: string;
  content: Record<string, unknown>;
  version: number;
  created_at: string;
  updated_at: string;
};

export type DocumentShare = {
  document_id: string;
  user_id: string;
  role: "editor" | "viewer";
  created_at: string;
};

export type ShareListItem = {
  userId: string;
  email: string;
  displayName: string;
  role: "editor" | "viewer";
  createdAt: string;
};

export type DocumentListItem = {
  id: string;
  title: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  updatedAt: string;
  role: DocumentRole;
};

export type DocumentDetail = {
  id: string;
  title: string;
  content: Record<string, unknown>;
  version: number;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  role: DocumentRole;
};

export type ApiErrorCode =
  | "INVALID_INPUT"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "USER_NOT_FOUND"
  | "VERSION_CONFLICT"
  | "ALREADY_SHARED";

export type ApiErrorResponse = {
  error: {
    code: ApiErrorCode;
    message: string;
  };
};
