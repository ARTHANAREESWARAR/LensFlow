/**
 * Central brand & regional configuration.
 * Rename the product or adjust defaults here in one place.
 */
export const BRAND = {
  name: "LensFlow",
  tagline: "AI-Powered Photography Studio Platform",
  description:
    "Run your photography studio, organise event media, let guests securely discover their photos via QR, and design print-ready albums with AI.",
  defaultCountry: "IN",
  defaultCurrency: "INR",
  defaultLocale: "en-IN",
  defaultTimezone: "Asia/Kolkata",
  defaultBrandColor: "#4F46E5",
  supportEmail: "support@lensflow.app",
  /**
   * Verified emails allowed to access the private Platform Admin & CRM console (/admin).
   * Must match `isPlatformAdmin()` in `firestore.rules`.
   */
  platformAdminEmails: ["rarthanareeswarar2@gmail.com"],
} as const;

export function isPlatformAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return (BRAND.platformAdminEmails as readonly string[]).includes(
    email.trim().toLowerCase()
  );
}
