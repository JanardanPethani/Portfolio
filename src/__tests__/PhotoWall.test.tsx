// Tests for the photo page: grid fallback, wall mode, photo details and keyboard control.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { photoNote, photos } from "@/lib/photos-data";
import { setupMatchMedia } from "./helpers/test-utils";

// Stand-in for the Three.js scene, which needs a real GPU.
const scene = vi.hoisted(() => ({
  open: vi.fn(),
  focus: vi.fn(),
  turn: vi.fn(),
  dispose: vi.fn(),
}));
const createPhotoWall = vi.hoisted(() => vi.fn());
vi.mock("@/components/PhotoWall/scene", () => ({ createPhotoWall }));

// Loads a fresh copy of the page, because WebGL support is detected only once.
async function renderPage(webgl: boolean) {
  vi.resetModules();
  HTMLCanvasElement.prototype.getContext = vi.fn(() =>
    webgl ? { getExtension: () => null } : null
  ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  const { default: PhotoWall } = await import("@/components/PhotoWall/PhotoWall");
  return render(<PhotoWall />);
}

describe("photo page", () => {
  beforeEach(() => {
    setupMatchMedia();
    vi.clearAllMocks();
    createPhotoWall.mockReturnValue(scene);
  });
  afterEach(cleanup);

  it("shows every photo in a grid when WebGL is missing", async () => {
    await renderPage(false);
    photos.forEach((photo) => {
      const image = screen.getByAltText(photo.alt);
      expect(image.closest("a")?.getAttribute("href")).toBe(photo.link);
    });
    expect(screen.queryByTestId("photo-wall-canvas")).toBeNull();
    expect(createPhotoWall).not.toHaveBeenCalled();
  });

  it.each([true, false])("says why the photos were taken, with WebGL %s", async (webgl) => {
    await renderPage(webgl);
    expect(screen.getByText(photoNote.join(" "))).toBeTruthy();
  });

  it("opens, steps through and closes photos, returning focus", async () => {
    await renderPage(true);
    await waitFor(() => expect(createPhotoWall).toHaveBeenCalled());
    const first = screen.getByRole("button", { name: new RegExp(photos[0].alt) });
    first.focus();
    fireEvent.click(first);
    expect(scene.open).toHaveBeenLastCalledWith(0);
    expect(document.activeElement).toBe(screen.getByRole("dialog"));

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(scene.open).toHaveBeenLastCalledWith(photos.length - 1);
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(scene.open).toHaveBeenLastCalledWith(0);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(scene.open).toHaveBeenLastCalledWith(null);
    expect(document.activeElement).toBe(first);
  });

  it("turns the wall with the arrow keys and disposes it for the grid", async () => {
    await renderPage(true);
    await waitFor(() => expect(createPhotoWall).toHaveBeenCalled());
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(scene.turn).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByRole("button", { name: "Grid view" }));
    expect(scene.dispose).toHaveBeenCalled();
    expect(screen.getByAltText(photos[0].alt)).toBeTruthy();
  });

  it("moves between photos with the arrow keys from a single tab stop", async () => {
    await renderPage(true);
    await waitFor(() => expect(createPhotoWall).toHaveBeenCalled());
    const buttons = [...screen.getByRole("list").querySelectorAll("button")];
    buttons[0].focus();
    fireEvent.keyDown(buttons[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[1]);
    fireEvent.keyDown(buttons[1], { key: "Home" });
    fireEvent.keyDown(buttons[0], { key: "ArrowLeft" });
    expect(document.activeElement).toBe(buttons[photos.length - 1]);
    expect(buttons.filter((button) => button.tabIndex === 0)).toHaveLength(1);
    expect(scene.turn).not.toHaveBeenCalled();
  });

  it("falls back to the grid when the scene cannot start", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    createPhotoWall.mockImplementation(() => {
      throw new Error("no GPU");
    });
    await renderPage(true);
    expect(await screen.findByAltText(photos[0].alt)).toBeTruthy();
  });
});
