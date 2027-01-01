import { GuestQrClient } from "./GuestQrClient";

export function generateStaticParams() {
  return [{ token: "_" }];
}

export default function GuestQrPage() {
  return <GuestQrClient />;
}
