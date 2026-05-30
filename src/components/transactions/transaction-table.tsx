"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Pencil, Trash2, MoreHorizontal } from "lucide-react"

import { formatCurrency, formatDate } from "@/lib/utils"
import { getCategoryLabel } from "@/lib/categories"
import { buttonVariants } from "@/components/ui/button"
import type { Transaction } from "@/types"
import { deleteTransaction } from "@/app/(dashboard)/transactions/actions"

function isFutureDate(dateStr: string): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return new Date(dateStr + "T00:00:00") > today
}

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import TransactionForm from "./transaction-form"

interface Props {
  transactions: Transaction[]
}

export default function TransactionTable({ transactions }: Props) {
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)

  async function handleDelete(id: string) {
    setDeletingId(id)
    const result = await deleteTransaction(id)
    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success("Transação excluída!")
    }
    setDeletingId(null)
  }

  function handleEditClick(t: Transaction) {
    setEditingTransaction(t)
    setEditDialogOpen(true)
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <p className="text-lg font-medium">Nenhuma transação encontrada</p>
        <p className="text-sm mt-1">Ajuste os filtros ou adicione uma nova transação.</p>
      </div>
    )
  }

  return (
    <>
      <TransactionForm
        transaction={editingTransaction ?? undefined}
        open={editDialogOpen}
        onOpenChange={(o) => {
          setEditDialogOpen(o)
          if (!o) setEditingTransaction(null)
        }}
      />

      {/* Desktop table */}
      <div className="hidden md:block rounded-lg border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="text-muted-foreground text-sm">
                  <span className="flex items-center gap-1.5">
                    {formatDate(t.date)}
                    {isFutureDate(t.date) && (
                      <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-0 text-xs">Agendado</Badge>
                    )}
                  </span>
                </TableCell>
                <TableCell className="font-medium">{t.description || "—"}</TableCell>
                <TableCell>
                  <Badge variant="outline">{getCategoryLabel(t.category)}</Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={t.type === "income" ? "default" : "destructive"}
                    className={t.type === "income" ? "bg-green-100 text-green-700 hover:bg-green-100 border-0" : ""}
                  >
                    {t.type === "income" ? "Receita" : "Despesa"}
                  </Badge>
                </TableCell>
                <TableCell className={`text-right font-semibold ${t.type === "income" ? "text-green-600" : "text-red-500"}`}>
                  {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount)}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      className={buttonVariants({ variant: "ghost", size: "icon" })}
                      aria-label="Ações"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleEditClick(t)}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        disabled={deletingId === t.id}
                        onClick={() => handleDelete(t.id)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {transactions.map((t) => (
          <div key={t.id} className="bg-card rounded-lg border p-4 flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{t.description || getCategoryLabel(t.category)}</p>
              <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1 flex-wrap">
                {formatDate(t.date)} ·{" "}
                <Badge variant="outline" className="text-xs">
                  {getCategoryLabel(t.category)}
                </Badge>
                {isFutureDate(t.date) && (
                  <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-0 text-xs">Agendado</Badge>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`font-semibold whitespace-nowrap ${t.type === "income" ? "text-green-600" : "text-red-500"}`}>
                {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount)}
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger
                  className={buttonVariants({ variant: "ghost", size: "icon" })}
                  aria-label="Ações"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleEditClick(t)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Editar
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={deletingId === t.id}
                    onClick={() => handleDelete(t.id)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
