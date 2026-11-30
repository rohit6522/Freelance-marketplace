import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ImageUploader from "./ImageUploader";
import { uploadService } from "../../services/uploadService";

vi.mock("../../services/uploadService", () => ({
  uploadService: {
    image: vi.fn(),
    imageUrl: vi.fn(),
  },
}));

describe("ImageUploader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders gallery with existing images and cover tag", () => {
    const images = [
      { url: "https://example.com/cover.jpg", publicId: "cover-1" },
      { url: "https://example.com/pic2.jpg", publicId: "pic-2" },
    ];
    const onChange = vi.fn();

    render(<ImageUploader images={images} onChange={onChange} max={5} purpose="gig" />);

    expect(screen.getByText("Cover")).toBeInTheDocument();
    expect(screen.getByText("Make cover")).toBeInTheDocument();
    expect(screen.getByText("2/5 images // JPG, PNG, WebP")).toBeInTheDocument();
  });

  it("switches to Paste Image URL tab and allows adding an image via URL", async () => {
    const user = userEvent.setup();
    const images = [];
    const onChange = vi.fn();
    uploadService.imageUrl.mockResolvedValueOnce({
      url: "https://images.unsplash.com/sample.jpg",
      publicId: "sample-id",
    });

    render(<ImageUploader images={images} onChange={onChange} max={5} purpose="gig" />);

    // Click Paste Image URL tab
    const urlTabBtn = screen.getByRole("button", { name: /paste image url/i });
    await user.click(urlTabBtn);

    // Enter URL into input
    const input = screen.getByPlaceholderText(/or any direct image URL/i);
    await user.type(input, "https://images.unsplash.com/sample.jpg");

    // Click Add Image URL button
    const addBtn = screen.getByRole("button", { name: /add image url/i });
    await user.click(addBtn);

    expect(uploadService.imageUrl).toHaveBeenCalledWith(
      "https://images.unsplash.com/sample.jpg",
      "gig"
    );
    expect(onChange).toHaveBeenCalledWith([
      { url: "https://images.unsplash.com/sample.jpg", publicId: "sample-id" },
    ]);
  });
});
