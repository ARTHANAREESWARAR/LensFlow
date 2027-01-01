import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { getFirebaseServices } from "@/lib/firebase/client";
import { COLLECTIONS } from "./index";
import type {
  AIResult,
  AuditLog,
  ConsentRecord,
  EventQR,
  EventRecord,
  MatchReport,
  MediaAsset,
  Studio,
  StudioMembership,
  UserProfile,
} from "@/lib/domain/types";

export interface PlatformSnapshot {
  users: UserProfile[];
  studios: Studio[];
  memberships: StudioMembership[];
  events: EventRecord[];
  eventQrs: EventQR[];
  mediaAssets: Pick<
    MediaAsset,
    "id" | "studio_id" | "event_id" | "size_bytes" | "status" | "created_at"
  >[];
  aiResults: Pick<
    AIResult,
    "id" | "studio_id" | "event_id" | "quality_score" | "published_to_gallery"
  >[];
  consents: ConsentRecord[];
  matchReports: MatchReport[];
  auditLogs: AuditLog[];
  fetchedAt: string;
}

/**
 * Fetches global SaaS analytics & CRM snapshot.
 * Strictly guarded server-side by `isPlatformAdmin()` in `firestore.rules`.
 * When migrating to PostgreSQL later, replace with a single SQL admin API call.
 */
export async function fetchPlatformSnapshot(): Promise<PlatformSnapshot> {
  const db = getFirebaseServices().db;

  const [
    usersSnap,
    studiosSnap,
    membershipsSnap,
    eventsSnap,
    qrsSnap,
    mediaSnap,
    aiSnap,
    consentsSnap,
    reportsSnap,
    auditSnap,
  ] = await Promise.all([
    getDocs(collection(db, COLLECTIONS.users)),
    getDocs(collection(db, COLLECTIONS.studios)),
    getDocs(collection(db, COLLECTIONS.memberships)),
    getDocs(collection(db, COLLECTIONS.events)),
    getDocs(collection(db, COLLECTIONS.eventQrs)),
    getDocs(collection(db, COLLECTIONS.mediaAssets)),
    getDocs(collection(db, COLLECTIONS.aiResults)),
    getDocs(collection(db, COLLECTIONS.consentRecords)),
    getDocs(collection(db, COLLECTIONS.matchReports)),
    getDocs(
      query(
        collection(db, COLLECTIONS.auditLogs),
        orderBy("created_at", "desc"),
        limit(200)
      )
    ),
  ]);

  return {
    users: usersSnap.docs.map((d) => d.data() as UserProfile),
    studios: studiosSnap.docs.map((d) => d.data() as Studio),
    memberships: membershipsSnap.docs.map((d) => d.data() as StudioMembership),
    events: eventsSnap.docs.map((d) => d.data() as EventRecord),
    eventQrs: qrsSnap.docs.map((d) => d.data() as EventQR),
    mediaAssets: mediaSnap.docs.map((d) => {
      const m = d.data() as MediaAsset;
      return {
        id: m.id,
        studio_id: m.studio_id,
        event_id: m.event_id,
        size_bytes: m.size_bytes,
        status: m.status,
        created_at: m.created_at,
      };
    }),
    aiResults: aiSnap.docs.map((d) => {
      const a = d.data() as AIResult;
      return {
        id: a.id,
        studio_id: a.studio_id,
        event_id: a.event_id,
        quality_score: a.quality_score,
        published_to_gallery: a.published_to_gallery,
      };
    }),
    consents: consentsSnap.docs.map((d) => d.data() as ConsentRecord),
    matchReports: reportsSnap.docs.map((d) => d.data() as MatchReport),
    auditLogs: auditSnap.docs.map((d) => d.data() as AuditLog),
    fetchedAt: new Date().toISOString(),
  };
}
