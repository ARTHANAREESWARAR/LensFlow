import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getFirebaseServices } from "@/lib/firebase/client";
import type {
  AIResult,
  AlbumProject,
  AuditLog,
  ConsentRecord,
  EventPublicPreview,
  EventQR,
  EventRecord,
  EventStatus,
  Invitation,
  MatchReport,
  MediaAsset,
  MediaProcessingStatus,
  Permission,
  PublishedGalleryItem,
  Studio,
  StudioMembership,
  StudioRole,
  UserProfile,
} from "@/lib/domain/types";
import type { DataRepositories } from "@/lib/repositories/interfaces";
import { generateId, generateSecureToken, nowIso } from "@/lib/utils";

/**
 * Flat top-level Firestore collections that map 1:1 to future SQL tables.
 */
export const COLLECTIONS = {
  users: "users",
  studios: "studios",
  studioSlugs: "studio_slugs",
  memberships: "memberships",
  invitations: "invitations",
  events: "events",
  eventQrs: "event_qrs",
  eventQrPreviews: "event_qr_previews",
  mediaAssets: "media_assets",
  aiResults: "ai_results",
  galleryItems: "gallery_items",
  matchReports: "match_reports",
  albums: "albums",
  consentRecords: "consent_records",
  auditLogs: "audit_logs",
} as const;

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export function createFirebaseRepositories(): DataRepositories {
  const getDb = () => getFirebaseServices().db;

  return {
    provider: "firebase",

    users: {
      async getById(userId: string): Promise<UserProfile | null> {
        const snap = await getDoc(doc(getDb(), COLLECTIONS.users, userId));
        return snap.exists() ? (snap.data() as UserProfile) : null;
      },
      async upsert(profile: UserProfile): Promise<void> {
        await setDoc(
          doc(getDb(), COLLECTIONS.users, profile.id),
          stripUndefined(profile as unknown as Record<string, unknown>),
          { merge: true }
        );
      },
    },

    studios: {
      async getById(studioId: string): Promise<Studio | null> {
        const snap = await getDoc(doc(getDb(), COLLECTIONS.studios, studioId));
        return snap.exists() ? (snap.data() as Studio) : null;
      },
      async getBySlug(slug: string): Promise<Studio | null> {
        const slugSnap = await getDoc(doc(getDb(), COLLECTIONS.studioSlugs, slug));
        if (!slugSnap.exists()) return null;
        const studioId = slugSnap.data().studio_id as string;
        return this.getById(studioId);
      },
      async createWithOwner(
        input: Omit<Studio, "id" | "created_at" | "updated_at">,
        owner: UserProfile
      ): Promise<{ studio: Studio; membership: StudioMembership }> {
        const db = getDb();
        const now = nowIso();
        const studioId = generateId();
        const studio: Studio = {
          ...input,
          id: studioId,
          owner_user_id: owner.id,
          created_at: now,
          updated_at: now,
        };
        const membershipId = `${studioId}_${owner.id}`;
        const membership: StudioMembership = {
          id: membershipId,
          studio_id: studioId,
          user_id: owner.id,
          user_email: owner.email,
          user_name: owner.display_name,
          role: "owner",
          permissions: [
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
          status: "active",
          created_at: now,
          updated_at: now,
        };

        const batch = writeBatch(db);
        batch.set(
          doc(db, COLLECTIONS.studioSlugs, studio.slug),
          {
            slug: studio.slug,
            studio_id: studioId,
            owner_user_id: owner.id,
            created_at: now,
          }
        );
        batch.set(
          doc(db, COLLECTIONS.studios, studioId),
          stripUndefined(studio as unknown as Record<string, unknown>)
        );
        batch.set(
          doc(db, COLLECTIONS.memberships, membershipId),
          stripUndefined(membership as unknown as Record<string, unknown>)
        );
        await batch.commit();
        return { studio, membership };
      },
      async update(studioId: string, patch: Partial<Studio>): Promise<void> {
        await updateDoc(
          doc(getDb(), COLLECTIONS.studios, studioId),
          stripUndefined({ ...patch, updated_at: nowIso() } as Record<string, unknown>)
        );
      },
    },

    memberships: {
      async listByUser(userId: string): Promise<StudioMembership[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.memberships),
          where("user_id", "==", userId)
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as StudioMembership);
      },
      async listByStudio(studioId: string): Promise<StudioMembership[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.memberships),
          where("studio_id", "==", studioId)
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as StudioMembership);
      },
      async getByStudioAndUser(
        studioId: string,
        userId: string
      ): Promise<StudioMembership | null> {
        const snap = await getDoc(
          doc(getDb(), COLLECTIONS.memberships, `${studioId}_${userId}`)
        );
        return snap.exists() ? (snap.data() as StudioMembership) : null;
      },
      async updateRole(
        membershipId: string,
        role: StudioRole,
        permissions: Permission[]
      ): Promise<void> {
        await updateDoc(doc(getDb(), COLLECTIONS.memberships, membershipId), {
          role,
          permissions,
          updated_at: nowIso(),
        });
      },
    },

    invitations: {
      async listByStudio(studioId: string): Promise<Invitation[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.invitations),
          where("studio_id", "==", studioId),
          orderBy("created_at", "desc")
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as Invitation);
      },
      async create(
        input: Omit<Invitation, "id" | "token" | "status" | "created_at">
      ): Promise<Invitation> {
        const id = generateId();
        const invitation: Invitation = {
          ...input,
          id,
          token: generateSecureToken(20),
          status: "pending",
          created_at: nowIso(),
        };
        await setDoc(
          doc(getDb(), COLLECTIONS.invitations, id),
          stripUndefined(invitation as unknown as Record<string, unknown>)
        );
        return invitation;
      },
      async revoke(invitationId: string): Promise<void> {
        await updateDoc(doc(getDb(), COLLECTIONS.invitations, invitationId), {
          status: "revoked",
        });
      },
    },

    events: {
      async listByStudio(studioId: string): Promise<EventRecord[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.events),
          where("studio_id", "==", studioId),
          orderBy("created_at", "desc")
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as EventRecord);
      },
      async getById(eventId: string): Promise<EventRecord | null> {
        const snap = await getDoc(doc(getDb(), COLLECTIONS.events, eventId));
        return snap.exists() ? (snap.data() as EventRecord) : null;
      },
      async create(
        input: Omit<
          EventRecord,
          "id" | "media_count" | "storage_bytes_used" | "created_at" | "updated_at"
        >
      ): Promise<EventRecord> {
        const id = generateId();
        const now = nowIso();
        const record: EventRecord = {
          ...input,
          id,
          media_count: 0,
          storage_bytes_used: 0,
          created_at: now,
          updated_at: now,
        };
        await setDoc(
          doc(getDb(), COLLECTIONS.events, id),
          stripUndefined(record as unknown as Record<string, unknown>)
        );
        return record;
      },
      async update(eventId: string, patch: Partial<EventRecord>): Promise<void> {
        await updateDoc(
          doc(getDb(), COLLECTIONS.events, eventId),
          stripUndefined({ ...patch, updated_at: nowIso() } as Record<string, unknown>)
        );
      },
      async updateStatus(eventId: string, status: EventStatus): Promise<void> {
        await updateDoc(doc(getDb(), COLLECTIONS.events, eventId), {
          status,
          updated_at: nowIso(),
        });
      },
    },

    eventQrs: {
      async listByEvent(studioId: string, eventId: string): Promise<EventQR[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.eventQrs),
          where("studio_id", "==", studioId),
          where("event_id", "==", eventId),
          orderBy("created_at", "desc")
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as EventQR);
      },
      async getActiveByEvent(
        studioId: string,
        eventId: string
      ): Promise<EventQR | null> {
        const items = await this.listByEvent(studioId, eventId);
        return items.find((q) => q.is_active) ?? null;
      },
      async getByToken(token: string): Promise<EventQR | null> {
        const snap = await getDoc(doc(getDb(), COLLECTIONS.eventQrs, token));
        return snap.exists() ? (snap.data() as EventQR) : null;
      },
      async getPublicPreviewByToken(
        token: string
      ): Promise<EventPublicPreview | null> {
        const snap = await getDoc(
          doc(getDb(), COLLECTIONS.eventQrPreviews, token)
        );
        if (!snap.exists()) return null;
        return snap.data() as EventPublicPreview;
      },
      async create(
        input: Omit<
          EventQR,
          "id" | "token" | "scan_count" | "created_at" | "updated_at"
        >
      ): Promise<EventQR> {
        const db = getDb();
        const token = generateSecureToken(24);
        const now = nowIso();
        const qr: EventQR = {
          ...input,
          id: token,
          token,
          scan_count: 0,
          created_at: now,
          updated_at: now,
        };

        // Load studio & event to populate the safe public preview document
        const [studioSnap, eventSnap] = await Promise.all([
          getDoc(doc(db, COLLECTIONS.studios, input.studio_id)),
          getDoc(doc(db, COLLECTIONS.events, input.event_id)),
        ]);
        const studio = studioSnap.exists() ? (studioSnap.data() as Studio) : null;
        const event = eventSnap.exists()
          ? (eventSnap.data() as EventRecord)
          : null;

        const { password_hash, ...safePolicy } = input.access_policy;
        const preview: EventPublicPreview = {
          studio_id: input.studio_id,
          studio_name: studio?.name ?? "Photography Studio",
          studio_brand_color: studio?.brand_color ?? "#4F46E5",
          studio_logo_url: studio?.logo_url,
          event_id: input.event_id,
          event_name: event?.name ?? "Event Gallery",
          event_type: event?.event_type ?? "Event",
          event_date: event?.event_date ?? "",
          venue: event?.venue ?? "",
          collections: event?.collections ?? [],
          qr_token: token,
          is_active: input.is_active,
          is_expired: Boolean(
            input.expires_at && new Date(input.expires_at) < new Date()
          ),
          access_policy: {
            ...safePolicy,
            requires_password: Boolean(password_hash),
          },
        };

        const batch = writeBatch(db);
        batch.set(
          doc(db, COLLECTIONS.eventQrs, token),
          stripUndefined(qr as unknown as Record<string, unknown>)
        );
        batch.set(
          doc(db, COLLECTIONS.eventQrPreviews, token),
          stripUndefined(preview as unknown as Record<string, unknown>)
        );
        await batch.commit();
        return qr;
      },
      async updatePolicy(
        qrToken: string,
        accessPolicy: EventQR["access_policy"]
      ): Promise<void> {
        const db = getDb();
        const now = nowIso();
        const { password_hash, ...safePolicy } = accessPolicy;
        const batch = writeBatch(db);
        batch.update(
          doc(db, COLLECTIONS.eventQrs, qrToken),
          stripUndefined({
            access_policy: accessPolicy,
            updated_at: now,
          })
        );
        batch.update(
          doc(db, COLLECTIONS.eventQrPreviews, qrToken),
          stripUndefined({
            access_policy: {
              ...safePolicy,
              requires_password: Boolean(password_hash),
            },
          })
        );
        await batch.commit();
      },
      async revoke(qrId: string, revokedByUserId: string): Promise<void> {
        const db = getDb();
        const now = nowIso();
        const batch = writeBatch(db);
        batch.update(doc(db, COLLECTIONS.eventQrs, qrId), {
          is_active: false,
          revoked_at: now,
          revoked_by_user_id: revokedByUserId,
          updated_at: now,
        });
        batch.update(doc(db, COLLECTIONS.eventQrPreviews, qrId), {
          is_active: false,
        });
        await batch.commit();
      },
      async incrementScanCount(qrId: string): Promise<void> {
        await updateDoc(doc(getDb(), COLLECTIONS.eventQrs, qrId), {
          scan_count: increment(1),
          updated_at: nowIso(),
        });
      },
    },

    media: {
      async listByEvent(studioId: string, eventId: string): Promise<MediaAsset[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.mediaAssets),
          where("studio_id", "==", studioId),
          where("event_id", "==", eventId),
          orderBy("created_at", "desc")
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as MediaAsset);
      },
      async create(
        input: Omit<MediaAsset, "id" | "created_at" | "updated_at">
      ): Promise<MediaAsset> {
        const db = getDb();
        const id = generateId();
        const now = nowIso();
        const asset: MediaAsset = {
          ...input,
          id,
          created_at: now,
          updated_at: now,
        };
        const batch = writeBatch(db);
        batch.set(
          doc(db, COLLECTIONS.mediaAssets, id),
          stripUndefined(asset as unknown as Record<string, unknown>)
        );
        batch.update(doc(db, COLLECTIONS.events, input.event_id), {
          media_count: increment(1),
          storage_bytes_used: increment(input.size_bytes),
          updated_at: now,
        });
        await batch.commit();
        return asset;
      },
      async updateStatus(
        assetId: string,
        status: MediaProcessingStatus,
        extra?: { processing_error?: string; ai_job_id?: string }
      ): Promise<void> {
        await updateDoc(
          doc(getDb(), COLLECTIONS.mediaAssets, assetId),
          stripUndefined({
            status,
            processing_error: extra?.processing_error,
            ai_job_id: extra?.ai_job_id,
            updated_at: nowIso(),
          })
        );
      },
      async delete(
        assetId: string,
        _studioId: string,
        eventId: string,
        sizeBytes: number
      ): Promise<void> {
        const db = getDb();
        await deleteDoc(doc(db, COLLECTIONS.mediaAssets, assetId));
        await updateDoc(doc(db, COLLECTIONS.events, eventId), {
          media_count: increment(-1),
          storage_bytes_used: increment(-sizeBytes),
          updated_at: nowIso(),
        });
      },
    },

    aiResults: {
      async listByEvent(studioId: string, eventId: string): Promise<AIResult[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.aiResults),
          where("studio_id", "==", studioId),
          where("event_id", "==", eventId),
          orderBy("quality_score", "desc")
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as AIResult);
      },
      async upsert(result: AIResult): Promise<void> {
        await setDoc(
          doc(getDb(), COLLECTIONS.aiResults, result.id),
          stripUndefined(result),
          { merge: true }
        );
      },
      async updateReview(
        resultId: string,
        patch: Partial<
          Pick<
            AIResult,
            | "review_status"
            | "suggested_scene"
            | "tags"
            | "rank_override"
            | "published_to_gallery"
            | "notes"
          >
        >
      ): Promise<void> {
        await updateDoc(
          doc(getDb(), COLLECTIONS.aiResults, resultId),
          stripUndefined({ ...patch, updated_at: nowIso() })
        );
      },
    },

    gallery: {
      async listPublishedByQrToken(
        _studioId: string,
        _eventId: string,
        qrToken: string
      ): Promise<PublishedGalleryItem[]> {
        // Query the QR-scoped subcollection so Firestore verifies is_active
        // on the parent event_qr_previews/{qrToken} path for unauthenticated list queries.
        const q = query(
          collection(
            getDb(),
            COLLECTIONS.eventQrPreviews,
            qrToken,
            COLLECTIONS.galleryItems
          ),
          orderBy("quality_score", "desc")
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as PublishedGalleryItem);
      },
      async listPublishedByEvent(
        studioId: string,
        eventId: string
      ): Promise<PublishedGalleryItem[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.galleryItems),
          where("studio_id", "==", studioId),
          where("event_id", "==", eventId),
          orderBy("quality_score", "desc")
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as PublishedGalleryItem);
      },
      async publishItem(item: PublishedGalleryItem): Promise<void> {
        const db = getDb();
        const cleaned = stripUndefined(item);
        const batch = writeBatch(db);
        batch.set(doc(db, COLLECTIONS.galleryItems, item.id), cleaned);
        batch.set(
          doc(
            db,
            COLLECTIONS.eventQrPreviews,
            item.qr_token,
            COLLECTIONS.galleryItems,
            item.id
          ),
          cleaned
        );
        await batch.commit();
      },
      async unpublishItem(
        eventId: string,
        mediaAssetId: string,
        qrToken?: string
      ): Promise<void> {
        const db = getDb();
        const id = `${eventId}_${mediaAssetId}`;
        const batch = writeBatch(db);
        batch.delete(doc(db, COLLECTIONS.galleryItems, id));
        if (qrToken) {
          batch.delete(
            doc(
              db,
              COLLECTIONS.eventQrPreviews,
              qrToken,
              COLLECTIONS.galleryItems,
              id
            )
          );
        }
        await batch.commit();
      },
    },

    matchReports: {
      async create(
        input: Omit<MatchReport, "id" | "status" | "created_at">
      ): Promise<MatchReport> {
        const id = generateId();
        const report: MatchReport = {
          ...input,
          id,
          status: "open",
          created_at: nowIso(),
        };
        await setDoc(
          doc(getDb(), COLLECTIONS.matchReports, id),
          stripUndefined(report)
        );
        return report;
      },
      async listByEvent(studioId: string, eventId: string): Promise<MatchReport[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.matchReports),
          where("studio_id", "==", studioId),
          where("event_id", "==", eventId),
          orderBy("created_at", "desc")
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as MatchReport);
      },
      async updateStatus(
        reportId: string,
        status: MatchReport["status"]
      ): Promise<void> {
        await updateDoc(doc(getDb(), COLLECTIONS.matchReports, reportId), {
          status,
        });
      },
    },

    albums: {
      async listByEvent(studioId: string, eventId: string): Promise<AlbumProject[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.albums),
          where("studio_id", "==", studioId),
          where("event_id", "==", eventId),
          orderBy("updated_at", "desc")
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as AlbumProject);
      },
      async save(album: AlbumProject): Promise<void> {
        await setDoc(
          doc(getDb(), COLLECTIONS.albums, album.id),
          stripUndefined({ ...album, updated_at: nowIso() })
        );
      },
      async delete(albumId: string): Promise<void> {
        await deleteDoc(doc(getDb(), COLLECTIONS.albums, albumId));
      },
    },

    consents: {
      async record(
        input: Omit<ConsentRecord, "id" | "created_at">
      ): Promise<ConsentRecord> {
        const id = generateId();
        const record: ConsentRecord = {
          ...input,
          id,
          created_at: nowIso(),
        };
        await setDoc(
          doc(getDb(), COLLECTIONS.consentRecords, id),
          stripUndefined(record as unknown as Record<string, unknown>)
        );
        return record;
      },
      async listByEvent(
        studioId: string,
        eventId: string
      ): Promise<ConsentRecord[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.consentRecords),
          where("studio_id", "==", studioId),
          where("event_id", "==", eventId),
          orderBy("created_at", "desc")
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as ConsentRecord);
      },
      async withdraw(consentId: string): Promise<void> {
        await updateDoc(doc(getDb(), COLLECTIONS.consentRecords, consentId), {
          consent_given: false,
          withdrawn_at: nowIso(),
        });
      },
    },

    auditLogs: {
      async listByStudio(studioId: string, maxItems = 50): Promise<AuditLog[]> {
        const q = query(
          collection(getDb(), COLLECTIONS.auditLogs),
          where("studio_id", "==", studioId),
          orderBy("created_at", "desc"),
          limit(maxItems)
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as AuditLog);
      },
      async log(entry: Omit<AuditLog, "id" | "created_at">): Promise<void> {
        const id = generateId();
        const record: AuditLog = {
          ...entry,
          id,
          created_at: nowIso(),
        };
        await setDoc(
          doc(getDb(), COLLECTIONS.auditLogs, id),
          stripUndefined(record as unknown as Record<string, unknown>)
        );
      },
    },
  };
}
