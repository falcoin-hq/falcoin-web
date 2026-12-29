import type * as React from "react";

import {
  DocsRoutePage,
  type DocsRoutePageProps,
} from "@/features/docs/components/docs-route-page";

export { generateMetadata, generateStaticParams } from "./route-config";

export default function DocsRoute({
  params,
}: DocsRoutePageProps): React.JSX.Element {
  return <DocsRoutePage params={params} />;
}
