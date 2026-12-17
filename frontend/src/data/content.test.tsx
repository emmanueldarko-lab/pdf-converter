import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BLOG_POSTS } from "../data/blog";
import { CONVERT_TOOLS, PDF_TOOLS, TOOLS, TOOL_BY_SLUG } from "../data/tools";
import { Logo } from "../components/common/Logo";
import { formatBytes, formatPrice } from "../utils/format";

describe("tool catalogue", () => {
  it("contains exactly 12 tools with the expected routes", () => {
    expect(TOOLS).toHaveLength(12);
    const slugs = TOOLS.map((tool) => tool.slug);
    expect(new Set(slugs).size).toBe(12);
    expect(slugs).toEqual(
      expect.arrayContaining([
        "pdf-to-word",
        "pdf-to-powerpoint",
        "word-to-pdf",
        "powerpoint-to-pdf",
        "pdf-to-jpg",
        "jpg-to-pdf",
        "merge-pdf",
        "split-pdf",
        "compress-pdf",
        "rotate-pdf",
        "protect-pdf",
        "extract-pdf-pages",
      ]),
    );
    expect(CONVERT_TOOLS).toHaveLength(6);
    expect(PDF_TOOLS).toHaveLength(6);
  });

  it("has unique SEO titles, H1 headings and meta descriptions", () => {
    for (const key of ["seoTitle", "h1", "seoDescription"] as const) {
      const values = TOOLS.map((tool) => tool[key]);
      expect(new Set(values).size, `duplicate values in ${key}`).toBe(12);
      expect(values.every((value) => value.trim().length > 10)).toBe(true);
    }
    expect(new Set(TOOLS.map((tool) => tool.name)).size).toBe(12);
    for (const tool of TOOLS) {
      expect(tool.name.trim().length).toBeGreaterThan(3);
      expect(tool.seoTitle.length).toBeLessThanOrEqual(70);
      expect(tool.seoDescription.length).toBeLessThanOrEqual(170);
      expect(tool.seoDescription.length).toBeGreaterThanOrEqual(80);
      expect(tool.faqs.length).toBeGreaterThanOrEqual(3);
      expect(tool.steps.length).toBe(3);
      expect(tool.sections.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("links only to existing related tools and guides", () => {
    for (const tool of TOOLS) {
      for (const related of tool.related) expect(TOOL_BY_SLUG[related], related).toBeDefined();
      for (const blog of tool.blogSlugs) expect(BLOG_POSTS.some((post) => post.slug === blog), blog).toBe(true);
    }
  });

  it("requires sensible minimum file counts", () => {
    expect(TOOL_BY_SLUG["merge-pdf"].minFiles).toBe(2);
    expect(TOOL_BY_SLUG["jpg-to-pdf"].multiple).toBe(true);
    expect(TOOL_BY_SLUG["protect-pdf"].confirmPassword).toBe(true);
    expect(TOOL_BY_SLUG["extract-pdf-pages"].fields.find((field) => field.key === "pages")?.required).toBe(true);
  });
});

describe("blog library", () => {
  it("contains 10 original guides with unique slugs and valid tool links", () => {
    expect(BLOG_POSTS).toHaveLength(10);
    expect(new Set(BLOG_POSTS.map((post) => post.slug)).size).toBe(10);
    for (const post of BLOG_POSTS) {
      expect(TOOL_BY_SLUG[post.toolSlug], post.toolSlug).toBeDefined();
      expect(post.description.length, post.slug).toBeGreaterThan(80);
      expect(post.sections.length, post.slug).toBeGreaterThanOrEqual(4);
      const paragraphs = post.sections.flatMap((section) => section.paragraphs ?? []).join(" ");
      const supporting = post.sections
        .flatMap((section) => [...(section.bullets ?? []), ...(section.steps ?? [])])
        .join(" ");
      expect(paragraphs.length, `${post.slug} prose`).toBeGreaterThan(650);
      expect(paragraphs.length + supporting.length, `${post.slug} total`).toBeGreaterThan(1100);
    }
  });
});

describe("formatting helpers", () => {
  it("formats byte sizes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(25 * 1024 * 1024)).toBe("25 MB");
  });

  it("formats prices", () => {
    expect(formatPrice(0)).toBe("Free");
    expect(formatPrice(900)).toBe("$9");
    expect(formatPrice(1250)).toBe("$12.50");
  });
});

describe("Logo", () => {
  it("renders the brand and tagline", () => {
    render(
      <MemoryRouter>
        <Logo showTagline />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText("PDF Master home")).toBeTruthy();
    expect(screen.getByText("Master Your Documents.")).toBeTruthy();
  });
});
