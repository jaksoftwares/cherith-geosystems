import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { getSiteSettings } from "@/lib/api/site-content";
import { whatsappHref } from "@/lib/site-settings";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  const whatsapp = whatsappHref(settings.whatsapp_number, settings.whatsapp_message);

  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      {whatsapp && <WhatsAppButton href={whatsapp} />}
    </>
  );
}
