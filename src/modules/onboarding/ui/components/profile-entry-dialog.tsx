"use client"

import { ChevronRightIcon, Maximize2Icon, Minimize2Icon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"

type ProfileEntryDialogProps = {
  open: boolean
  title: string
  description: string
  titleFieldId: string
  isExpanded: boolean
  onToggleExpanded: () => void
  onRequestClose: () => void
  isNew: boolean
  isConfirmOpen: boolean
  onConfirmOpenChange: (open: boolean) => void
  onSaveDraft: () => void
  onDiscard: () => void
  busy: boolean
  breadcrumb?: string
  children: React.ReactNode
}

export function ProfileEntryDialog({
  open,
  title,
  description,
  titleFieldId,
  isExpanded,
  onToggleExpanded,
  onRequestClose,
  isNew,
  isConfirmOpen,
  onConfirmOpenChange,
  onSaveDraft,
  onDiscard,
  busy,
  breadcrumb,
  children,
}: ProfileEntryDialogProps) {
  const t = useTranslations("onboarding.profile.dialog")
  const isMobile = useIsMobile()

  const changeOpen = (next: boolean) => {
    if (next || busy) return
    onRequestClose()
  }

  const focusTitle = () => document.getElementById(titleFieldId)

  const titleContent = (
    <>
      <span className="text-muted-foreground">{breadcrumb ?? t("breadcrumb")}</span>
      <ChevronRightIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{title}</span>
    </>
  )

  const closeButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className="rounded-md text-muted-foreground max-sm:size-9"
      aria-label={t("close")}
      disabled={busy}
      onClick={onRequestClose}
    >
      <XIcon />
    </Button>
  )

  return (
    <>
      {isMobile ? (
        <Drawer open={open} onOpenChange={changeOpen} showSwipeHandle>
          <DrawerContent
            initialFocus={focusTitle}
            className="h-[calc(100dvh-2.5rem)] max-h-[calc(100dvh-2.5rem)] bg-background"
          >
            <div className="flex shrink-0 items-center gap-2 px-4 pt-1 pb-2">
              <DrawerTitle className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px] font-medium">
                {titleContent}
              </DrawerTitle>
              <DrawerDescription className="sr-only">{description}</DrawerDescription>
              {closeButton}
            </div>
            {children}
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={open} onOpenChange={changeOpen}>
          <DialogContent
            showCloseButton={false}
            initialFocus={focusTitle}
            className={cn(
              "flex flex-col gap-0 overflow-hidden rounded-md p-0 transition-[max-width,height] duration-200",
              isExpanded ? "h-[88svh] sm:max-w-4xl" : "top-[12%] max-h-[80svh] translate-y-0 sm:max-w-2xl",
            )}
          >
            <DialogHeader className="flex-row items-center gap-2 px-4 pt-4 pb-2">
              <DialogTitle className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium">
                {titleContent}
              </DialogTitle>
              <DialogDescription className="sr-only">{description}</DialogDescription>
              <div className="ml-auto flex items-center gap-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="rounded-md text-muted-foreground"
                  aria-label={isExpanded ? t("collapse") : t("expand")}
                  aria-pressed={isExpanded}
                  onClick={onToggleExpanded}
                >
                  {isExpanded ? <Minimize2Icon /> : <Maximize2Icon />}
                </Button>
                {closeButton}
              </div>
            </DialogHeader>
            {children}
          </DialogContent>
        </Dialog>
      )}
      <AlertDialog open={isConfirmOpen} onOpenChange={onConfirmOpenChange}>
        <AlertDialogContent className="rounded-md">
          <AlertDialogHeader>
            <AlertDialogTitle>{isNew ? t("draftPromptTitle") : t("discardPromptTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {isNew ? t("draftPromptDescription") : t("discardPromptDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="rounded-b-md">
            <AlertDialogAction variant="outline" className="rounded-md" onClick={onDiscard}>
              {t("discard")}
            </AlertDialogAction>
            {isNew ? (
              <AlertDialogAction className="rounded-md" onClick={onSaveDraft}>
                {t("saveDraft")}
              </AlertDialogAction>
            ) : (
              <AlertDialogAction className="rounded-md" onClick={() => onConfirmOpenChange(false)}>
                {t("keepEditing")}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
