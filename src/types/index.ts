export type TransactionType = "income" | "expense"

export interface Transaction {
  id: string
  user_id: string
  type: TransactionType
  amount: number
  date: string
  category: string
  description: string | null
  created_at: string
}
