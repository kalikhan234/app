import { Badge, Card, CardHeader } from "@/components/ui/kit";
import { SettingsForm } from "@/components/admin/settings-form";
import { getSettings } from "@/lib/settings";
import { emailProvider, isLiveEmail } from "@/lib/email/send";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getSettings();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Settings</h1>
        <p className="mt-1 text-sm text-ink-muted">Brand, sending identity, automation thresholds and legal dates.</p>
      </div>

      <Card>
        <CardHeader title="Delivery status" subtitle="How notifications leave the platform right now." />
        <div className="flex flex-wrap items-center gap-3 px-4 pb-4 text-sm">
          <Badge tone={isLiveEmail() ? "ok" : "warn"}>{isLiveEmail() ? "Live sending" : "Console preview mode"}</Badge>
          <p className="text-ink-soft">
            Provider: <span className="font-medium text-ink">{emailProvider()}</span>
            {!isLiveEmail() && " — set RESEND_API_KEY and MAIL_FROM to deliver real email."}
          </p>
        </div>
      </Card>

      <SettingsForm settings={settings} />
    </div>
  );
}
