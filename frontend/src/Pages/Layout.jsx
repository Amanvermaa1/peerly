import { Outlet } from "react-router-dom";
import Sidebar from "../components/Home/Sidebar";
import Footer from "../components/Home/Footer";
import ScrollToTop from "../components/ScrollToTop";

function Layout() {
  return (
    <div className="min-h-screen bg-beige-50 text-stone-900">
      <ScrollToTop />
      <Sidebar />
      <div className="flex min-h-screen flex-col pt-16 lg:pl-64 lg:pt-0">
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}

export default Layout;
