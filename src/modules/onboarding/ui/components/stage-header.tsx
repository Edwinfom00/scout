type StageHeaderProps = {
  eyebrow: string
  title: string
  description: React.ReactNode
}

export function StageHeader({ eyebrow, title, description }: StageHeaderProps) {
  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
        {eyebrow}
      </p>
      <h1 tabIndex={-1} className="text-3xl outline-none leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
        {title}
      </h1>
      <p className="text-base text-pretty text-muted-foreground">{description}</p>
    </div>
  )
}
