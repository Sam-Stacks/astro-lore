import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LoadingChapter } from "@/components/LoadingChapter";

describe("LoadingChapter", () => {
  it("shows a visible staged loading message without waiting on a blank screen", () => {
    const html = renderToStaticMarkup(<LoadingChapter />);

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("lumen-loading-card");
    expect(html).toContain("lumen-chrome-text");
    expect(html).toContain("Building your chart");
    expect(html).toContain("Calculating your chart");
    expect(html).not.toContain("Writing your chapter");
  });
});
