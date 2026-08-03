export interface Contact {
  id: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  company?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactsMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ContactsResponse {
  data: Contact[];
  meta: ContactsMeta;
}
