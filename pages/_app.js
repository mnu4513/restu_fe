import "@/styles/globals.css";
import Head from "next/head";
import { ThemeProvider } from "next-themes";
import { Toaster } from "react-hot-toast";
import localFont from "next/font/local";
import { AuthProvider } from "@/context/AuthContext";
import { MetaProvider } from "@/context/MetaContext";
import { CartProvider } from "@/context/CartContext";
import { SocketProvider } from "@/context/SocketContext";
import SiteLayout from "@/components/layout/SiteLayout";
import AdminLayout from "@/components/layout/AdminLayout";
import DeliveryLayout from "@/components/layout/DeliveryLayout";
import RiderAppGate from "@/components/layout/RiderAppGate";
import { APP_NAME } from "@/lib/config";

// Fonts are bundled with the site (variable files, Latin subset) so builds never
// depend on reaching Google Fonts. Cormorant Garamond and Manrope, SIL Open Font License.
const display = localFont({
  src: [
    { path: "../fonts/cormorant-garamond-latin.woff2", weight: "300 700", style: "normal" },
    { path: "../fonts/cormorant-garamond-italic-latin.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--font-display",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});
const sans = localFont({
  src: "../fonts/manrope-latin.woff2",
  weight: "200 800",
  variable: "--font-sans",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "Arial", "sans-serif"],
});

const LAYOUTS = { admin: AdminLayout, delivery: DeliveryLayout, site: SiteLayout, bare: ({ children }) => children };

export default function App({ Component, pageProps }) {
  const Layout = LAYOUTS[Component.layout] || SiteLayout;
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <style jsx global>{`
        :root {
          --font-display: ${display.style.fontFamily};
          --font-sans: ${sans.style.fontFamily};
        }
      `}</style>
      <Head>
        <title>{`${APP_NAME} · Kitchen & Pantry`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="description" content={`${APP_NAME}: seasonal dishes from our kitchen and a carefully stocked pantry, delivered.`} />
      </Head>
      <MetaProvider>
        <AuthProvider>
          <SocketProvider>
            <CartProvider>
              <div className={`${display.variable} ${sans.variable} font-sans`}>
                <RiderAppGate>
                  <Layout>
                    <Component {...pageProps} />
                  </Layout>
                </RiderAppGate>
                <Toaster
                  position="bottom-center"
                  containerStyle={{ bottom: "calc(16px + var(--bottom-ui, 0px))" }}
                  toastOptions={{
                    className: "!rounded-xl !bg-ink !text-bg !text-sm !font-medium !px-4 !py-3 !shadow-lift",
                    success: { iconTheme: { primary: "rgb(var(--brass))", secondary: "white" } },
                  }}
                />
              </div>
            </CartProvider>
          </SocketProvider>
        </AuthProvider>
      </MetaProvider>
    </ThemeProvider>
  );
}
