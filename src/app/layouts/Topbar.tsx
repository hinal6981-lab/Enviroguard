interface TopbarProps {
  currentSectionLabel: string
}

export function Topbar({ currentSectionLabel }: TopbarProps) {
  return (
    <div className="flex h-11 items-center border-b border-border-subtle bg-surface/85 px-4 sm:px-6 lg:h-12 lg:px-9">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[13px] text-ink-subtle">
        <span className="hidden sm:inline">Workspace</span>
        <span aria-hidden="true" className="hidden sm:inline">
          /
        </span>
        <strong className="truncate font-semibold text-ink">
          {currentSectionLabel}
        </strong>
      </nav>
    </div>
  )
}
