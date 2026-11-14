export interface SegmentCondition {
  field:
    | "email"
    | "firstName"
    | "lastName"
    | "company"
    | "phone"
    | "status"
    | "list"
    | "tag"
    | "createdAt"
    | "lastEngagedAt"
    | "campaignActivity"
    | "customField";
  operator:
    | "EQUALS"
    | "NOT_EQUALS"
    | "CONTAINS"
    | "NOT_CONTAINS"
    | "STARTS_WITH"
    | "ENDS_WITH"
    | "IS_EMPTY"
    | "IS_NOT_EMPTY"
    | "IN_LIST"
    | "NOT_IN_LIST"
    | "HAS_TAG"
    | "DOES_NOT_HAVE_TAG"
    | "BEFORE"
    | "AFTER"
    | "WITHIN_LAST_DAYS"
    | "OPENED_ANY"
    | "CLICKED_ANY"
    | "OPENED_CAMPAIGN"
    | "NOT_OPENED_CAMPAIGN"
    | "CLICKED_CAMPAIGN";
  value?: string;
  customFieldKey?: string;
}

export interface SegmentRules {
  matchType: "AND" | "OR";
  conditions: SegmentCondition[];
}

export interface SegmentT {
  id: string;
  accountId: string;
  name: string;
  description: string | null;
  rules: SegmentRules;
  status: "ACTIVE" | "ARCHIVED";
  totalContacts?: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface SegmentsResponseT {
  data: SegmentT[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface SegmentContact {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  company?: string | null;
  status: "SUBSCRIBED" | "UNSUBSCRIBED" | "BOUNCED" | "COMPLAINED" | "PENDING";
  createdAt: string;
  tags?: Array<{
    tag: {
      id: string;
      name: string;
      color: string;
    };
  }>;
  lists?: Array<{
    list: {
      id: string;
      name: string;
    };
  }>;
}

export interface SegmentContactsResponseT {
  data: SegmentContact[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface FilterOptionsResponse {
  lists: Array<{ id: string; name: string }>;
  tags: Array<{ id: string; name: string; color: string }>;
}
