import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import Sidebar from "@/components/sidebar"
import ThemeToggle from "@/components/theme-toggle"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar email={user.email ?? ""} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="hidden md:flex items-center justify-end h-12 px-6 border-b bg-background shrink-0">
          <ThemeToggle />
        </header>
        <main className="flex-1 p-4 md:p-8 overflow-auto">{children}</main>
      </div>
    </div>
  )
}
