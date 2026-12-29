import { Dialog } from "@base-ui/react/dialog";
import { render, screen } from "@testing-library/react";
import { RootProvider } from "fumadocs-ui/provider/next";
import { describe, expect, it, vi } from "vitest";

import { DocsSearchDialog } from "@/features/docs/components/docs-search-dialog";

const useStaticSearch = vi.fn<(options: unknown) => object>(() => ({
  search: "alias",
  onSearchChange: vi.fn(),
  isLoading: false,
}));

vi.mock(
  "next/navigation",
  async () => (await import("@/test/navigation")).navigationModule,
);
vi.mock("fumadocs-core/search/client/orama-static", () => ({
  useStaticSearch: (options: unknown) => useStaticSearch(options),
}));

vi.stubGlobal(
  "ResizeObserver",
  class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  },
);

function renderInDocs(ui: React.ReactElement): void {
  render(
    <RootProvider theme={{ enabled: false }} search={{ enabled: false }}>
      {ui}
    </RootProvider>,
  );
}

describe("the search of the documentation", () => {
  it("searches the index exported at build time, in the reader's language", () => {
    renderInDocs(<DocsSearchDialog open onOpenChange={vi.fn()} />);

    expect(useStaticSearch).toHaveBeenCalledWith({
      from: "/docs-search",
      locale: "en",
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByDisplayValue("alias")).toBeInTheDocument();
  });

  it("opens in the dialog it is handed", () => {
    renderInDocs(
      <DocsSearchDialog
        open={false}
        onOpenChange={vi.fn()}
        dialogHandle={Dialog.createHandle()}
      />,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
