import { Link } from "@/i18n/navigation"

type AuthFooterLinkProps = {
  prompt: string
  action: string
  href: string
}

export function AuthFooterLink({ prompt, action, href }: AuthFooterLinkProps) {
  return (
    <p className="text-center text-sm text-muted-foreground">
      {prompt}{" "}
      <Link
        href={href}
        className="rounded-sm font-medium text-foreground underline underline-offset-4 outline-none hover:text-brand focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {action}
      </Link>
    </p>
  )
}
