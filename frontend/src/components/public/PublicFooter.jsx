import React from 'react';
import { PhoneCall, Mail, MapPin } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getWhatsAppNumber, getWhatsAppUrl, parseInstagramInfo } from '../../services/api';
import InstagramIcon from '../common/InstagramIcon';
import logodaloka from '../../assets/logodaloka.png';

const DEFAULT_EMAIL = 'dalokatoursbatam@gmail.com';
const DEFAULT_ADDRESS = 'Baloi Centre Blok A No. 3, Batam, Indonesia';
const CURRENT_YEAR = new Date().getFullYear();

export default function PublicFooter({ settings = [] }) {
  const { t } = useLanguage();
  const cleanWaNumber = getWhatsAppNumber(settings);
  const waUrl = getWhatsAppUrl(settings);
  const email = settings?.company_email || DEFAULT_EMAIL;
  const address = settings?.company_address || DEFAULT_ADDRESS;
  const instagram = parseInstagramInfo(settings?.instagram_url);

  const quickLinks = [
    { href: '#beranda', label: t('footerLinkHome') },
    { href: '#jadwal-ready', label: t('footerLinkSchedules') },
    { href: '#katalog-paket', label: t('footerLinkPackages') },
    { href: '#keunggulan', label: t('footerLinkAbout') },
    { href: '#testimoni', label: t('footerLinkTestimonials') },
    { href: '#faq', label: t('footerLinkFaq') },
  ];

  const linkClass = 'hover:text-white transition';

  return (
    <footer className="bg-slate-900 dark:bg-slate-950 text-slate-300 py-8 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-6 border-b border-slate-800/80 items-start">
          {/* Brand info */}
          <div className="md:col-span-5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <img
                src={logodaloka}
                alt="Daloka Travel"
                className="w-8 h-8 object-contain shrink-0"
              />
              <div>
                <span className="text-lg font-black text-white tracking-tight block leading-none">
                  {t('appName')}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">{t('appSubtitle')}</span>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-md">{t('footerAbout')}</p>
          </div>

          {/* Tautan cepat (2-column compact grid) */}
          <div className="md:col-span-3 space-y-2">
            <h4 className="text-[11px] font-bold text-white uppercase tracking-wider">
              {t('footerTravelerInfo')}
            </h4>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-400">
              {quickLinks.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className={linkClass}>{l.label}</a>
                </li>
              ))}
            </ul>
          </div>

          {/* Kontak */}
          <div className="md:col-span-4 space-y-2">
            <h4 className="text-[11px] font-bold text-white uppercase tracking-wider">
              {t('footerOffice')}
            </h4>
            <div className="space-y-1.5 text-xs text-slate-400">
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                <span>{address}</span>
              </p>
              <p className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  +{cleanWaNumber} {t('footerWhatsAppOnly')}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <a href={`mailto:${email}`} className={`${linkClass} break-all`}>{email}</a>
              </p>
              {instagram && (
                <p className="flex items-center gap-2">
                  <InstagramIcon className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                  <a
                    href={instagram.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {instagram.handle}
                  </a>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <p>© {CURRENT_YEAR} Daloka Travel. {t('allRightsReserved')}</p>
        </div>
      </div>
    </footer>
  );
}
