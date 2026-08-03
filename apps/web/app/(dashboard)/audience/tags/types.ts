export interface Tag {
  id: string;
  accountId: string;
  name: string;
  color: string;
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
  _count?: {
    contacts: number;
  };
}

export interface TagsResponse {
  data: Tag[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface TagContact {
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

export interface TagContactsResponse {
  data: TagContact[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
