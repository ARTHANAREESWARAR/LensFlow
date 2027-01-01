import { EventStatus, Permission, StudioRole } from "./types";

export const ROLE_LABELS: Record<StudioRole, string> = {
  owner: "Owner",
  studio_admin: "Studio Admin",
  photographer: "Photographer",
  editor: "Photo Editor",
  album_designer: "Album Designer",
  client_manager: "Client Manager",
  finance_readonly: "Finance / Read-only",
};

export const ROLE_DESCRIPTIONS: Record<StudioRole, string> = {
  owner: "Full studio control including billing, security, roles, and deletion.",
  studio_admin: "Manage team, events, QR access, templates, reports, and settings.",
  photographer: "Create events, upload media, review AI results, and publish galleries.",
  editor: "Access assigned collections, edit photos, and upload revised versions.",
  album_designer: "Design albums, manage layouts/versions, and prepare print-ready files.",
  client_manager: "Manage clients, bookings, event schedules, and gallery delivery.",
  finance_readonly: "Read-only access to studio reports, invoices, and event summaries.",
};

export const DEFAULT_ROLE_PERMISSIONS: Record<StudioRole, Permission[]> = {
  owner: [
    "studio:manage",
    "studio:billing",
    "team:manage",
    "events:create",
    "events:read_all",
    "events:read_assigned",
    "events:update",
    "qr:manage",
    "media:upload",
    "media:edit",
    "media:delete",
    "ai:review",
    "galleries:publish",
    "albums:design",
    "clients:manage",
    "reports:view",
    "audit:view",
  ],
  studio_admin: [
    "studio:manage",
    "team:manage",
    "events:create",
    "events:read_all",
    "events:read_assigned",
    "events:update",
    "qr:manage",
    "media:upload",
    "media:edit",
    "media:delete",
    "ai:review",
    "galleries:publish",
    "albums:design",
    "clients:manage",
    "reports:view",
    "audit:view",
  ],
  photographer: [
    "events:create",
    "events:read_assigned",
    "events:update",
    "qr:manage",
    "media:upload",
    "ai:review",
    "galleries:publish",
  ],
  editor: ["events:read_assigned", "media:upload", "media:edit"],
  album_designer: ["events:read_assigned", "albums:design", "ai:review"],
  client_manager: ["events:read_all", "clients:manage", "galleries:publish", "reports:view"],
  finance_readonly: ["events:read_all", "reports:view"],
};

export const EVENT_STATUS_FLOW: EventStatus[] = [
  "planning",
  "uploading",
  "processing",
  "gallery_published",
  "album_review",
  "delivered",
  "archived",
];

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  planning: "Planning",
  uploading: "Uploading",
  processing: "Processing",
  gallery_published: "Gallery Published",
  album_review: "Album Review",
  delivered: "Delivered",
  archived: "Archived",
};

export function hasPermission(
  permissions: Permission[] | undefined,
  required: Permission
): boolean {
  if (!permissions) return false;
  return permissions.includes(required);
}
