import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/layouts/docs/page";
import defaultMdxComponents, { createRelativeLink } from "fumadocs-ui/mdx";
import type * as React from "react";

import type { DocsPage as DocsPageData } from "@/features/docs/lib/docs-route";
import { source } from "@/features/docs/lib/source";

export type DocsArticleProps = { page: DocsPageData };

export async function DocsArticle({
  page,
}: DocsArticleProps): Promise<React.JSX.Element> {
  const { body: Body, toc } = await page.data.load();

  return (
    <DocsPage toc={toc}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <Body
          components={{
            ...defaultMdxComponents,
            a: createRelativeLink(source, page),
          }}
        />
      </DocsBody>
    </DocsPage>
  );
}
