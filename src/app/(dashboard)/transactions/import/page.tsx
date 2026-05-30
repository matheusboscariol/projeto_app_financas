"use client"

import { useCallback, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import * as XLSX from "xlsx"
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2, ArrowLeft, Download } from "lucide-react"
import { toast } from "sonner"

import { importTransactions } from "@/app/(dashboard)/transactions/actions"
import { ALL_CATEGORIES } from "@/lib/categories"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatCurrency } from "@/lib/utils"

/* ─── Types ─────────────────────────────────────────── */

type RowStatus = "ok" | "error"

interface ParsedRow {
  status: RowStatus
  errors: string[]
  type: "income" | "expense" | ""
  amount: number | null
  date: string
  category: string
  description: string
  raw: Record<string, string>
}

/* ─── Helpers ────────────────────────────────────────── */

const TYPE_MAP: Record<string, "income" | "expense"> = {
  receita: "income", income: "income", entrada: "income",
  despesa: "expense", expense: "expense", saida: "expense", saída: "expense",
}

const CATEGORY_VALUES = new Set(ALL_CATEGORIES.map((c) => c.value))

function normalizeKey(k: string) {
  return k.toLowerCase().trim()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, "_")
}

function parseDate(raw: string): string | null {
  const s = raw.trim()
  // dd/mm/yyyy or dd-mm-yyyy
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/)
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`
  // yyyy-mm-dd
  const ymd = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (ymd) return s
  // Excel serial number
  const serial = parseFloat(s)
  if (!isNaN(serial) && serial > 1000) {
    const d = XLSX.SSF.parse_date_code(serial)
    if (d) return `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`
  }
  return null
}

function parseAmount(raw: string): number | null {
  const s = raw.trim().replace(/[R$\s]/g, "")
  const n = parseFloat(s.replace(",", "."))
  return isNaN(n) || n <= 0 ? null : n
}

function parseRows(data: Record<string, string>[]): ParsedRow[] {
  return data.map((raw) => {
    const norm: Record<string, string> = {}
    for (const k of Object.keys(raw)) norm[normalizeKey(k)] = String(raw[k] ?? "").trim()

    const errors: string[] = []

    // type
    const typeRaw = norm.tipo ?? norm.type ?? ""
    const type = TYPE_MAP[typeRaw.toLowerCase()] ?? ""
    if (!type) errors.push(`Tipo inválido: "${typeRaw}" (use receita ou despesa)`)

    // amount
    const amountRaw = norm.valor ?? norm.amount ?? norm.value ?? ""
    const amount = parseAmount(amountRaw)
    if (amount === null) errors.push(`Valor inválido: "${amountRaw}"`)

    // date
    const dateRaw = norm.data ?? norm.date ?? ""
    const date = parseDate(dateRaw) ?? ""
    if (!date) errors.push(`Data inválida: "${dateRaw}" (use dd/mm/yyyy)`)

    // category
    const categoryRaw = norm.categoria ?? norm.category ?? ""
    const category = categoryRaw.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    const validCategory = CATEGORY_VALUES.has(category)
    if (!validCategory) errors.push(`Categoria inválida: "${categoryRaw}"`)

    // description (optional)
    const description = norm.descricao ?? norm.description ?? norm.descricão ?? ""

    return {
      status: errors.length === 0 ? "ok" : "error",
      errors,
      type,
      amount,
      date,
      category: validCategory ? category : categoryRaw,
      description,
      raw,
    }
  })
}

function sheetToObjects(wb: XLSX.WorkBook): Record<string, string>[] {
  const ws = wb.Sheets[wb.SheetNames[0]]
  return XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: "" })
}

/* ─── CSV Template ───────────────────────────────────── */

function downloadTemplate() {
  const rows = [
    ["data", "tipo", "valor", "categoria", "descricao"],
    ["01/06/2026", "despesa", "150,00", "alimentacao", "Supermercado"],
    ["05/06/2026", "receita", "3500,00", "salario", "Salário mensal"],
    ["10/06/2026", "despesa", "89,90", "transporte", "Combustível"],
  ]
  const csv = rows.map((r) => r.join(",")).join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "modelo-importacao.csv"
  a.click()
  URL.revokeObjectURL(url)
}

/* ─── Component ──────────────────────────────────────── */

export default function ImportPage() {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState("")
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [loading, setLoading] = useState(false)

  const okRows = rows.filter((r) => r.status === "ok")
  const errorRows = rows.filter((r) => r.status === "error")

  const processFile = useCallback((file: File) => {
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer)
        const wb = XLSX.read(data, { type: "array", cellDates: false })
        const raw = sheetToObjects(wb)
        if (!raw.length) { toast.error("Arquivo vazio ou sem dados reconhecíveis"); return }
        setRows(parseRows(raw))
      } catch {
        toast.error("Não foi possível ler o arquivo")
      }
    }
    reader.readAsArrayBuffer(file)
  }, [])

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) processFile(file)
  }

  async function handleImport() {
    if (!okRows.length) return
    setLoading(true)
    const payload = okRows.map((r) => ({
      type: r.type as "income" | "expense",
      amount: r.amount!,
      date: r.date,
      category: r.category,
      description: r.description || undefined,
    }))
    const result = await importTransactions(payload)
    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success(`${result.count} transações importadas com sucesso!`)
      router.push("/transactions")
    }
    setLoading(false)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Importar transações</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Suba um arquivo CSV ou Excel com múltiplas transações de uma vez
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upload + Instructions */}
        <div className="space-y-6">
          {/* Dropzone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`
              border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center gap-3
              cursor-pointer transition-colors text-center
              ${dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/30"}
            `}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xls,.xlsx"
              className="hidden"
              onChange={onFileChange}
            />
            {fileName ? (
              <>
                <FileSpreadsheet className="h-10 w-10 text-primary" />
                <p className="font-medium text-sm">{fileName}</p>
                <p className="text-xs text-muted-foreground">Clique para trocar o arquivo</p>
              </>
            ) : (
              <>
                <Upload className="h-10 w-10 text-muted-foreground" />
                <div>
                  <p className="font-medium text-sm">Arraste o arquivo aqui</p>
                  <p className="text-xs text-muted-foreground mt-1">ou clique para selecionar</p>
                </div>
                <p className="text-xs text-muted-foreground">CSV, XLS ou XLSX</p>
              </>
            )}
          </div>

          {/* Instructions */}
          <div className="rounded-xl border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-sm">Formato do arquivo</h2>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs h-7" onClick={downloadTemplate}>
                <Download className="h-3 w-3" />
                Baixar modelo
              </Button>
            </div>

            <p className="text-sm text-muted-foreground">
              O arquivo deve conter as colunas abaixo na primeira linha (cabeçalho). A ordem das colunas não importa.
            </p>

            <div className="space-y-2">
              {[
                { col: "data", req: true, desc: "Formato dd/mm/aaaa (ex: 15/06/2026)" },
                { col: "tipo", req: true, desc: '"receita" ou "despesa"' },
                { col: "valor", req: true, desc: "Número positivo (ex: 150,00 ou 150.00)" },
                { col: "categoria", req: true, desc: "Ver lista de categorias abaixo" },
                { col: "descricao", req: false, desc: "Texto livre, campo opcional" },
              ].map(({ col, req, desc }) => (
                <div key={col} className="flex items-start gap-2 text-sm">
                  <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono shrink-0">{col}</code>
                  {req
                    ? <Badge className="text-[10px] px-1.5 py-0 h-5 shrink-0 bg-destructive/10 text-destructive border-0">obrigatório</Badge>
                    : <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 shrink-0">opcional</Badge>
                  }
                  <span className="text-muted-foreground">{desc}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Categorias válidas</p>
              <div className="flex flex-wrap gap-1.5">
                {ALL_CATEGORIES.map((c) => (
                  <code key={c.value} className="bg-muted px-1.5 py-0.5 rounded text-[11px] font-mono">{c.value}</code>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Exemplo</p>
              <div className="overflow-x-auto rounded border text-xs font-mono">
                <table className="w-full">
                  <thead>
                    <tr className="bg-muted/50">
                      {["data", "tipo", "valor", "categoria", "descricao"].map((h) => (
                        <th key={h} className="px-2 py-1.5 text-left border-r last:border-0 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["01/06/2026", "despesa", "150,00", "alimentacao", "Supermercado"],
                      ["05/06/2026", "receita", "3500,00", "salario", "Salário"],
                    ].map((row, i) => (
                      <tr key={i} className="border-t">
                        {row.map((cell, j) => (
                          <td key={j} className="px-2 py-1.5 border-r last:border-0 text-muted-foreground">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="space-y-4">
          {rows.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-card p-10 flex flex-col items-center justify-center gap-2 text-center h-full min-h-[200px]">
              <FileSpreadsheet className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">O preview aparece aqui após o upload</p>
            </div>
          ) : (
            <>
              {/* Summary */}
              <div className="flex gap-3">
                <div className="flex-1 rounded-lg border bg-card p-3 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Válidas</p>
                    <p className="font-semibold text-sm">{okRows.length} linhas</p>
                  </div>
                </div>
                {errorRows.length > 0 && (
                  <div className="flex-1 rounded-lg border border-destructive/30 bg-destructive/5 p-3 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Com erro</p>
                      <p className="font-semibold text-sm">{errorRows.length} linhas</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Table preview */}
              <div className="rounded-xl border bg-card overflow-hidden">
                <div className="max-h-[420px] overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-6">#</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Categoria</TableHead>
                        <TableHead>Descrição</TableHead>
                        <TableHead className="w-6" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((row, i) => (
                        <TableRow key={i} className={row.status === "error" ? "bg-destructive/5" : ""}>
                          <TableCell className="text-muted-foreground text-xs">{i + 1}</TableCell>
                          <TableCell className="text-sm">{row.date || "—"}</TableCell>
                          <TableCell>
                            {row.type ? (
                              <Badge
                                className={row.type === "income"
                                  ? "bg-green-100 text-green-700 border-0 dark:bg-green-900/30 dark:text-green-400"
                                  : "bg-red-100 text-red-700 border-0 dark:bg-red-900/30 dark:text-red-400"
                                }
                              >
                                {row.type === "income" ? "Receita" : "Despesa"}
                              </Badge>
                            ) : "—"}
                          </TableCell>
                          <TableCell className="text-sm">
                            {row.amount !== null ? formatCurrency(row.amount) : "—"}
                          </TableCell>
                          <TableCell className="text-sm">{row.category || "—"}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{row.description || "—"}</TableCell>
                          <TableCell>
                            {row.status === "error" ? (
                              <div className="group relative">
                                <AlertCircle className="h-4 w-4 text-destructive" />
                                <div className="absolute right-0 top-5 z-10 hidden group-hover:block w-56 bg-popover border rounded-lg p-2 shadow-lg text-xs space-y-1">
                                  {row.errors.map((e, j) => <p key={j} className="text-destructive">{e}</p>)}
                                </div>
                              </div>
                            ) : (
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {errorRows.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Linhas com erro serão ignoradas. Apenas as {okRows.length} linhas válidas serão importadas.
                </p>
              )}

              <Button
                className="w-full"
                disabled={okRows.length === 0 || loading}
                onClick={handleImport}
              >
                {loading ? "Importando..." : `Importar ${okRows.length} transaç${okRows.length === 1 ? "ão" : "ões"}`}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
