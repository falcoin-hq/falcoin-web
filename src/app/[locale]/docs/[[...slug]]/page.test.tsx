import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import DocsRoute, {
  generateMetadata,
  generateStaticParams,
} from "@/app/[locale]/docs/[[...slug]]/page";
import * as routeConfig from "@/app/[locale]/docs/[[...slug]]/route-config";

vi.mock("@/app/[locale]/docs/[[...slug]]/route-config", () => ({
  generateMetadata: vi.fn(),
  generateStaticParams: vi.fn(),
}));
vi.mock("@/features/docs/components/docs-route-page", () => ({
  DocsRoutePage: () => <p>a documentation page</p>,
}));

describe("the documentation route", () => {
  it("renders the documentation page of its params", () => {
    render(<DocsRoute params={Promise.resolve({ locale: "en", slug: [] })} />);

    expect(screen.getByText("a documentation page")).toBeInTheDocument();
  });

  it("takes its static params and metadata from the documentation", () => {
    expect(generateStaticParams).toBe(routeConfig.generateStaticParams);
    expect(generateMetadata).toBe(routeConfig.generateMetadata);
  });
});
