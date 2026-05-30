"use client"

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { getCategoryLabel, getCategoryColor } from "@/lib/categories"
import { formatCurrency } from "@/lib/utils"

interface Props {
  data: { category: string; total: number }[]
}

export default function ExpensesByCategory({ data }: Props) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        Sem despesas neste período
      </div>
    )
  }

  const chartData = data.map((d) => ({
    name: getCategoryLabel(d.category),
    value: d.total,
    color: getCategoryColor(d.category),
  }))

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="45%"
          innerRadius={55}
          outerRadius={95}
          paddingAngle={2}
          dataKey="value"
        >
          {chartData.map((entry, index) => (
            <Cell key={index} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value) => [formatCurrency(Number(value)), "Total"]}
          contentStyle={{ borderRadius: "8px", fontSize: "13px" }}
        />
        <Legend
          formatter={(value) => <span style={{ fontSize: "12px" }}>{value}</span>}
          iconType="circle"
          iconSize={8}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
