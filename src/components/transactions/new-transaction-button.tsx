"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import TransactionForm from "./transaction-form"

export default function NewTransactionButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button className="gap-2" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Nova transação
      </Button>
      <TransactionForm open={open} onOpenChange={setOpen} />
    </>
  )
}
