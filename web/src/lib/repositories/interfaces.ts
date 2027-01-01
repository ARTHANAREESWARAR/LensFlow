import type {
  AuditLog,
  ConsentRecord,
  EventPublicPreview,
  EventQR,
  EventRecord,
  EventStatus,
  Invitation,
  MediaAsset,
  MediaProcessingStatus,
  Permission,
  Studio,
  StudioMembership,
  StudioRole,
  UserProfile,
} from "../domain/types";

/**
 * Storage-agnostic repository contracts.
 * Today: implemented by Firebase/Firestore adapters (`./firebase`).
 * Later: swap to PostgreSQL / Cloud SQL / REST API adapters with zero UI changes.
 */

export interface UserRepository {
  getById(userId: string): Promise<UserProfile | null>;
  upsert(profile: UserProfile): Promise<void>;
}

export interface StudioRepository {
  getById(studioId: string): Promise<Studio | null>;
  getBySlug(slug: string): Promise<Studio | null>;
  createWithOwner(
    studio: Omit<Studio, "id" | "created_at" | "updated_at">,
    owner: UserProfile
  ): Promise<{ studio: Studio; membership: StudioMembership }>;
  update(studioId: string, patch: Partial<Studio>): Promise<void>;
}

export interface MembershipRepository {
  listByUser(userId: string): Promise<StudioMembership[]>;
  listByStudio(studioId: string): Promise<StudioMembership[]>;
  getByStudioAndUser(
    studioId: string,
    userId: string
  ): Promise<StudioMembership | null>;
  updateRole(
    membershipId: string,
    role: StudioRole,
    permissions: Permission[]
  ): Promise<void>;
}

export interface InvitationRepository {
  listByStudio(studioId: string): Promise<Invitation[]>;
  create(
    invitation: Omit<Invitation, "id" | "token" | "status" | "created_at">
  ): Promise<Invitation>;
  revoke(invitationId: string): Promise<void>;
}

export interface EventRepository {
  listByStudio(studioId: string): Promise<EventRecord[]>;
  getById(eventId: string): Promise<EventRecord | null>;
  create(
    event: Omit<
      EventRecord,
      "id" | "media_count" | "storage_bytes_used" | "created_at" | "updated_at"
    >
  ): Promise<EventRecord>;
  update(eventId: string, patch: Partial<EventRecord>): Promise<void>;
  updateStatus(eventId: string, status: EventStatus): Promise<void>;
}

export interface EventQRRepository {
  listByEvent(studioId: string, eventId: string): Promise<EventQR[]>;
  getActiveByEvent(studioId: string, eventId: string): Promise<EventQR | null>;
  getByToken(token: string): Promise<EventQR | null>;
  getPublicPreviewByToken(token: string): Promise<EventPublicPreview | null>;
  create(
    qr: Omit<EventQR, "id" | "token" | "scan_count" | "created_at" | "updated_at">
  ): Promise<EventQR>;
  revoke(qrId: string, revokedByUserId: string): Promise<void>;
  incrementScanCount(qrId: string): Promise<void>;
}

export interface MediaRepository {
  listByEvent(studioId: string, eventId: string): Promise<MediaAsset[]>;
  create(
    asset: Omit<MediaAsset, "id" | "created_at" | "updated_at">
  ): Promise<MediaAsset>;
  updateStatus(
    assetId: string,
    status: MediaProcessingStatus,
    extra?: { processing_error?: string; ai_job_id?: string }
  ): Promise<void>;
  delete(assetId: string, studioId: string, eventId: string, sizeBytes: number): Promise<void>;
}

export interface ConsentRepository {
  record(consent: Omit<ConsentRecord, "id" | "created_at">): Promise<ConsentRecord>;
  withdraw(consentId: string): Promise<void>;
}

export interface AuditLogRepository {
  listByStudio(studioId: string, maxItems?: number): Promise<AuditLog[]>;
  log(entry: Omit<AuditLog, "id" | "created_at">): Promise<void>;
}

export interface DataRepositories {
  provider: "firebase" | "postgres";
  users: UserRepository;
  studios: StudioRepository;
  memberships: MembershipRepository;
  invitations: InvitationRepository;
  events: EventRepository;
  eventQrs: EventQRRepository;
  media: MediaRepository;
  consents: ConsentRepository;
  auditLogs: AuditLogRepository;
}
