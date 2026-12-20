import { Link } from 'react-router-dom';
import { Heart, Instagram, Facebook, Twitter, Linkedin, MapPin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="relative bg-primary text-[#EAD9BC] pt-16 pb-8 overflow-hidden">
      <div className="absolute inset-0 bg-mandala opacity-[0.10] pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-gold to-transparent" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-gold/20">
          {/* Brand info */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-baseline gap-1.5">
              <span className="font-display text-3xl tracking-wide text-[#FBF1E4]">BiteRush</span>
              <span className="text-gold">❖</span>
            </Link>
            <p className="text-sm text-[#DCC7A6] max-w-sm leading-relaxed">
              Ghar ka khana, delivered warm. BiteRush brings Ahmedabad&apos;s thali houses, biryani handis and
              chaat corners to your doorstep — while our Food for Everyone initiative keeps surplus meals out of
              the bin.
            </p>
            <div className="flex items-center gap-3 pt-2">
              {[
                { icon: Instagram, label: 'Instagram', href: 'https://instagram.com' },
                { icon: Facebook, label: 'Facebook', href: 'https://facebook.com' },
                { icon: Twitter, label: 'Twitter', href: 'https://twitter.com' },
                { icon: Linkedin, label: 'LinkedIn', href: 'https://linkedin.com' },
              ].map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="w-9 h-9 rounded-full border border-gold/40 text-[#E8CE86] hover:bg-gold hover:text-primary flex items-center justify-center transition-all"
                  aria-label={label}
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Column 1: Company */}
          <div className="space-y-4">
            <h4 className="text-[#E8CE86] font-display text-sm tracking-[0.18em] uppercase">Company</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="hover:text-gold-light transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/food-for-everyone" className="hover:text-gold-light transition-colors">
                  Food for Everyone
                </Link>
              </li>
              <li>
                <span className="text-[#B99B72]">Careers</span>
              </li>
              <li>
                <span className="text-[#B99B72]">Press &amp; Media</span>
              </li>
            </ul>
          </div>

          {/* Column 2: Help & Support */}
          <div className="space-y-4">
            <h4 className="text-[#E8CE86] font-display text-sm tracking-[0.18em] uppercase">Help &amp; Support</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/contact" className="hover:text-gold-light transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <span className="text-[#B99B72]">FAQ &amp; Help Center</span>
              </li>
              <li>
                <span className="text-[#B99B72]">Terms of Service</span>
              </li>
              <li>
                <span className="text-[#B99B72]">Privacy Policy</span>
              </li>
            </ul>
          </div>

          {/* Column 3: Serving Cities */}
          <div className="space-y-4">
            <h4 className="text-[#E8CE86] font-display text-sm tracking-[0.18em] uppercase">Serving In</h4>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2 text-gold-light font-medium">
                <MapPin className="w-3.5 h-3.5" /> Ahmedabad
              </li>
              <li className="text-[#B99B72]">Gandhinagar (Coming Soon)</li>
              <li className="text-[#B99B72]">Surat (Coming Soon)</li>
              <li className="text-[#B99B72]">Vadodara (Coming Soon)</li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#C9B08B]">
          <p>© 2024 BiteRush Technologies Pvt. Ltd. | Ahmedabad, Gujarat. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            Made with <Heart className="w-3.5 h-3.5 text-secondary fill-secondary" /> in Gujarat
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
