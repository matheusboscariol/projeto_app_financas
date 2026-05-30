export type TransactionType = "income" | "expense"

export interface Category {
  value: string
  label: string
  color: string
}

export const EXPENSE_CATEGORIES: Category[] = [
  { value: "alimentacao", label: "Alimentação", color: "#ef4444" },
  { value: "transporte", label: "Transporte", color: "#f97316" },
  { value: "moradia", label: "Moradia", color: "#eab308" },
  { value: "lazer", label: "Lazer", color: "#a855f7" },
  { value: "saude", label: "Saúde", color: "#ec4899" },
  { value: "educacao", label: "Educação", color: "#06b6d4" },
  { value: "compras", label: "Compras", color: "#f59e0b" },
  { value: "contas", label: "Contas", color: "#64748b" },
  { value: "outros", label: "Outros", color: "#6b7280" },
]

export const INCOME_CATEGORIES: Category[] = [
  { value: "salario", label: "Salário", color: "#22c55e" },
  { value: "freelance", label: "Freelance", color: "#3b82f6" },
  { value: "investimentos", label: "Investimentos", color: "#10b981" },
  { value: "outros", label: "Outros", color: "#6b7280" },
]

export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]

export function getCategoriesByType(type: TransactionType): Category[] {
  return type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
}

export function getCategoryLabel(value: string): string {
  return ALL_CATEGORIES.find((c) => c.value === value)?.label ?? value
}

export function getCategoryColor(value: string): string {
  return ALL_CATEGORIES.find((c) => c.value === value)?.color ?? "#6b7280"
}
