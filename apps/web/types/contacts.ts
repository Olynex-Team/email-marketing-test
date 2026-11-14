export interface ContactT {
  id: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  company?: string;
  status: string;
  customFields?: Record<string, unknown> | null;
  lists?: Array<{ listId?: string; list?: { id: string; name: string } }>;
  tags?: Array<{
    tagId?: string;
    tag?: { id: string; name: string; color?: string };
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface ContactsMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ContactsResponseT {
  data: ContactT[];
  meta: ContactsMeta;
}
