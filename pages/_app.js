import "@/styles/globals.css";
import Head from "next/head";
import { ThemeProvider } from "next-themes";
import { Toaster } from "react-hot-toast";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { MetaProvider } from "@/context/MetaContext";
import { CartProvider } from "@/context/CartContext";
import { SocketProvider } from "@/context/SocketContext";
import SiteLayout from "@/components/layout/SiteLayout";
import AdminLayout from "@/components/layout/AdminLayout";
import DeliveryLayout from "@/components/layout/DeliveryLayout";
import { APP_NAME } from "@/lib/config";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--font-display" });
const sans = Manrope({ subsets: ["latin"], variable: "--font-sans" });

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
                <Layout>
                  <Component {...pageProps} />
                </Layout>
                <Toaster
                  position="bottom-center"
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
