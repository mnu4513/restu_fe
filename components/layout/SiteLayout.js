import Navbar from "./Navbar";
import Footer from "./Footer";
import TabBar from "./TabBar";
import CartDrawer from "@/components/shop/CartDrawer";
import { useInCustomerApp } from "@/lib/inApp";

export default function SiteLayout({ children }) {
  const inApp = useInCustomerApp();
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer compact={inApp} />
      <TabBar />
      <CartDrawer />
    </div>
  );
}
