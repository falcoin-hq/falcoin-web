"use client";

import { useStaticSearch } from "fumadocs-core/search/client/orama-static";
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
} from "fumadocs-ui/components/dialog/search";
import type { SharedProps } from "fumadocs-ui/contexts/search";
import { useLocale } from "next-intl";
import type * as React from "react";

import { DOCS_SEARCH_PATH } from "@/features/docs/lib/docs-search-path";

export function DocsSearchDialog({
  open,
  onOpenChange,
  dialogHandle,
}: SharedProps): React.JSX.Element {
  const locale = useLocale();
  const search = useStaticSearch({ from: DOCS_SEARCH_PATH, locale });

  return (
    <SearchDialog
      {...search}
      open={open}
      onOpenChange={onOpenChange}
      {...(dialogHandle ? { dialogHandle } : {})}
    >
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
      </SearchDialogContent>
    </SearchDialog>
  );
}
