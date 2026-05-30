import { z } from "zod"

export const transactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z
    .string()
    .min(1, "Informe o valor")
    .refine(
      (v) => !isNaN(parseFloat(v.replace(",", "."))) && parseFloat(v.replace(",", ".")) > 0,
      { message: "Valor deve ser maior que zero" }
    ),
  date: z.date().refine((d) => d instanceof Date && !isNaN(d.getTime()), {
    message: "Informe a data",
  }),
  category: z.string().min(1, "Selecione uma categoria"),
  description: z.string().optional(),
})

export type TransactionFormValues = z.infer<typeof transactionSchema>
