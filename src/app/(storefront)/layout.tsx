import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { StorefrontFooter } from "@/components/storefront/storefront-footer";
import { SupportChatWidget } from "@/components/storefront/support-chat-widget";
import { fetchStoreSettings } from "@/lib/data/catalog-repository";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await fetchStoreSettings();

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-on-primary focus:rounded focus:font-label focus:text-label-md focus:shadow-lg"
      >
        Skip to main content
      </a>
      <StorefrontHeader settings={settings} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <StorefrontFooter settings={settings} />
      <SupportChatWidget />
    </div>
  );
}
