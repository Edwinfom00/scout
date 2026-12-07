import { AuthLayoutView } from "@/modules/identity/ui/views/auth-layout-view"

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return <AuthLayoutView>{children}</AuthLayoutView>
}
