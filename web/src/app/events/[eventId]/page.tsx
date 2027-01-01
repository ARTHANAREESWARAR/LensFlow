import { EventDetailClient } from "./EventDetailClient";

export function generateStaticParams() {
  return [{ eventId: "_" }];
}

export default function EventDetailPage() {
  return <EventDetailClient />;
}
