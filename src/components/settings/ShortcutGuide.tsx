const shortcuts = [
  ["Cmd/Ctrl + K", "통합 검색 열기"],
  ["/", "통합 검색 열기"],
  ["N", "새 할 일 입력으로 이동"],
  ["J / K", "할 일 포커스 이동"],
  ["X", "포커스된 할 일 완료 토글"],
];

export function ShortcutGuide(): React.ReactNode {
  return (
    <div className="divide-y divide-border-subtle rounded-[12px] bg-bg-subtle px-4">
      {shortcuts.map(([key, label]) => (
        <div className="flex items-center justify-between gap-4 py-3" key={key}>
          <span className="text-sm text-text-primary">{label}</span>
          <kbd className="rounded-[6px] bg-bg-surface px-2 py-1 text-xs font-medium text-text-secondary">
            {key}
          </kbd>
        </div>
      ))}
    </div>
  );
}
