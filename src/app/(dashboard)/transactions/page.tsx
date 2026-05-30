import { Suspense } from "react"
import { createClient } from "@/lib/supabase/server"
import TransactionTable from "@/components/transactions/transaction-table"
import TransactionFilters from "@/components/transactions/transaction-filters"
import NewTransactionButton from "@/components/transactions/new-transaction-button"
import type { Transaction } from "@/types"

interface PageProps {
  searchParams: Promise<{ month?: string; year?: string; category?: string; type?: string }>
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

  const { data: transactions } = await query

  return (
    <div className="space-y-6 pb-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold">Transações</h1>
        <NewTransactionButton />
      </div>

      <Suspense>
        <TransactionFilters />
      </Suspense>

      <TransactionTable transactions={(transactions as Transaction[]) ?? []} />
    </div>
  )
}
