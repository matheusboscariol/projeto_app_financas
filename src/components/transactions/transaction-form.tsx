"use client"

import { useEffect, useState } from "react"
import { useForm, Controller, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { CalendarIcon, Loader2 } from "lucide-react"
import { toast } from "sonner"

import { transactionSchema, type TransactionFormValues } from "@/lib/validations/transaction"
import { getCategoriesByType } from "@/lib/categories"
import { cn } from "@/lib/utils"
import type { Transaction } from "@/types"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { buttonVariants } from "@/components/ui/button"

import { createTransaction, updateTransaction } from "@/app/(dashboard)/transactions/actions"

interface Props {
  transaction?: Transaction
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export default function TransactionForm({ transaction, open, onOpenChange, onSuccess }: Props) {
  const [loading, setLoading] = useState(false)

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: transaction?.type ?? "expense",
      amount: transaction ? String(transaction.amount) : "",
      date: transaction ? new Date(transaction.date + "T00:00:00") : new Date(),
      category: transaction?.category ?? "",
      description: transaction?.description ?? "",
    },
  })

  const watchedType = useWatch({ control: form.control, name: "type" })

  useEffect(() => {
    if (!transaction) form.setValue("category", "")
  }, [watchedType, transaction, form])

  useEffect(() => {
    if (open && transaction) {
      form.reset({
        type: transaction.type,
        amount: String(transaction.amount),
        date: new Date(transaction.date + "T00:00:00"),
        category: transaction.category,
        description: transaction.description ?? "",
      })
    }
    if (open && !transaction) {
      form.reset({
        type: "expense",
        amount: "",
        date: new Date(),
        category: "",
        description: "",
      })
    }
  }, [open, transaction, form])

  async function onSubmit(values: TransactionFormValues) {
    setLoading(true)
    const payload = {
      type: values.type,
      amount: values.amount,
      date: format(values.date, "yyyy-MM-dd"),
      category: values.category,
      description: values.description,
    }

    const result = transaction
      ? await updateTransaction(transaction.id, payload)
      : await createTransaction(payload)

    if (result?.error) {
      toast.error(result.error)
    } else {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const isScheduled = !transaction && values.date > today
      toast.success(
        transaction ? "Transação atualizada!" : isScheduled ? "Lançamento agendado!" : "Transação criada!"
      )
      onOpenChange(false)
      onSuccess?.()
    }
    setLoading(false)
  }

  const categories = getCategoriesByType(watchedType)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{transaction ? "Editar transação" : "Nova transação"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Type */}
          <div className="space-y-1.5">
            <Label>Tipo</Label>
            <Controller
              control={form.control}
              name="type"
              render={({ field }) => (
                <Tabs value={field.value} onValueChange={field.onChange}>
                  <TabsList className="w-full">
                    <TabsTrigger value="income" className="flex-1">Receita</TabsTrigger>
                    <TabsTrigger value="expense" className="flex-1">Despesa</TabsTrigger>
                  </TabsList>
                </Tabs>
              )}
            />
          </div>

          {/* Amount */}
          <div className="space-y-1.5">
            <Label htmlFor="amount">Valor (R$)</Label>
            <Input id="amount" placeholder="0,00" {...form.register("amount")} />
            {form.formState.errors.amount && (
              <p className="text-destructive text-sm">{form.formState.errors.amount.message}</p>
            )}
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label>Data</Label>
            <Controller
              control={form.control}
              name="date"
              render={({ field }) => (
                <Popover>
                  <PopoverTrigger
                    render={
                      <button
                        type="button"
                        className={cn(
                          buttonVariants({ variant: "outline" }),
                          "w-full justify-start text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      />
                    }
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {field.value ? format(field.value, "dd/MM/yyyy") : "Selecione uma data"}
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      locale={ptBR}
                    />
                  </PopoverContent>
                </Popover>
              )}
            />
            {form.formState.errors.date && (
              <p className="text-destructive text-sm">{form.formState.errors.date.message}</p>
            )}
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <Label>Categoria</Label>
            <Controller
              control={form.control}
              name="category"
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.category && (
              <p className="text-destructive text-sm">{form.formState.errors.category.message}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="description">Descrição (opcional)</Label>
            <Input id="description" placeholder="Ex: Supermercado" {...form.register("description")} />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {transaction ? "Salvar" : "Criar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
