// 📁 src/types/index.ts

export type UserRole =
  | 'platform_admin'
  | 'platform_staff'
  | 'agency_admin'
  | 'agency_agent'
  | 'customer_admin'
  | 'customer_user';

export type RoleGroup = 'platform' | 'agency' | 'customer';

export interface UserMeta {
  role: UserRole;
  tenant_id: string | null;
  customer_company_id: string | null;
  full_name?: string;
  avatar_url?: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  tenant_id: string | null;
  customer_company_id: string | null;
  suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  plan_id: string | null;
  status: 'active' | 'suspended' | 'trial';
  created_at: string;
  updated_at: string;
}

export interface Plan {
  id: string;
  name: string;
  description: string | null;
  price_monthly: number;
  max_agents: number;
  max_customers: number;
  max_users: number;
  max_tickets_month: number;
  features: Record<string, boolean>;
  created_at: string;
}

export interface CustomerCompany {
  id: string;
  tenant_id: string;
  name: string;
  domain: string | null;
  logo_url: string | null;
  status: 'active' | 'inactive';
  contact_email: string | null;
  contact_phone: string | null;
  created_at: string;
  updated_at: string;
}

export type TicketStatus = 'new' | 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type TicketCategory = 'incident' | 'request' | 'change' | 'problem' | 'question';

export interface Ticket {
  id: string;
  tenant_id: string;
  ticket_number: number | null;
  customer_company_id: string;
  assigned_agent_id: string | null;
  created_by_id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  tags: string[];
  due_date: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  customer_company?: CustomerCompany;
  assigned_agent?: Profile;
  created_by?: Profile;
  _count?: { comments: number; attachments: number };
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  author_id: string;
  content: string;
  is_internal: boolean;
  created_at: string;
  updated_at: string;
  author?: Profile;
}

export interface TicketAttachment {
  id: string;
  ticket_id: string;
  uploaded_by_id: string;
  file_name: string;
  file_size: number;
  file_type: string;
  storage_path: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string;
  action: string;
  resource_type: string;
  resource_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
  actor?: Profile;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  link: string | null;
  created_at: string;
}

export type PortalView =
  | 'dashboard'
  | 'saas-analytics'
  | 'tenants'
  | 'plans'
  | 'system-health'
  | 'billing'
  | 'audit-log'
  | 'tickets'
  | 'my-tickets'
  | 'clients'
  | 'team'
  | 'branding'
  | 'subscription'
  | 'company-tickets'
  | 'create-ticket'
  | 'contacts'
  | 'ticket-history'
  | 'company-profile'
  | 'saas-team'
  | 'settings';

export interface PortalNavItem {
  view: PortalView;
  label: string;
  icon: string;
  badge?: number;
  roles: RoleGroup[];
}

export interface CreateTicketPayload {
  title: string;
  description: string;
  priority: TicketPriority;
  category: TicketCategory;
  customer_company_id: string;
  reporter_id?: string;
  tags?: string[];
  due_date?: string;
}

export interface StatsData {
  total: number;
  open: number;
  resolved: number;
  critical: number;
  avg_resolution_hours?: number;
}
