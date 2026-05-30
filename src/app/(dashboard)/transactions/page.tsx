import { Suspense } from "react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import TransactionTable from "@/components/transactions/transaction-table"
import TransactionFilters from "@/components/transactions/transaction-filters"
import NewTransactionButton from "@/components/transactions/new-transaction-button"
import { Button } from "@/components/ui/button"
import { Upload } from "lucide-react"
import type { Transaction } from "@/types"

interface PageProps {
  searchParams: Promise<{ month?: string; year?: string; category?: string; type?: string; search?: string }>
}

export default async function TransactionsPage({ searchParams }: PageProps) {
  const params = await searchParams
  const supabase = await createClient()

  const now = new Date()
  const month = parseInt(params.month ?? String(now.getMonth() + 1))
  const year = parseInt(params.year ?? String(now.getFullYear()))

  const startDate = `${year}-${String(month).padStart(2, "0")}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const endDate = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`

  let query = supabase
    .from("transactions")
    .select("*")
    .gte("date", startDate)
    .lte("date", endDate)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })

  if (params.type === "income" || params.type === "expense") {
    query = query.eq("type", params.type)
  }

  if (params.category) {
    query = query.eq("category", params.category)
  }

  if (params.search) {
    const s = params.search.trim()
    const numeric = parseFloat(s.replace(",", "."))
    const orFilter = isNaN(numeric)
      ? `description.ilike.%${s}%,category.ilike.%${s}%`
      : `description.ilike.%${s}%,category.ilike.%${s}%,amount.eq.${numeric}`
    query = query.or(orFilter)
  }

  const todayStr = now.toISOString().split("T")[0]

  let futureQuery = supabase
    .from("transactions")
    .select("*")
    .gt("date", todayStr)
    .order("date", { ascending: true })
    .order("created_at", { ascending: false })

  if (params.type === "income" || params.type === "expense") {
    futureQuery = futureQuery.eq("type", params.type)
  }

  if (params.category) {
    futureQuery = futureQuery.eq("category", params.category)
  }

  if (params.search) {
    const s = params.search.trim()
    const numeric = parseFloat(s.replace(",", "."))
    const orFilter = isNaN(numeric)
      ? `description.ilike.%${s}%,category.ilike.%${s}%`
      : `description.ilike.%${s}%,category.ilike.%${s}%,amount.eq.${numeric}`
    futureQuery = futureQuery.or(orFilter)
  }

  const [{ data: transactions }, { data: futureTxRaw }] = await Promise.all([query, futureQuery])

  const monthIds = new Set((transactions ?? []).map((t: Transaction) => t.id))
  const scheduledTransactions = (futureTxRaw as Transaction[] ?? []).filter(t => !monthIds.has(t.id))

  return (
    <div className="space-y-6 pb-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold">Transações</h1>
        <div className="flex items-center gap-2">
          <Link href="/transactions/import">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Upload className="h-4 w-4" />
              Importar
            </Button>
          </Link>
          <NewTransactionButton />
        </div>
      </div>

      <Suspense>
        <TransactionFilters />
      </Suspense>

      {scheduledTransactions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Próximos lançamentos</h2>
          <TransactionTable transactions={scheduledTransactions} />
        </div>
      )}

      <div className="space-y-3">
        {scheduledTransactions.length > 0 && (
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            {`${["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"][month - 1]} ${year}`}
          </h2>
        )}
        <TransactionTable transactions={(transactions as Transaction[]) ?? []} />
      </div>
    </div>
  )
}
