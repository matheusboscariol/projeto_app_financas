"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"

export async function createTransaction(data: {
  type: string
  amount: string
  date: string
  category: string
  description?: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Não autenticado" }

  const amount = parseFloat(data.amount.replace(",", "."))
  if (isNaN(amount) || amount <= 0) return { error: "Valor inválido" }

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    type: data.type,
    amount,
    date: data.date,
    category: data.category,
    description: data.description || null,
  })

  if (error) return { error: error.message }

  revalidatePath("/")
  revalidatePath("/transactions")
  return { success: true }
}

export async function updateTransaction(
  id: string,
  data: {
    type: string
    amount: string
    date: string
    category: string
    description?: string
  }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Não autenticado" }

  const amount = parseFloat(data.amount.replace(",", "."))
  if (isNaN(amount) || amount <= 0) return { error: "Valor inválido" }

  const { error } = await supabase
    .from("transactions")
    .update({
      type: data.type,
      amount,
      date: data.date,
      category: data.category,
      description: data.description || null,
    })
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) return { error: error.message }

  revalidatePath("/")
  revalidatePath("/transactions")
  return { success: true }
}

export async function importTransactions(rows: {
  type: string
  amount: number
  date: string
  category: string
  description?: string
}[]) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Não autenticado" }
  if (!rows.length) return { error: "Nenhuma linha para importar" }

  const records = rows.map((r) => ({
    user_id: user.id,
    type: r.type,
    amount: r.amount,
    date: r.date,
    category: r.category,
    description: r.description || null,
  }))

  const { error } = await supabase.from("transactions").insert(records)
  if (error) return { error: error.message }

  revalidatePath("/")
  revalidatePath("/transactions")
  return { success: true, count: rows.length }
}

export async function deleteTransaction(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Não autenticado" }

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)

  if (error) return { error: error.message }

  revalidatePath("/")
  revalidatePath("/transactions")
  return { success: true }
}
