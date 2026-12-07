import { CircleAlertIcon, CircleCheckIcon } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { cn } from "@/lib/utils"

type FormMessageProps = {
  message?: string | null
  variant?: "error" | "success"
  className?: string
}

export function FormMessage({ message, variant = "error", className }: FormMessageProps) {
  if (!message) return null

  const isError = variant === "error"
  const Icon = isError ? CircleAlertIcon : CircleCheckIcon

  return (
    <Alert
      variant={isError ? "destructive" : "default"}
      aria-live="polite"
      className={cn(
        "rounded-md",
        isError ? "border-destructive/30 bg-destructive/5" : "border-brand/30 bg-brand/5",
        className,
      )}
    >
      <Icon />
      <AlertDescription className={cn(isError ? "text-destructive" : "text-foreground")}>
        {message}
      </AlertDescription>
    </Alert>
  )
}
