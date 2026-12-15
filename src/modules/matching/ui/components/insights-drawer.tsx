"use client"

import { useState } from "react"
import { ChartNoAxesColumnIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"

export function InsightsDrawer({ children }: { children: React.ReactNode }) {
  const t = useTranslations("matching.insights")
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-7 rounded-md text-xs text-muted-foreground lg:hidden"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <ChartNoAxesColumnIcon data-icon="inline-start" aria-hidden />
        {t("open")}
      </Button>
      <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
        <DrawerContent className="h-[calc(100dvh-2.5rem)] max-h-[calc(100dvh-2.5rem)] rounded-t-md bg-background lg:hidden">
          <div className="flex shrink-0 items-center gap-2 px-4 pt-1 pb-2">
            <div className="min-w-0 flex-1">
              <DrawerTitle className="text-sm font-semibold">{t("title")}</DrawerTitle>
              <DrawerDescription className="text-xs">{t("description")}</DrawerDescription>
            </div>
            <DrawerClose render={<Button type="button" variant="ghost" size="icon" className="rounded-md" />} aria-label={t("close")}>
              <XIcon aria-hidden />
            </DrawerClose>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">{children}</div>
        </DrawerContent>
      </Drawer>
    </>
  )
}
