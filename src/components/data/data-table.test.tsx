import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DataTable, SortableHead } from "@/components/data/data-table";
import { TableCell, TableRow } from "@/components/ui/table";

function renderTable(props: Partial<React.ComponentProps<typeof DataTable>>) {
  return render(
    <DataTable
      headers={<th>Name</th>}
      columnCount={2}
      loading={false}
      error={null}
      isEmpty={false}
      emptyMessage="Nothing yet."
      {...props}
    >
      <TableRow>
        <TableCell>Row content</TableCell>
      </TableRow>
    </DataTable>,
  );
}

describe("DataTable", () => {
  it("shows skeleton rows while loading", () => {
    const { container } = renderTable({ loading: true });
    expect(container.querySelectorAll("tbody tr")).toHaveLength(4);
    expect(container.querySelectorAll("tbody td")).toHaveLength(8);
    expect(screen.queryByText("Row content")).not.toBeInTheDocument();
  });

  it("shows the error across every column", () => {
    renderTable({ error: { code: "42501" } });
    const cell = screen.getByText("Your account does not allow this action.");
    expect(cell).toHaveAttribute("colspan", "2");
  });

  it("says when there is nothing to show", () => {
    renderTable({ isEmpty: true });
    expect(screen.getByText("Nothing yet.")).toBeInTheDocument();
    expect(screen.queryByText("Row content")).not.toBeInTheDocument();
  });

  it("shows its rows otherwise", () => {
    renderTable({});
    expect(screen.getByText("Row content")).toBeInTheDocument();
  });
});

describe("SortableHead", () => {
  function renderHead(sort: {
    key: "name" | "date";
    direction: "asc" | "desc";
  }) {
    const onToggle = vi.fn();
    render(
      <table>
        <thead>
          <tr>
            <SortableHead
              label="Name"
              sortKey="name"
              sort={sort}
              onToggle={onToggle}
            />
          </tr>
        </thead>
      </table>,
    );
    return onToggle;
  }

  it("announces the direction of the active column", () => {
    renderHead({ key: "name", direction: "asc" });
    expect(screen.getByRole("columnheader")).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
  });

  it("announces a descending sort", () => {
    renderHead({ key: "name", direction: "desc" });
    expect(screen.getByRole("columnheader")).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });

  it("is unsorted when another column leads, and asks to sort on click", async () => {
    const onToggle = renderHead({ key: "date", direction: "asc" });
    const header = screen.getByRole("columnheader");
    expect(header).toHaveAttribute("aria-sort", "none");

    await userEvent.click(within(header).getByRole("button", { name: "Name" }));
    expect(onToggle).toHaveBeenCalledWith("name");
  });
});
