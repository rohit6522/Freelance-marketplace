import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../components/ui/Icon";
import SEO from "../components/common/SEO";
import GigCard from "../components/gig/GigCard";
import SkeletonBlocks from "../components/ui/SkeletonBlocks";
import { gigService } from "../services/gigService";
import { useCategories } from "../hooks/useCategories";
import { useAuth } from "../hooks/useAuth";

const CATEGORY_ICONS = {
  "web-development": "code",
  "graphics-design": "palette",
  "writing-translation": "edit_note",
  "digital-marketing": "campaign",
  "video-animation": "videocam",
  "data-ai": "smart_toy",
  "programming-tech": "terminal",
  "business": "business_center",
};

const POPULAR_SEARCHES = [
  "React Website",
  "Logo Design",
  "Figma to Code",
  "Full Stack",
  "Python & AI",
  "Video Editing",
];

const TESTIMONIALS = [
  {
    name: "Priya Sharma",
    role: "Founder at NexaFlow",
    text: "GigCraft's simulated escrow gave our startup total peace of mind. Our React dashboard was delivered 2 days ahead of schedule, with zero payment friction.",
    rating: 5,
  },
  {
    name: "Amit Verma",
    role: "Senior Full-Stack Developer",
    text: "Knowing the client has securely funded the escrow before I write a single line of code is game-changing. Clean milestone flow and instant invoice downloads.",
    rating: 5,
  },
  {
    name: "Rajesh Patel",
    role: "Agency Director",
    text: "Direct real-time chat, custom offers, and clear revision rounds make managing multiple client projects seamless. GigCraft is our go-to talent hub.",
    rating: 5,
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const categories = useCategories();
  const [searchQuery, setSearchQuery] = useState("");
  const [featuredGigs, setFeaturedGigs] = useState([]);
  const [loadingGigs, setLoadingGigs] = useState(true);
  const [howItWorksTab, setHowItWorksTab] = useState("clients"); // 'clients' | 'freelancers'

  useEffect(() => {
    let active = true;
    setLoadingGigs(true);
    gigService
      .list({ limit: 8, sort: "popular" })
      .then((data) => {
        if (active) {
          setFeaturedGigs(data.gigs || []);
        }
      })
      .catch(() => {
        if (active) setFeaturedGigs([]);
      })
      .finally(() => {
        if (active) setLoadingGigs(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      navigate("/explore");
      return;
    }
    navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <div className="w-full">
      <SEO
        title="Find Top Freelancers & Services"
        description="Hire elite freelance talent with Simulated Escrow protection, instant PDF invoices, real-time messaging, and verified seller tiers on GigCraft."
      />

      {/* 1. HERO SECTION */}
      <section className="bg-surface-container-lowest border-b border-outline-variant py-space-xl lg:py-20 relative overflow-hidden">
        {/* Subtle grid accent background */}
        <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none bg-[radial-gradient(#005d42_1px,transparent_1px)] [background-size:16px_16px]" />

        <div className="max-w-7xl mx-auto px-margin-sm lg:px-margin relative z-10">
          <div className="max-w-3xl">
            {/* Escrow badge pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/30 text-primary font-code-sm text-code-sm uppercase tracking-wider font-bold mb-space-md">
              <Icon name="verified_user" className="text-body-sm" />
              <span>Simulated Escrow Protection Guaranteed</span>
            </div>

            <h1 className="font-headline-lg text-headline-lg lg:text-5xl font-black text-on-surface uppercase tracking-tight leading-tight mb-space-sm">
              Find Extraordinary Talent. <br />
              <span className="text-primary">Hire With Zero Risk.</span>
            </h1>

            <p className="font-body-lg text-body-lg text-on-surface-variant mb-space-lg leading-relaxed">
              Connect with vetted developers, designers, and digital experts.
              Clear package pricing, transparent milestone delivery, instant PDF tax invoices, and locked escrow payments.
            </p>

            {/* Hero Search Box */}
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2 mb-space-md">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-secondary">
                  <Icon name="search" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="What service are you looking for today? (e.g. React, Logo, AI...)"
                  className="w-full pl-11 pr-4 py-3 bg-surface-container-low border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface font-body-md text-body-md shadow-[2px_2px_0px_#0b1c30] transition-colors"
                  aria-label="Search services"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-primary text-on-primary font-label-md text-label-md uppercase tracking-wider font-bold border border-primary hover:bg-primary-container shadow-[2px_2px_0px_#0b1c30] transition-all flex items-center justify-center gap-2"
              >
                <span>Search</span>
                <Icon name="arrow_forward" />
              </button>
            </form>

            {/* Popular search tags */}
            <div className="flex flex-wrap items-center gap-space-xs text-on-surface-variant font-body-sm text-body-sm">
              <span className="font-bold text-on-surface">Popular:</span>
              {POPULAR_SEARCHES.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => navigate(`/explore?q=${encodeURIComponent(tag)}`)}
                  className="px-2.5 py-0.5 border border-outline-variant hover:border-primary hover:text-primary bg-surface-container-low font-label-sm text-label-sm uppercase transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. VALUE PROPOSITION PILLARS (Trust Strip) */}
      <section className="bg-surface-container-low border-b border-outline-variant py-space-lg">
        <div className="max-w-7xl mx-auto px-margin-sm lg:px-margin">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
            <div className="flex items-start gap-3 p-space-sm bg-surface-container-lowest border border-outline-variant shadow-[2px_2px_0px_#0b1c30]">
              <div className="p-2 bg-primary/10 text-primary shrink-0">
                <Icon name="shield" className="text-2xl" />
              </div>
              <div>
                <h2 className="font-label-md text-label-md uppercase font-bold text-on-surface">Simulated Escrow</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Money is held safely; released only on your approval.</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-space-sm bg-surface-container-lowest border border-outline-variant shadow-[2px_2px_0px_#0b1c30]">
              <div className="p-2 bg-primary/10 text-primary shrink-0">
                <Icon name="receipt_long" className="text-2xl" />
              </div>
              <div>
                <h2 className="font-label-md text-label-md uppercase font-bold text-on-surface">Instant PDF Invoices</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Download professional receipts & tax invoices with 1 click.</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-space-sm bg-surface-container-lowest border border-outline-variant shadow-[2px_2px_0px_#0b1c30]">
              <div className="p-2 bg-primary/10 text-primary shrink-0">
                <Icon name="forum" className="text-2xl" />
              </div>
              <div>
                <h2 className="font-label-md text-label-md uppercase font-bold text-on-surface">Real-Time Chat</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Live typing, custom offers, and fast file attachments.</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-space-sm bg-surface-container-lowest border border-outline-variant shadow-[2px_2px_0px_#0b1c30]">
              <div className="p-2 bg-primary/10 text-primary shrink-0">
                <Icon name="workspace_premium" className="text-2xl" />
              </div>
              <div>
                <h2 className="font-label-md text-label-md uppercase font-bold text-on-surface">Tiered Sellers</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Rising, Level 2, Pro, and Top Rated seller tiers.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. POPULAR CATEGORIES */}
      <section className="py-space-xl lg:py-16 max-w-7xl mx-auto px-margin-sm lg:px-margin">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-space-sm mb-space-lg">
          <div>
            <span className="font-code-sm text-code-sm text-primary uppercase font-bold tracking-wider">Categories</span>
            <h2 className="font-headline-md text-headline-md text-on-surface uppercase font-black">
              Explore Popular Services
            </h2>
          </div>
          <Link
            to="/explore"
            className="font-label-md text-label-md text-primary hover:text-primary-container font-bold uppercase inline-flex items-center gap-1 group"
          >
            <span>All Categories</span>
            <Icon name="arrow_forward" className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-space-md">
          {categories.map((c) => {
            const iconName = CATEGORY_ICONS[c.slug] || "category";
            return (
              <Link
                key={c._id}
                to={`/explore?category=${c.slug}`}
                className="group p-space-md bg-surface-container-lowest border border-outline-variant hover:border-primary shadow-[2px_2px_0px_#0b1c30] hover:shadow-[4px_4px_0px_#005d42] transition-all flex flex-col justify-between min-h-[130px]"
              >
                <div className="flex items-center justify-between mb-space-sm">
                  <div className="w-10 h-10 bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
                    <Icon name={iconName} className="text-2xl" />
                  </div>
                  <Icon name="north_east" className="text-secondary group-hover:text-primary transition-colors" />
                </div>
                <div>
                  <h3 className="font-label-md text-label-md uppercase font-bold text-on-surface group-hover:text-primary transition-colors">
                    {c.name}
                  </h3>
                  {c.description && (
                    <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-1 mt-0.5">
                      {c.description}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. FEATURED GIGS SHOWCASE */}
      <section className="bg-surface-container-low border-y border-outline-variant py-space-xl lg:py-16">
        <div className="max-w-7xl mx-auto px-margin-sm lg:px-margin">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-space-sm mb-space-lg">
            <div>
              <span className="font-code-sm text-code-sm text-primary uppercase font-bold tracking-wider">Top Rated Talent</span>
              <h2 className="font-headline-md text-headline-md text-on-surface uppercase font-black">
                Featured Marketplace Gigs
              </h2>
            </div>
            <Link
              to="/explore"
              className="px-4 py-2 bg-surface-container-lowest border border-outline-variant hover:border-primary text-on-surface font-label-md text-label-md uppercase font-bold shadow-[2px_2px_0px_#0b1c30] transition-all inline-flex items-center gap-2"
            >
              <span>Explore All Gigs</span>
              <Icon name="arrow_forward" />
            </Link>
          </div>

          {loadingGigs ? (
            <SkeletonBlocks count={4} height="h-72" cols="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" />
          ) : featuredGigs.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
              {featuredGigs.slice(0, 8).map((gig) => (
                <GigCard key={gig._id} gig={gig} />
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-surface-container-lowest border border-outline-variant">
              <p className="text-on-surface-variant font-body-md text-body-md mb-3">No gigs available right now.</p>
              <Link to="/explore" className="text-primary font-bold hover:underline">
                Visit Explore Marketplace
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 5. HOW IT WORKS (Dual perspective: Clients & Freelancers) */}
      <section className="py-space-xl lg:py-20 max-w-7xl mx-auto px-margin-sm lg:px-margin">
        <div className="text-center max-w-2xl mx-auto mb-space-lg">
          <span className="font-code-sm text-code-sm text-primary uppercase font-bold tracking-wider">Workflow</span>
          <h2 className="font-headline-md text-headline-md text-on-surface uppercase font-black mb-space-xs">
            How GigCraft Works
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant">
            A secure 3-step collaboration flow designed to protect both clients and freelancers.
          </p>

          {/* Perspective Toggle Buttons */}
          <div className="inline-flex mt-space-md p-1 bg-surface-container-low border border-outline-variant">
            <button
              type="button"
              onClick={() => setHowItWorksTab("clients")}
              className={`px-4 py-1.5 font-label-sm text-label-sm uppercase font-bold transition-all ${
                howItWorksTab === "clients"
                  ? "bg-primary text-on-primary shadow-[2px_2px_0px_#0b1c30]"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              For Clients (Buyers)
            </button>
            <button
              type="button"
              onClick={() => setHowItWorksTab("freelancers")}
              className={`px-4 py-1.5 font-label-sm text-label-sm uppercase font-bold transition-all ${
                howItWorksTab === "freelancers"
                  ? "bg-primary text-on-primary shadow-[2px_2px_0px_#0b1c30]"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              For Freelancers (Sellers)
            </button>
          </div>
        </div>

        {howItWorksTab === "clients" ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
            <div className="p-space-lg bg-surface-container-lowest border border-outline-variant shadow-[3px_3px_0px_#0b1c30] relative">
              <div className="w-10 h-10 bg-primary text-on-primary font-code-md text-code-md font-bold flex items-center justify-center mb-space-md">
                01
              </div>
              <h3 className="font-label-lg text-label-lg uppercase font-bold text-on-surface mb-2">
                Discover & Compare
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Search verified gigs, compare Basic, Standard, and Premium packages, check portfolios, and chat with freelancers beforehand.
              </p>
            </div>

            <div className="p-space-lg bg-surface-container-lowest border border-outline-variant shadow-[3px_3px_0px_#0b1c30] relative">
              <div className="w-10 h-10 bg-primary text-on-primary font-code-md text-code-md font-bold flex items-center justify-center mb-space-md">
                02
              </div>
              <h3 className="font-label-lg text-label-lg uppercase font-bold text-on-surface mb-2">
                Order with Escrow
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Pay securely into simulated Escrow. The freelancer gets notified to start work immediately, knowing the funds are safe.
              </p>
            </div>

            <div className="p-space-lg bg-surface-container-lowest border border-outline-variant shadow-[3px_3px_0px_#0b1c30] relative">
              <div className="w-10 h-10 bg-primary text-on-primary font-code-md text-code-md font-bold flex items-center justify-center mb-space-md">
                03
              </div>
              <h3 className="font-label-lg text-label-lg uppercase font-bold text-on-surface mb-2">
                Inspect & Release
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Review deliverables, request revisions if required, and release funds when satisfied. Download an official PDF invoice instantly.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
            <div className="p-space-lg bg-surface-container-lowest border border-outline-variant shadow-[3px_3px_0px_#0b1c30] relative">
              <div className="w-10 h-10 bg-primary text-on-primary font-code-md text-code-md font-bold flex items-center justify-center mb-space-md">
                01
              </div>
              <h3 className="font-label-lg text-label-lg uppercase font-bold text-on-surface mb-2">
                Publish Your Gigs
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Showcase your skills with multi-tier pricing, delivery timelines, customizable add-ons, and visual work samples.
              </p>
            </div>

            <div className="p-space-lg bg-surface-container-lowest border border-outline-variant shadow-[3px_3px_0px_#0b1c30] relative">
              <div className="w-10 h-10 bg-primary text-on-primary font-code-md text-code-md font-bold flex items-center justify-center mb-space-md">
                02
              </div>
              <h3 className="font-label-lg text-label-lg uppercase font-bold text-on-surface mb-2">
                Deliver Work Confidently
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Accept incoming orders or send custom offers. Collaborate via live chat knowing client funds are already secured in Escrow.
              </p>
            </div>

            <div className="p-space-lg bg-surface-container-lowest border border-outline-variant shadow-[3px_3px_0px_#0b1c30] relative">
              <div className="w-10 h-10 bg-primary text-on-primary font-code-md text-code-md font-bold flex items-center justify-center mb-space-md">
                03
              </div>
              <h3 className="font-label-lg text-label-lg uppercase font-bold text-on-surface mb-2">
                Get Paid & Build Level
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Funds hit your balance automatically upon client acceptance. Level up to Level 2, Pro, and Top Rated seller status.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 6. SOCIAL PROOF / TESTIMONIALS */}
      <section className="bg-surface-container-low border-y border-outline-variant py-space-xl lg:py-16">
        <div className="max-w-7xl mx-auto px-margin-sm lg:px-margin">
          <div className="text-center max-w-xl mx-auto mb-space-lg">
            <span className="font-code-sm text-code-sm text-primary uppercase font-bold tracking-wider">Testimonials</span>
            <h2 className="font-headline-md text-headline-md text-on-surface uppercase font-black">
              Trusted by Innovators
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
            {TESTIMONIALS.map((t, idx) => (
              <div
                key={idx}
                className="p-space-lg bg-surface-container-lowest border border-outline-variant shadow-[3px_3px_0px_#0b1c30] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-tertiary mb-3">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Icon key={i} name="star" filled className="text-body-md" />
                    ))}
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface mb-space-md italic">
                    "{t.text}"
                  </p>
                </div>
                <div className="border-t border-outline-variant pt-3">
                  <h4 className="font-label-md text-label-md uppercase font-bold text-on-surface">{t.name}</h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. DUAL CALL TO ACTION BANNER */}
      <section className="bg-primary text-on-primary py-space-xl lg:py-16 border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-margin-sm lg:px-margin flex flex-col md:flex-row items-center justify-between gap-space-lg">
          <div className="max-w-xl text-center md:text-left">
            <h2 className="font-headline-lg text-headline-lg lg:text-4xl font-black uppercase tracking-tight mb-space-xs">
              Ready to Bring Your Ideas to Life?
            </h2>
            <p className="font-body-md text-body-md text-on-primary/90">
              Join thousands of businesses hiring top freelancers, or start selling your skills today.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-space-sm shrink-0 w-full sm:w-auto">
            <Link
              to="/explore"
              className="w-full sm:w-auto px-6 py-3 bg-surface-container-lowest text-on-surface font-label-md text-label-md uppercase font-bold shadow-[3px_3px_0px_#0b1c30] hover:bg-surface transition-all text-center"
            >
              Explore Gigs
            </Link>
            <Link
              to={user ? "/dashboard" : "/register"}
              className="w-full sm:w-auto px-6 py-3 bg-primary-container text-on-primary border border-on-primary font-label-md text-label-md uppercase font-bold hover:bg-on-primary hover:text-primary shadow-[3px_3px_0px_#0b1c30] transition-all text-center"
            >
              {user ? (user.role === "freelancer" ? "Go to Seller Dashboard" : "Switch to Selling") : "Become a Seller"}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
