"use client"

import { ChevronRightIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import { usePanelState, type OpportunitiesPanel } from "@/modules/matching/ui/components/opportunities-workspace"

type WorkspacePanelDialogProps = {
  panel: OpportunitiesPanel
  title: string
  description: string
  icon: React.ReactNode
  footer?: React.ReactNode
  className?: string
  children: React.ReactNode
}

function PanelHeader({ title, description, icon, onClose, mobile }: { title: string; description: string; icon: React.ReactNode; onClose: () => void; mobile: boolean }) {
  const t = useTranslations("matching.workspace")
  const Title = mobile ? DrawerTitle : DialogTitle
  const Description = mobile ? DrawerDescription : DialogDescription

  return (
    <div className={cn("flex shrink-0 flex-col gap-3 px-5 max-sm:px-4", mobile ? "pt-1 pb-3" : "pt-4 pb-3")}>
      <div className="flex items-center gap-1.5 text-[13px] font-medium">
        <span className="text-muted-foreground">{t("breadcrumb")}</span>
        <ChevronRightIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="truncate text-foreground">{title}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="ml-auto rounded-md text-muted-foreground max-sm:size-9"
          aria-label={t("close")}
          onClick={onClose}
        >
          <XIcon aria-hidden />
        </Button>
      </div>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand [&_svg]:size-5" aria-hidden>
          {icon}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <Title className="text-lg leading-tight font-semibold text-foreground">{title}</Title>
          <Description className="text-xs text-muted-foreground">{description}</Description>
        </div>
      </div>
    </div>
  )
}

export function WorkspacePanelDialog({ panel, title, description, icon, footer, className, children }: WorkspacePanelDialogProps) {
  const { open, onOpenChange } = usePanelState(panel)
  const isMobile = useIsMobile()
  const close = () => onOpenChange(false)
  const body = <div className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pt-1 pb-5 scrollbar-none max-sm:px-4 [&::-webkit-scrollbar]:hidden", className)}>{children}</div>
  const footerBar = footer ? (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-t px-4 py-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">{footer}</div>
  ) : null

  if (isMobile)
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent className="h-[calc(100dvh-2.5rem)] max-h-[calc(100dvh-2.5rem)] bg-background">
          <PanelHeader title={title} description={description} icon={icon} onClose={close} mobile />
          {body}
          {footerBar}
        </DrawerContent>
      </Drawer>
    )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="top-[10%] flex max-h-[82svh] translate-y-0 flex-col gap-0 overflow-hidden rounded-md p-0 sm:max-w-xl">
        <PanelHeader title={title} description={description} icon={icon} onClose={close} mobile={false} />
        {body}
        {footerBar}
      </DialogContent>
    </Dialog>
  )
}
