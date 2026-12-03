import Navbar from '../common/Navbar';
import Footer from '../common/Footer';
import SetupBanner from '../common/SetupBanner';

export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#080B14] text-white stadium-grid">
      <SetupBanner />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
