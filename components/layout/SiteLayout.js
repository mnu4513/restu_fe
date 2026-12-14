import Navbar from "./Navbar";
import Footer from "./Footer";
import CartDrawer from "@/components/shop/CartDrawer";

export default function SiteLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
