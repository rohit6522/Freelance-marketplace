import { useState } from "react";
import { Link } from "react-router-dom";
import { useCategories } from "../../hooks/useCategories";
import InstallAppButton from "../ui/InstallAppButton";
import Modal from "../ui/Modal";
import Icon from "../ui/Icon";
import { GithubIcon, LinkedInIcon, InstagramIcon, XIcon, GlobeIcon } from "../ui/BrandIcons";
import { useCurrency } from "../../contexts/CurrencyContext";

const columns = [
  { title: "About", links: [["How it works", "/about"], ["For clients", "/about#clients"], ["For freelancers", "/about#freelancers"]] },
  { title: "Support", links: [["Help Center", "/help"], ["Escrow explained", "/escrow"], ["Contact", "/help#contact"]] },
  { title: "Trust & Safety", links: [["Community Guidelines", "/guidelines"], ["Reviews & moderation", "/guidelines#reviews"], ["Safety tips", "/guidelines#safety"]] },
  { title: "Terms & Law", links: [["Terms of Service", "/terms"], ["Privacy Policy", "/privacy"], ["Cookies", "/privacy#cookies"]] },
];

const headingClass = "font-label-md text-label-md uppercase tracking-wider text-on-surface mb-space-md";
const listClass = "space-y-space-xs font-body-sm text-body-sm text-on-surface-variant";

export default function Footer() {
  const categories = useCategories().slice(0, 4);
  const [currencyModalOpen, setCurrencyModalOpen] = useState(false);
  const [languageModalOpen, setLanguageModalOpen] = useState(false);

  const {
    currency,
    activeCurrency,
    setCurrency,
    supportedCurrencies,
    language,
    activeLanguage,
    setLanguage,
    supportedLanguages,
  } = useCurrency();

  return (
    <footer className="w-full bg-surface-container-lowest border-t border-outline-variant mt-space-xl">
      <div className="max-w-7xl mx-auto px-margin-sm lg:px-margin py-space-xl">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-space-lg mb-space-xl">
          <div>
            <h4 className={headingClass}>Categories</h4>
            <ul className={listClass}>
              {categories.map((c) => (
                <li key={c._id}>
                  <Link to={`/explore?category=${c.slug}`} className="hover:text-primary transition-colors">{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className={headingClass}>{col.title}</h4>
              <ul className={listClass}>
                {col.links.map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="hover:text-primary transition-colors">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar inspired by international marketplace standards (Fiverr-like) */}
        <div className="border-t border-outline-variant pt-space-md flex flex-col lg:flex-row items-center justify-between gap-space-md">
          {/* Brand & Copyright */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-space-xs text-center lg:text-left">
            <span className="font-headline-sm text-headline-sm text-primary font-bold uppercase tracking-tight">GigCraft</span>
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              © {new Date().getFullYear()} GigCraft Ltd. All rights reserved.
            </span>
          </div>

          {/* Social Icons, Language, Currency & Install Controls */}
          <div className="flex flex-wrap items-center justify-center lg:justify-end gap-x-space-md gap-y-space-xs">
            {/* Social Icons */}
            <div className="flex items-center gap-space-xs text-on-surface-variant">
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GigCraft on LinkedIn"
                className="p-1.5 text-on-surface-variant hover:text-primary transition-colors hover:bg-surface-container"
                title="LinkedIn"
              >
                <LinkedInIcon className="w-4 h-4 fill-current" />
              </a>
              <a
                href="https://www.instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GigCraft on Instagram"
                className="p-1.5 text-on-surface-variant hover:text-primary transition-colors hover:bg-surface-container"
                title="Instagram"
              >
                <InstagramIcon className="w-4 h-4 fill-current" />
              </a>
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GigCraft on X"
                className="p-1.5 text-on-surface-variant hover:text-primary transition-colors hover:bg-surface-container"
                title="X (Twitter)"
              >
                <XIcon className="w-4 h-4 fill-current" />
              </a>
              <a
                href="https://github.com/rohit6522/freelance-marketplace-react"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GigCraft on GitHub"
                className="p-1.5 text-on-surface-variant hover:text-primary transition-colors hover:bg-surface-container"
                title="GitHub"
              >
                <GithubIcon className="w-4 h-4 fill-current" />
              </a>
            </div>

            <span className="text-outline-variant select-none hidden sm:inline">·</span>

            {/* Language Selector Trigger */}
            <button
              type="button"
              onClick={() => setLanguageModalOpen(true)}
              className="flex items-center gap-1.5 font-label-md text-label-md text-on-surface-variant hover:text-primary px-2.5 py-1.5 transition-colors hover:bg-surface-container border border-transparent hover:border-outline-variant"
              title="Change Language"
            >
              <GlobeIcon className="w-4 h-4 stroke-current" />
              <span>{activeLanguage.name}</span>
            </button>

            {/* Currency Selector Trigger */}
            <button
              type="button"
              onClick={() => setCurrencyModalOpen(true)}
              className="flex items-center gap-1.5 font-label-md text-label-md text-on-surface-variant hover:text-primary px-2.5 py-1.5 transition-colors hover:bg-surface-container font-semibold border border-transparent hover:border-outline-variant"
              title="Change Currency"
            >
              <span className="font-bold">{activeCurrency.symbol}</span>
              <span>{activeCurrency.code}</span>
            </button>

            <span className="text-outline-variant select-none hidden sm:inline">·</span>

            <InstallAppButton />

            <div className="font-code-xs text-code-xs text-on-surface-variant uppercase tracking-wider bg-surface-container-high px-2 py-1">
              DEMO ESCROW
            </div>
          </div>
        </div>
      </div>

      {/* Currency Selection Modal */}
      <Modal
        open={currencyModalOpen}
        onClose={() => setCurrencyModalOpen(false)}
        title="Select Currency"
        maxWidth="max-w-lg"
      >
        <div className="p-space-lg space-y-space-md">
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Browse and view all gig pricing in your preferred international currency. Base transactions are securely cleared via Razorpay in INR.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
            {supportedCurrencies.map((c) => {
              const isSelected = c.code === currency;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    setCurrency(c.code);
                    setCurrencyModalOpen(false);
                  }}
                  className={`flex items-center justify-between p-space-sm text-left transition-all border ${
                    isSelected
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-[2px_2px_0px_#005d42]"
                      : "border-outline-variant bg-surface-container-low text-on-surface hover:border-primary/60 hover:bg-surface-container"
                  }`}
                >
                  <div className="flex items-center gap-space-sm min-w-0">
                    <span className="text-xl shrink-0" aria-hidden="true">{c.flag}</span>
                    <div className="min-w-0">
                      <div className="font-label-md text-label-md truncate">
                        <span className="font-bold">{c.symbol} {c.code}</span>
                      </div>
                      <div className="font-code-xs text-code-xs text-on-surface-variant truncate">
                        {c.name}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="text-primary shrink-0 ml-2">
                      <Icon name="check" className="w-5 h-5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-2 border-t border-outline-variant">
            <button
              type="button"
              onClick={() => setCurrencyModalOpen(false)}
              className="px-space-md py-1.5 border border-on-surface font-label-md text-label-md uppercase font-bold hover:bg-surface-container-high"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>

      {/* Language Selection Modal */}
      <Modal
        open={languageModalOpen}
        onClose={() => setLanguageModalOpen(false)}
        title="Select Language"
        maxWidth="max-w-md"
      >
        <div className="p-space-lg space-y-space-md">
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Choose your preferred display language for the platform interface and navigation.
          </p>

          <div className="space-y-space-xs">
            {supportedLanguages.map((l) => {
              const isSelected = l.code === language;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLanguage(l.code);
                    setLanguageModalOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-space-sm text-left transition-all border ${
                    isSelected
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-[2px_2px_0px_#005d42]"
                      : "border-outline-variant bg-surface-container-low text-on-surface hover:border-primary/60 hover:bg-surface-container"
                  }`}
                >
                  <div className="flex items-center gap-space-sm">
                    <span className="text-xl" aria-hidden="true">{l.flag}</span>
                    <div>
                      <div className="font-label-md text-label-md">{l.localName}</div>
                      <div className="font-code-xs text-code-xs text-on-surface-variant">{l.name}</div>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="text-primary">
                      <Icon name="check" className="w-5 h-5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-2 border-t border-outline-variant">
            <button
              type="button"
              onClick={() => setLanguageModalOpen(false)}
              className="px-space-md py-1.5 border border-on-surface font-label-md text-label-md uppercase font-bold hover:bg-surface-container-high"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>
    </footer>
  );
}
