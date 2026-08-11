export interface ListT {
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

export interface ListsResponseT {
  data: ListT[];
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

export interface ListContactsResponseT {
  data: ListContact[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
