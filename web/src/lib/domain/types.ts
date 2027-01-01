/**
 * Normalized, database-agnostic domain types aligned with Section 8 of the
 * LensFlow Product Architecture Blueprint.
 *
 * Design rules for effortless future migration from Firebase -> PostgreSQL/Cloud DB:
 * - Every studio-owned record carries `studio_id`.
 * - Every event-owned record carries `event_id`.
 * - All primary/foreign keys are string UUIDs (no Firestore DocumentReferences).
 * - All timestamps are ISO-8601 UTC strings (no Firestore Timestamp objects).
 * - Flat relational table shapes (easy 1:1 ETL export to SQL tables).
 */

export type StudioRole =
  | "owner"
  | "studio_admin"
  | "photographer"
  | "editor"
  | "album_designer"
  | "client_manager"
  | "finance_readonly";

export type Permission =
  | "studio:manage"
  | "studio:billing"
  | "team:manage"
  | "events:create"
  | "events:read_all"
  | "events:read_assigned"
  | "events:update"
  | "qr:manage"
  | "media:upload"
  | "media:edit"
  | "media:delete"
  | "ai:review"
  | "galleries:publish"
  | "albums:design"
  | "clients:manage"
  | "reports:view"
  | "audit:view";

export type EventStatus =
  | "planning"
  | "uploading"
  | "processing"
  | "gallery_published"
  | "album_review"
  | "delivered"
  | "archived";

export type MediaProcessingStatus =
  | "queued"
  | "processing"
  | "ready"
  | "failed"
  | "retrying";

export type GuestAccessMode = "open" | "password" | "otp" | "invite_only";

export type MembershipStatus = "active" | "invited" | "suspended";

export type InvitationStatus = "pending" | "accepted" | "revoked" | "expired";

export interface UserProfile {
  id: string; // matches auth uid
  email: string;
  phone?: string;
  display_name: string;
  photo_url?: string;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Studio {
  id: string;
  name: string;
  slug: string; // globally unique URL slug
  logo_url?: string;
  brand_color: string;
  contact_email: string;
  contact_phone?: string;
  address?: string;
  country: string;
  currency: string;
  timezone: string;
  owner_user_id: string;
  default_guest_access_mode: GuestAccessMode;
  default_download_allowed: boolean;
  default_watermark_enabled: boolean;
  notification_email_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudioMembership {
  id: string; // `${studio_id}_${user_id}` or UUID
  studio_id: string;
  user_id: string;
  user_email: string;
  user_name: string;
  role: StudioRole;
  permissions: Permission[];
  status: MembershipStatus;
  invited_by_user_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Invitation {
  id: string;
  studio_id: string;
  studio_name: string;
  email: string;
  role: StudioRole;
  permissions: Permission[];
  token: string;
  status: InvitationStatus;
  invited_by_user_id: string;
  expires_at: string;
  created_at: string;
}

export interface EventCollection {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sort_order: number;
}

export interface EventMember {
  user_id: string;
  user_name: string;
  user_email: string;
  role: StudioRole;
  assigned_at: string;
}

export interface EventRecord {
  id: string;
  studio_id: string;
  name: string;
  event_type: string;
  event_date: string; // YYYY-MM-DD or ISO datetime
  venue: string;
  client_name: string;
  client_email?: string;
  client_phone?: string;
  description?: string;
  status: EventStatus;
  collections: EventCollection[];
  assigned_members: EventMember[];
  assigned_user_ids: string[]; // flat index array for fast permission queries
  media_count: number;
  storage_bytes_used: number;
  cover_image_url?: string;
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
}

export interface QrAccessPolicy {
  mode: GuestAccessMode;
  password_hash?: string; // SHA-256 salted hash for optional password mode
  password_hint?: string;
  allow_selfie_matching: boolean;
  allow_manual_browsing: boolean;
  allow_downloads: boolean;
  allow_sharing: boolean;
  allow_favourites: boolean;
  consent_retention_days: number;
  custom_branding_note?: string;
}

export interface EventQR {
  id: string;
  studio_id: string;
  event_id: string;
  token: string; // unguessable random token used in /g/[token]
  is_active: boolean;
  revoked_at?: string;
  revoked_by_user_id?: string;
  expires_at?: string;
  access_policy: QrAccessPolicy;
  scan_count: number;
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
}

export interface MediaAsset {
  id: string;
  studio_id: string;
  event_id: string;
  collection_id: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
  checksum_sha256?: string;
  storage_path: string; // private path: studios/{studio_id}/events/{event_id}/{collection_id}/{asset_id}-{name}
  download_url?: string; // short-lived/authorized URL resolved when allowed
  thumbnail_url?: string;
  status: MediaProcessingStatus;
  processing_error?: string;
  ai_job_id?: string;
  width?: number;
  height?: number;
  captured_at?: string;
  uploaded_by_user_id: string;
  uploaded_by_name: string;
  created_at: string;
  updated_at: string;
}

export interface ConsentRecord {
  id: string;
  studio_id: string;
  event_id: string;
  qr_token: string;
  guest_session_id: string;
  purpose: "face_matching";
  consent_given: boolean;
  retention_days: number;
  policy_version: string;
  withdrawn_at?: string;
  created_at: string;
}

export type AuditAction =
  | "studio.created"
  | "studio.updated"
  | "team.invited"
  | "team.role_updated"
  | "event.created"
  | "event.updated"
  | "event.status_changed"
  | "qr.created"
  | "qr.regenerated"
  | "qr.revoked"
  | "media.uploaded"
  | "media.deleted"
  | "ai.scan_completed"
  | "ai.review_updated"
  | "gallery.published"
  | "gallery.unpublished"
  | "album.created"
  | "album.updated"
  | "album.exported"
  | "guest.consent_recorded"
  | "guest.match_reported"
  | "guest.qr_accessed";

export interface AuditLog {
  id: string;
  studio_id: string;
  event_id?: string;
  actor_user_id: string;
  actor_name: string;
  action: AuditAction;
  target_type: string;
  target_id: string;
  metadata?: Record<string, string | number | boolean | null>;
  created_at: string;
}

// ============================================================
// Stage 3: AI Photo Intelligence & Guest Galleries
// ============================================================

export type QualityFlag =
  | "blur"
  | "low_light"
  | "overexposed"
  | "low_resolution"
  | "duplicate_candidate"
  | "possible_closed_eyes";

export type AIReviewStatus = "pending" | "approved" | "flagged" | "excluded";

export type SceneCategory =
  | "Ceremony"
  | "Reception"
  | "Portraits"
  | "Family"
  | "Group"
  | "Venue"
  | "Candid";

export interface AIResult {
  id: string; // matches media_asset_id for 1:1 upsert
  studio_id: string;
  event_id: string;
  media_asset_id: string;
  quality_score: number; // 0..100
  sharpness_score: number; // 0..100
  exposure_score: number; // 0..100
  resolution_width: number;
  resolution_height: number;
  quality_flags: QualityFlag[];
  duplicate_group_id?: string;
  perceptual_hash?: string;
  suggested_scene: SceneCategory;
  tags: string[];
  estimated_faces: number;
  rank_override?: number;
  review_status: AIReviewStatus;
  published_to_gallery: boolean;
  analyzed_by: "client_canvas_v1" | "fastapi_worker_v1";
  notes?: string;
  analyzed_at: string;
  updated_at: string;
}

export interface PublishedGalleryItem {
  id: string; // `${event_id}_${media_asset_id}`
  studio_id: string;
  event_id: string;
  qr_token: string; // scopes guest gallery read to active QR token
  media_asset_id: string;
  collection_id: string;
  collection_name: string;
  file_name: string;
  thumbnail_url: string;
  download_url?: string; // omitted if studio disallows downloads
  suggested_scene: SceneCategory;
  tags: string[];
  quality_score: number;
  estimated_faces: number;
  published_at: string;
}

export interface MatchReport {
  id: string;
  studio_id: string;
  event_id: string;
  qr_token: string;
  media_asset_id: string;
  guest_session_id: string;
  reason: "wrong_match" | "request_removal" | "other";
  details?: string;
  status: "open" | "reviewed" | "resolved";
  created_at: string;
}

// ============================================================
// Stage 4: AI Album Design Engine (54 Templates × 30 Slides)
// ============================================================

export type AlbumSize = "12x36" | "12x24" | "12x18" | "12x12" | "10x15" | "8x12";

export type AlbumTemplateId = string;

export type SpreadLayoutType =
  | "mosaic"
  | "full_bleed"
  | "editorial_arch"
  | "magazine_overlap"
  | "triptych_story"
  | "split_monogram"
  | "film_strip"
  | "split_2"
  | "feature_3"
  | "grid_4";

export type AlbumStatus = "draft" | "review" | "approved" | "print_ready";

export type AlbumArtStyle =
  | "ps_bokeh_blend"
  | "ps_watercolor_brush"
  | "ps_double_exposure"
  | "ps_gold_editorial"
  | "ps_film_collage"
  | "ps_stadium_spotlight"
  | "ps_pastel_storybook"
  | "clean_karizma";

export interface AlbumSpread {
  id: string;
  order: number;
  title: string;
  caption?: string;
  layout: SpreadLayoutType;
  mosaic_id?: string;
  art_style?: AlbumArtStyle;
  show_caption_ribbon?: boolean;
  media_asset_ids: string[];
  background_hex?: string;
}

export interface AlbumVersionSnapshot {
  version: number;
  label: string;
  template_id: AlbumTemplateId;
  spread_count: number;
  saved_at: string;
}

export interface AlbumQualityIssue {
  severity: "warning" | "error";
  code: "duplicate_photo" | "low_res" | "empty_spread" | "blur_risk" | "missing_cover";
  spread_index?: number;
  media_asset_id?: string;
  message: string;
}

export interface AlbumProject {
  id: string; // `${event_id}_${slug}` or UUID
  studio_id: string;
  event_id: string;
  title: string;
  album_size: AlbumSize;
  template_id: AlbumTemplateId;
  cover_media_asset_id?: string;
  cover_reason?: string;
  spreads: AlbumSpread[];
  status: AlbumStatus;
  version: number;
  version_history: AlbumVersionSnapshot[];
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
}

export interface EventPublicPreview {
  studio_id: string;
  studio_name: string;
  studio_brand_color: string;
  studio_logo_url?: string;
  event_id: string;
  event_name: string;
  event_type: string;
  event_date: string;
  venue: string;
  collections: EventCollection[];
  qr_token: string;
  is_active: boolean;
  is_expired: boolean;
  access_policy: Omit<QrAccessPolicy, "password_hash"> & {
    requires_password: boolean;
  };
}
