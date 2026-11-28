import Link from "next/link";
import Image from "next/image";
import { Mail, Phone, MapPin, ArrowRight } from "lucide-react";
import { getSiteSettings } from "@/lib/api/site-content";
import { socialLinks, telHref } from "@/lib/site-settings";
import { SocialIcon } from "@/components/social-icons";

export async function Footer() {
  const settings = await getSiteSettings();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-brand-blue text-white pt-12 md:pt-16 pb-8 md:pb-10">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 mb-10 md:mb-12">
          
          {/* Brand & Bio */}
          <div className="flex flex-col gap-5">
            <Link href="/" className="inline-block relative w-48 h-14 sm:w-56 sm:h-16 md:w-64 md:h-18">
              <Image 
                src="/logos/4_cherith_monochrome_white.svg" 
                alt="Cherith GeoSystems Master Logo" 
                fill 
                className="object-contain object-left rounded-lg" 
              /> 
            </Link>
            <p className="text-gray-300 text-sm leading-relaxed max-w-sm">
              Transforming land and spatial data into accurate, actionable insights that power smarter decisions across Kenya and beyond.
            </p>
            <div className="flex items-center gap-3 mt-1">
              {socialLinks(settings).map((social) => (
                <a
                  key={social.network}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-brand-red transition-colors"
                >
                  <span className="sr-only">Cherith on {social.label}</span>
                  <SocialIcon network={social.network} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="flex flex-col gap-5 lg:pl-8">
            <h3 className="text-lg font-bold font-cherith text-white">Quick Links</h3>
            <ul className="flex flex-col gap-2">
              {['Home', 'About Us', 'Services', 'Projects', 'Experience', 'Insights', 'Contact'].map((link) => (
                <li key={link}>
                  <Link 
                    href={
                      link === 'Home' ? '/' : 
                      link === 'About Us' ? '/about' :
                      link === 'Experience' ? '/experience' : 
                      link === 'Insights' ? '/blogs' :
                      `/${link.toLowerCase().replace(' ', '-')}`
                    } 
                    className="text-gray-300 hover:text-brand-red transition-colors flex items-center gap-2 group text-sm"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-brand-red opacity-0 -ml-5 group-hover:opacity-100 group-hover:ml-0 transition-all font-bold" />
                    {link}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Core Services */}
          <div className="flex flex-col gap-5">
            <h3 className="text-lg font-bold font-cherith text-white">Our Services</h3>
            <ul className="flex flex-col gap-2">
              {[
                { name: 'Land & Cadastral Surveys', slug: 'land-cadastral-surveys' }, 
                { name: 'Engineering & Topographical', slug: 'engineering-topographical-surveys' }, 
                { name: 'GIS & Spatial Analysis', slug: 'gis-data-integration' }, 
                { name: 'Remote Sensing & Drones', slug: 'remote-sensing' }, 
                { name: 'Underground Utility (GPR)', slug: 'underground-utility-mapping' },
                { name: 'Web GIS Development', slug: 'geoportal-development' }
              ].map((service) => (
                <li key={service.slug}>
                  <Link href={`/services/${service.slug}`} className="text-gray-300 hover:text-brand-red transition-colors text-sm">
                    {service.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div className="flex flex-col gap-5">
            <h3 className="text-lg font-bold font-cherith text-white">Contact Us</h3>
            <ul className="flex flex-col gap-3.5">
              <li className="flex items-start gap-3.5">
                <div className="mt-1 bg-white/10 p-1.5 rounded-full">
                  <MapPin className="w-4 h-4 text-brand-red" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Office Location</h4>
                  <p className="text-gray-300 text-xs mt-1 leading-relaxed">{settings.address_line}<br/>{settings.address_area}</p>
                </div>
              </li>
              <li className="flex items-center gap-3.5">
                <div className="bg-white/10 p-1.5 rounded-full">
                  <Phone className="w-4 h-4 text-brand-red" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Phone</h4>
                  <a href={telHref(settings.office_phone)} className="text-gray-300 text-xs mt-0.5 block hover:text-white">{settings.office_phone}</a>
                </div>
              </li>
              <li className="flex items-center gap-3.5">
                <div className="bg-white/10 p-1.5 rounded-full">
                  <Mail className="w-4 h-4 text-brand-red" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Email</h4>
                  <a href={`mailto:${settings.office_email}`} className="text-gray-300 text-xs mt-0.5 block break-all hover:text-white">{settings.office_email}</a>
                </div>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-400 text-[10px] md:text-xs">
            &copy; {currentYear} Cherith GeoSystems (Trading as Cherith Informatics &amp; Mapping Ltd). All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-[10px] md:text-xs text-gray-400">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
