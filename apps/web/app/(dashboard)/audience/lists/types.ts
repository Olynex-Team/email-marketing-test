export interface List {
  id: string;
  accountId: string;
  name: string;
  description?: string | null;
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
  _count?: {
    contacts: number;
  };
}

export interface ListsResponse {
  data: List[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ListContact {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  phone?: string | null;
  company?: string | null;
  status: 'SUBSCRIBED' | 'UNSUBSCRIBED' | 'BOUNCED' | 'COMPLAINED' | 'PENDING';
  createdAt: string;
  addedAt: string;
}

export interface ListContactsResponse {
  data: ListContact[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
