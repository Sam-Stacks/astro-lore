import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { BirthForm } from "@/components/BirthForm";

describe("BirthForm", () => {
  it("opens with softer birth-sky language and avoids output-system labels", () => {
    const html = renderToStaticMarkup(<BirthForm onSubmit={() => undefined} />);

    expect(html).toContain("Start with your birth sky");
    expect(html).toContain("Name, date, time, and place — just enough to build your chart.");
    expect(html).toContain(">Name</label>");
    expect(html).toContain(">Birth date</label>");
    expect(html).toContain(">Birth time</label>");
    expect(html).toContain(">Birth city</label>");
    expect(html).toContain(">Language</label>");
    expect(html).not.toContain("Enter your birth details");
    expect(html).not.toContain("Birth city / place");
    expect(html).not.toContain("Output language");
  });

  it("keeps unknown birth time as a full-width checkbox row with helper copy", () => {
    const html = renderToStaticMarkup(<BirthForm onSubmit={() => undefined} />);

    expect(html).toContain('data-birth-time-unknown-row="true"');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain("I don&#x27;t know my birth time");
    expect(html).toContain("Birth time helps calculate Rising and houses.");
  });
});
