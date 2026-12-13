import type { ReactNode } from "react";
import { resultCard, resultPane, resultPaneTitle } from "./result-ui";

/** Khung xem bài có tiêu đề. `scroll` cho phép cuộn riêng trên màn rộng (như ResultLR). */
export default function ResultPane({ title, label, scroll = false, aside, children, className = "" }: {
  title: string;
  label?: string;
  scroll?: boolean;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-label={label ?? title} className={(scroll ? resultPane : resultCard + " overflow-hidden") + " " + className}>
      {aside ? (
        <div className="flex flex-none flex-wrap items-center gap-2.5 [padding-right:24px]">
          <h2 className={"m-0 flex-1 " + resultPaneTitle}>{title}</h2>
          {aside}
        </div>
      ) : (
        <h2 className={"m-0 " + resultPaneTitle}>{title}</h2>
      )}
      {children}
    </section>
  );
}
