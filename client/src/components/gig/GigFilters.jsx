import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Icon from "../ui/Icon";
import { LEVELS } from "../../utils/format";
import { useCurrency } from "../../contexts/CurrencyContext";
import { useAnimatedPresence } from "../../hooks/useAnimatedPresence";

const box = "w-[18px] h-[18px] border border-on-surface rounded-none";
const labelCls = "flex items-center gap-space-xs cursor-pointer group py-0.5";

const QUICK_RANGES = [
  ["Under ₹1,000", "", "1000"],
  ["₹1,000 - ₹5,000", "1000", "5000"],
  ["₹5,000 - ₹20,000", "5000", "20000"],
  ["₹20,000+", "20000", ""],
];

function Section({ id, title, index, last, isOpen, onToggle, activeBadge, children }) {
  const { mounted, closing, ref } = useAnimatedPresence(isOpen);

  return (
    <div className={last ? "" : "pb-space-sm border-b border-outline-variant"}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`filter-section-${id}`}
        className="w-full flex items-center justify-between py-1.5 text-left group hover:text-primary transition-colors focus:outline-none cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0 pr-2">
          <span className="font-label-md text-label-md uppercase tracking-wider text-on-surface font-bold group-hover:text-primary truncate">
            {title}
          </span>
          {activeBadge && (
            <span className="font-code-xs text-code-xs bg-primary/10 text-primary border border-primary/30 px-1.5 py-0.5 font-bold uppercase shrink-0">
              {activeBadge}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0 text-on-surface-variant group-hover:text-primary">
          <span className="text-outline font-code-sm text-code-sm">[{index}]</span>
          <Icon
            name="expand_more"
            className={`text-[18px] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          />
        </div>
      </button>

      {mounted && (
        <div
          ref={ref}
          id={`filter-section-${id}`}
          data-closing={closing ? "true" : undefined}
          className="ui-accordion"
        >
          <div className="ui-accordion-inner">
            <div className="pt-space-xs pb-1 space-y-space-xs font-body-sm text-body-sm text-on-surface">
              {children}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Radio({ name, checked, onChange, children, count }) {
  return (
    <label className={`${labelCls} justify-between`}>
      <span className="flex items-center gap-space-xs">
        <input type="radio" name={name} checked={checked} onChange={onChange} className={`${box} accent-on-surface`} />
        <span className="group-hover:text-primary">{children}</span>
      </span>
      {count !== undefined && <span className="font-code-sm text-code-sm text-secondary">{count}</span>}
    </label>
  );
}

export default function GigFilters({ categories, applied, activeCount, popularTags = [], onApply, onReset }) {
  const [draft, setDraft] = useState(applied);
  const [tagInput, setTagInput] = useState("");
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const { activeCurrency } = useCurrency();

  // Collapsible section states (Smart Default: Service Type & Budget open by default)
  const [openSections, setOpenSections] = useState(() => ({
    serviceType: true,
    skillsTags: Boolean(applied.tags),
    delivery: Boolean(applied.maxDelivery),
    budget: true,
    sellerTier: Boolean(applied.levels),
    rating: Boolean(applied.minRating),
    experience: Boolean(applied.minExperience),
  }));

  const appliedKey = JSON.stringify(applied);

  // Keep the sidebar in sync when filters change elsewhere (pills, navbar search, back button)
  useEffect(() => {
    setDraft(applied);
    // Auto-open sections if an active filter was added
    setOpenSections((prev) => ({
      ...prev,
      serviceType: prev.serviceType || Boolean(applied.category),
      skillsTags: prev.skillsTags || Boolean(applied.tags),
      delivery: prev.delivery || Boolean(applied.maxDelivery),
      budget: prev.budget || Boolean(applied.minPrice || applied.maxPrice),
      sellerTier: prev.sellerTier || Boolean(applied.levels),
      rating: prev.rating || Boolean(applied.minRating),
      experience: prev.experience || Boolean(applied.minExperience),
    }));
  }, [appliedKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }));

  const toggleSection = (sectionKey) => {
    setOpenSections((prev) => ({ ...prev, [sectionKey]: !prev[sectionKey] }));
  };

  const hasAnyExpanded = Object.values(openSections).some(Boolean);
  const toggleAll = () => {
    const nextVal = !hasAnyExpanded;
    setOpenSections({
      serviceType: nextVal,
      skillsTags: nextVal,
      delivery: nextVal,
      budget: nextVal,
      sellerTier: nextVal,
      rating: nextVal,
      experience: nextVal,
    });
  };

  const levels = draft.levels ? draft.levels.split(",") : [];
  const toggleLevel = (lv) =>
    set("levels", (levels.includes(lv) ? levels.filter((x) => x !== lv) : [...levels, lv]).join(","));

  const selectedTags = draft.tags ? draft.tags.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) : [];
  const toggleTag = (t) => {
    const norm = t.trim().toLowerCase();
    const next = selectedTags.includes(norm)
      ? selectedTags.filter((x) => x !== norm)
      : [...selectedTags, norm];
    set("tags", next.join(","));
  };

  const addCustomTag = (e) => {
    if (e) e.preventDefault();
    if (!tagInput.trim()) return;
    const clean = tagInput.trim().toLowerCase().replace(/^#+/, "");
    if (!selectedTags.includes(clean)) {
      set("tags", [...selectedTags, clean].join(","));
    }
    setTagInput("");
  };

  const submit = (e) => {
    e.preventDefault();
    if (draft.minPrice !== "" && draft.maxPrice !== "" && Number(draft.minPrice) > Number(draft.maxPrice)) {
      toast.error("Minimum budget can't be higher than the maximum");
      return;
    }
    onApply(draft);
  };

  // Active Badges for collapsed sections
  const selectedCategoryName = categories.find((c) => c.slug === draft.category)?.name;
  const deliveryLabelMap = { "1": "≤ 24h", "3": "≤ 3d", "7": "≤ 7d" };
  const budgetBadge =
    draft.minPrice || draft.maxPrice
      ? `${draft.minPrice ? `${activeCurrency.symbol}${draft.minPrice}` : "₹0"} - ${
          draft.maxPrice ? `${activeCurrency.symbol}${draft.maxPrice}` : "Any"
        }`
      : null;

  return (
    <aside className="lg:col-span-3 bg-surface-container-lowest border border-outline-variant p-space-md lg:sticky lg:top-[7.5rem] lg:max-h-[calc(100vh-8.5rem)] flex flex-col">
      {/* Filters Header with Collapse / Unhide controls */}
      <div className="flex items-center justify-between pb-space-sm border-b border-outline-variant mb-space-sm shrink-0">
        <div className="flex items-center gap-space-xs">
          <Icon name="tune" className="text-primary text-body-md" />
          <h2 className="font-headline-sm text-headline-sm uppercase text-on-surface font-bold">Filters</h2>
          {activeCount > 0 && (
            <span className="font-code-sm text-code-sm bg-primary text-on-primary px-1.5 py-0.5 font-bold ml-1">
              {activeCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {/* One-click Hide All / Unhide All toggle */}
          <button
            type="button"
            onClick={toggleAll}
            className="hidden sm:inline-flex items-center gap-1 font-code-xs text-code-xs text-secondary hover:text-primary border border-outline-variant px-2 py-1 uppercase tracking-wider font-semibold hover:border-on-surface hover:bg-surface-container-high transition-colors"
            title={hasAnyExpanded ? "Collapse all sections" : "Expand all sections"}
          >
            <Icon name={hasAnyExpanded ? "unfold_less" : "unfold_more"} className="text-[14px]" />
            <span>{hasAnyExpanded ? "Hide All" : "Unhide All"}</span>
          </button>

          {/* Mobile Collapse/Expand toggle button */}
          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            className="lg:hidden flex items-center gap-1 font-label-sm text-label-sm bg-surface-container-high px-2 py-1 text-on-surface font-bold uppercase border border-outline-variant"
            aria-label={mobileExpanded ? "Hide filter panel" : "Show filter panel"}
          >
            <span>{mobileExpanded ? "Hide" : "Show"}</span>
            <Icon name={mobileExpanded ? "expand_less" : "expand_more"} className="text-[16px]" />
          </button>
        </div>
      </div>

      {/* Filter Form Body: collapsable on mobile, scrollable on desktop */}
      <form
        onSubmit={submit}
        className={`${mobileExpanded ? "flex" : "hidden lg:flex"} flex-col flex-1 overflow-hidden`}
      >
        <div className="flex-1 overflow-y-auto pr-1 space-y-space-sm">
          {/* [01] Service Type */}
          <Section
            id="service-type"
            title="Service Type"
            index="01"
            isOpen={openSections.serviceType}
            onToggle={() => toggleSection("serviceType")}
            activeBadge={selectedCategoryName}
          >
            <Radio name="category" checked={draft.category === ""} onChange={() => set("category", "")}>
              All services
            </Radio>
            {categories.map((c) => (
              <Radio
                key={c._id}
                name="category"
                checked={draft.category === c.slug}
                onChange={() => set("category", c.slug)}
                count={c.gigCount}
              >
                {c.name}
              </Radio>
            ))}
          </Section>

          {/* [02] Skills & Tags */}
          <Section
            id="skills-tags"
            title="Skills & Tags"
            index="02"
            isOpen={openSections.skillsTags}
            onToggle={() => toggleSection("skillsTags")}
            activeBadge={selectedTags.length > 0 ? `${selectedTags.length} active` : null}
          >
            <div className="flex items-center border border-outline bg-surface-container-lowest mb-space-xs">
              <span className="px-2 font-code-sm text-code-sm bg-surface-container-high text-on-surface border-r border-outline font-bold">#</span>
              <input
                type="text"
                placeholder="Add tag filter..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomTag(e);
                  }
                }}
                className="w-full font-code-sm text-code-sm py-1.5 px-2 bg-transparent text-on-surface focus:outline-none"
              />
              {tagInput && (
                <button
                  type="button"
                  onClick={addCustomTag}
                  className="px-2 font-code-sm text-code-sm bg-primary text-on-primary font-bold uppercase hover:bg-primary-container"
                >
                  +
                </button>
              )}
            </div>

            {selectedTags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {selectedTags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 font-code-sm text-code-sm bg-primary text-on-primary px-2 py-0.5 border border-primary font-semibold"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => toggleTag(t)}
                      className="hover:opacity-75 font-bold"
                      aria-label={`Remove ${t}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            {popularTags && popularTags.length > 0 && (
              <div className="flex flex-wrap gap-1 max-h-36 overflow-y-auto pr-1">
                {popularTags.slice(0, 16).map(({ tag, count }) => {
                  const active = selectedTags.includes(tag.toLowerCase());
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`font-code-sm text-code-sm px-2 py-0.5 border transition-colors flex items-center gap-1 ${
                        active
                          ? "bg-primary text-on-primary border-primary font-bold shadow-sm"
                          : "bg-surface-container-low text-on-surface border-outline-variant hover:border-on-surface hover:bg-surface-container-high"
                      }`}
                    >
                      <span>#{tag}</span>
                      {count !== undefined && <span className="text-[10px] opacity-70">({count})</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </Section>

          {/* [03] Delivery Time */}
          <Section
            id="delivery"
            title="Delivery Time"
            index="03"
            isOpen={openSections.delivery}
            onToggle={() => toggleSection("delivery")}
            activeBadge={deliveryLabelMap[draft.maxDelivery] || null}
          >
            {[["", "Anytime"], ["1", "Up to 24 hours (Rush)"], ["3", "Up to 3 days"], ["7", "Up to 7 days"]].map(([v, l]) => (
              <Radio key={v} name="delivery" checked={draft.maxDelivery === v} onChange={() => set("maxDelivery", v)}>
                {l}
              </Radio>
            ))}
          </Section>

          {/* [04] Budget */}
          <Section
            id="budget"
            title={`Budget (${activeCurrency.symbol} ${activeCurrency.code})`}
            index="04"
            isOpen={openSections.budget}
            onToggle={() => toggleSection("budget")}
            activeBadge={budgetBadge}
          >
            <div className="grid grid-cols-2 gap-space-xs mb-space-sm">
              {[["minPrice", "Min"], ["maxPrice", "Max"]].map(([key, label]) => (
                <div key={key}>
                  <label htmlFor={key} className="block font-label-sm text-label-sm text-secondary uppercase mb-1">
                    {label}
                  </label>
                  <div className="flex items-center border border-outline bg-surface-container-lowest">
                    <span className="px-2 font-code-sm text-code-sm bg-surface-container-high text-on-surface border-r border-outline font-bold">
                      {activeCurrency.symbol}
                    </span>
                    <input
                      id={key}
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={draft[key]}
                      onChange={(e) => set(key, e.target.value)}
                      className="w-full font-code-sm text-code-sm py-1.5 px-2 bg-transparent text-on-surface focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-space-xs">
              {QUICK_RANGES.map(([label, min, max]) => {
                const active = draft.minPrice === min && draft.maxPrice === max;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, minPrice: min, maxPrice: max }))}
                    className={`py-1 px-2 text-center font-code-sm text-code-sm border text-on-surface uppercase hover:border-on-surface hover:bg-surface-container-high ${
                      active
                        ? "bg-surface-container-high border-on-surface font-semibold"
                        : "bg-surface-container-low border-outline-variant"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </Section>

          {/* [05] Seller Tier */}
          <Section
            id="seller-tier"
            title="Seller Tier"
            index="05"
            isOpen={openSections.sellerTier}
            onToggle={() => toggleSection("sellerTier")}
            activeBadge={levels.length > 0 ? `${levels.length} selected` : null}
          >
            {Object.entries(LEVELS).map(([key, lv]) => (
              <label key={key} className={labelCls}>
                <input
                  type="checkbox"
                  checked={levels.includes(key)}
                  onChange={() => toggleLevel(key)}
                  className={`${box} accent-primary`}
                />
                <span className="group-hover:text-primary">{lv.label}</span>
              </label>
            ))}
          </Section>

          {/* [06] Review Score */}
          <Section
            id="rating"
            title="Review Score"
            index="06"
            isOpen={openSections.rating}
            onToggle={() => toggleSection("rating")}
            activeBadge={draft.minRating ? `${draft.minRating}★+` : null}
          >
            {[["", "Any rating"], ["4.5", "4.5 & above"], ["4", "4.0 & above"]].map(([v, l]) => (
              <Radio key={v} name="rating" checked={draft.minRating === v} onChange={() => set("minRating", v)}>
                {v ? (
                  <span className="flex items-center">
                    <Icon name="star" filled className="text-[16px] text-tertiary mr-1" />
                    {l}
                  </span>
                ) : (
                  l
                )}
              </Radio>
            ))}
          </Section>

          {/* [07] Seller Experience */}
          <Section
            id="experience"
            title="Seller Experience"
            index="07"
            last
            isOpen={openSections.experience}
            onToggle={() => toggleSection("experience")}
            activeBadge={draft.minExperience ? `${draft.minExperience}y+` : null}
          >
            {[["", "Any experience"], ["2", "2+ years"], ["5", "5+ years"], ["8", "8+ years"]].map(([v, l]) => (
              <Radio key={v} name="experience" checked={draft.minExperience === v} onChange={() => set("minExperience", v)}>
                {l}
              </Radio>
            ))}
          </Section>
        </div>

        {/* Sticky Apply / Reset Action Footer */}
        <div className="pt-space-sm border-t border-outline-variant bg-surface-container-lowest space-y-space-xs mt-space-sm shrink-0">
          <button
            type="submit"
            className="w-full bg-primary text-on-primary font-label-md text-label-md py-2.5 uppercase tracking-wider font-bold border border-primary hover:bg-primary-container shadow-[2px_2px_0px_#0b1c30] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center justify-center gap-1.5"
          >
            <Icon name="check" className="text-[16px]" />
            <span>Apply Filter State</span>
            {activeCount > 0 && (
              <span className="bg-on-primary text-primary px-1.5 py-0.2 text-code-xs font-bold">
                ({activeCount})
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="w-full bg-surface-container-lowest text-on-surface font-label-md text-label-md py-2 uppercase tracking-wider font-bold border border-on-surface hover:bg-surface-container-high transition-colors"
          >
            Reset Parameters
          </button>
        </div>
      </form>
    </aside>
  );
}
