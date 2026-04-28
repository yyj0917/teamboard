import { LinkIcon } from "lucide-react";
import { AddLinkDialog } from "@/components/features/quick-links/AddLinkDialog";
import { QuickLinkRow } from "@/components/features/quick-links/QuickLinkRow";
import { EmptyState } from "@/components/ui/EmptyState";
import type { QuickLink } from "@/db/schema";

type QuickLinkListProps = {
  links: QuickLink[];
  showShareOption?: boolean;
};

export function QuickLinkList({
  links,
  showShareOption = false,
}: QuickLinkListProps): React.ReactNode {
  return (
    <section className="rounded-panel bg-bg-surface p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-[10px] bg-lavender-bg text-lavender-accent">
            <LinkIcon className="size-[18px]" aria-hidden="true" />
          </span>
          <h2 className="text-base font-semibold leading-6">빠른 실행</h2>
        </div>
        <AddLinkDialog showShareOption={showShareOption} />
      </div>
      {links.length === 0 ? (
        <EmptyState
          icon={<LinkIcon className="size-6" aria-hidden="true" />}
          title="자주 쓰는 사이트를 추가하세요"
          description="캘린더, 노션, 피그마 링크를 한곳에 모을 수 있습니다."
          className="min-h-[180px]"
        />
      ) : (
        <div className="mt-4 space-y-1">
          {links.map((link) => (
            <QuickLinkRow key={link.id} link={link} />
          ))}
        </div>
      )}
    </section>
  );
}
