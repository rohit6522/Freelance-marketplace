import { useState } from "react";
import toast from "react-hot-toast";
import Icon from "./Icon";
import { uploadService } from "../../services/uploadService";

// images: [{ url, publicId }]. The first image is the cover.
export default function ImageUploader({ images, onChange, max = 5, purpose = "gig" }) {
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState("device"); // 'device' | 'url'
  const [urlInput, setUrlInput] = useState("");
  const [addingUrl, setAddingUrl] = useState(false);

  const onFiles = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (!files.length) return;
    const room = max - images.length;
    if (room <= 0) return toast.error(`Maximum ${max} images allowed`);

    setUploading(true);
    let next = [...images];
    try {
      for (const file of files.slice(0, room)) {
        const img = await uploadService.image(file, purpose); // one request per image
        next = [...next, img];
        onChange(next);
      }
      if (files.length > room) toast(`Only ${max} images are allowed. Extra files were skipped.`);
    } catch (err) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const onAddUrl = async (e) => {
    if (e) e.preventDefault();
    const clean = urlInput.trim();
    if (!clean) return toast.error("Please enter an image URL");
    if (!/^https?:\/\//i.test(clean)) {
      return toast.error("URL must start with http:// or https://");
    }
    if (images.length >= max) {
      return toast.error(`Maximum ${max} images allowed`);
    }

    setAddingUrl(true);
    try {
      const img = await uploadService.imageUrl(clean, purpose);
      onChange([...images, img]);
      setUrlInput("");
      toast.success("Image added from URL");
    } catch (err) {
      toast.error(err.message || "Failed to load image from URL");
    } finally {
      setAddingUrl(false);
    }
  };

  const remove = (i) => onChange(images.filter((_, idx) => idx !== i));
  const makeCover = (i) => onChange([images[i], ...images.filter((_, idx) => idx !== i)]);

  const isFull = images.length >= max;
  const isBusy = uploading || addingUrl;

  return (
    <div className="space-y-space-sm">
      {/* Uploaded images grid */}
      {images.length > 0 && (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-space-sm mb-space-sm">
          {images.map((img, i) => (
            <li
              key={img.publicId || img.url || i}
              className="relative bg-surface-container-low border border-outline-variant shadow-sm group overflow-hidden"
            >
              <img
                src={img.url}
                alt={`Gallery ${i + 1}`}
                className="w-full h-28 object-cover transition-transform group-hover:scale-105"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 24 24'%3E%3Cpath fill='%23888' d='M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z'/%3E%3C/svg%3E";
                }}
              />
              {i === 0 && (
                <span className="absolute top-1 left-1 bg-primary text-on-primary font-label-sm text-label-sm px-1.5 py-0.2 font-bold uppercase tracking-wider shadow">
                  Cover
                </span>
              )}
              <div className="flex items-center justify-between p-1 bg-surface-container-lowest border-t border-outline-variant">
                {i > 0 ? (
                  <button
                    type="button"
                    onClick={() => makeCover(i)}
                    className="font-label-sm text-label-sm uppercase font-bold text-primary hover:underline"
                  >
                    Make cover
                  </button>
                ) : (
                  <span className="text-outline text-xs uppercase font-code-sm">Primary</span>
                )}
                <button
                  type="button"
                  onClick={() => remove(i)}
                  aria-label={`Remove image ${i + 1}`}
                  className="p-1 hover:text-error text-on-surface-variant transition-colors"
                >
                  <Icon name="delete" className="text-body-md" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Tabs: Upload Device vs URL Link */}
      <div className="border border-outline-variant bg-surface-container-low p-space-sm space-y-space-sm">
        <div className="flex items-center justify-between gap-space-sm flex-wrap">
          <div className="inline-flex bg-surface-container border border-outline-variant p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab("device")}
              className={`px-3 py-1 font-label-sm text-label-sm uppercase font-bold flex items-center gap-1.5 transition-all ${
                activeTab === "device"
                  ? "bg-primary text-on-primary shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Icon name="upload_file" className="text-body-sm" />
              <span>Upload from Device</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("url")}
              className={`px-3 py-1 font-label-sm text-label-sm uppercase font-bold flex items-center gap-1.5 transition-all ${
                activeTab === "url"
                  ? "bg-primary text-on-primary shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Icon name="link" className="text-body-sm" />
              <span>Paste Image URL</span>
            </button>
          </div>

          <span className="font-code-sm text-code-sm text-on-surface-variant">
            {images.length}/{max} images // JPG, PNG, WebP
          </span>
        </div>

        {/* Tab 1: Device File Picker */}
        {activeTab === "device" && (
          <div className="flex items-center gap-space-sm flex-wrap pt-1">
            <label
              className={`inline-flex items-center gap-1.5 px-space-md py-2 border border-on-surface font-label-sm text-label-sm uppercase font-bold transition-all shadow-[2px_2px_0px_#0b1c30] ${
                isFull || isBusy
                  ? "opacity-50 cursor-not-allowed bg-surface-container-high"
                  : "cursor-pointer bg-surface-container-lowest hover:bg-surface-container-high"
              }`}
            >
              <Icon
                name={uploading ? "sync" : "add_photo_alternate"}
                className={`text-base ${uploading ? "animate-spin text-primary" : ""}`}
              />
              {uploading ? "Uploading file..." : "Browse & Add Images"}
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.webp"
                className="sr-only"
                onChange={onFiles}
                disabled={isBusy || isFull}
              />
            </label>
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Select one or multiple files from your computer or phone (max 5 MB each).
            </span>
          </div>
        )}

        {/* Tab 2: Remote Image URL Input */}
        {activeTab === "url" && (
          <form onSubmit={onAddUrl} className="flex flex-col sm:flex-row gap-2 pt-1">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-secondary">
                <Icon name="link" className="text-body-sm" />
              </span>
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://images.unsplash.com/... or any direct image URL"
                disabled={isBusy || isFull}
                className="w-full pl-9 pr-3 py-2 bg-surface-container-lowest border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface font-body-sm text-body-sm shadow-sm disabled:opacity-50"
              />
            </div>
            <button
              type="submit"
              disabled={isBusy || isFull || !urlInput.trim()}
              className="px-4 py-2 bg-primary text-on-primary font-label-sm text-label-sm uppercase font-bold border border-primary hover:bg-primary-container shadow-[2px_2px_0px_#0b1c30] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              {addingUrl ? (
                <>
                  <Icon name="sync" className="animate-spin text-body-sm" />
                  <span>Fetching...</span>
                </>
              ) : (
                <>
                  <Icon name="add_link" className="text-body-sm" />
                  <span>Add Image URL</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
