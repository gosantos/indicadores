import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { createDataset } from '#/server/datasets.functions'
import { Card, ErrorText, PageHeader, buttonClass, inputClass } from '#/components/ui'
import { parseNumbers } from '#/lib/stats'
import { errorMessage } from '#/lib/format'

export const Route = createFileRoute('/datasets/new')({
  component: NewDataset,
})

function NewDataset() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [unit, setUnit] = useState('')
  const [description, setDescription] = useState('')
  const [values, setValues] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const parsed = useMemo(() => parseNumbers(values), [values])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { id } = await createDataset({ data: { name, unit, description, values } })
      await navigate({ to: '/datasets/$id', params: { id: String(id) } })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Novo conjunto de dados" subtitle="Cole os números de uma planilha, de um CSV ou digite à mão." />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-4 lg:col-span-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Nome</span>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} placeholder="Ex.: Vendas por dia" />
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Unidade</span>
              <input className={inputClass} value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={30} placeholder="R$, kg, ms…" />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-sm font-medium">Descrição</span>
              <input className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Valores</span>
            <textarea
              className={`${inputClass} h-64 font-mono`}
              value={values}
              onChange={(e) => setValues(e.target.value)}
              placeholder={'12.5, 13, 9.8, 15\nou um por linha (vírgula decimal também vale: 12,5)'}
            />
          </label>
          <ErrorText>{error}</ErrorText>
          <button className={buttonClass} disabled={busy || !name.trim()}>
            {busy ? 'Salvando…' : 'Criar conjunto'}
          </button>
        </Card>
        <Card title="Pré-visualização">
          <p className="text-3xl font-bold tabular-nums">{parsed.values.length}</p>
          <p className="text-sm text-slate-500">números reconhecidos</p>
          {parsed.rejected.length > 0 && (
            <p className="mt-4 text-sm text-rose-700">
              Não entendi: {parsed.rejected.slice(0, 8).join(', ')}
              {parsed.rejected.length > 8 && '…'}
            </p>
          )}
          <p className="mt-6 text-xs text-slate-500">
            Separadores aceitos: vírgula, ponto e vírgula, espaço, tab e quebra de linha. Se houver “;” ou um valor por linha,
            a vírgula é lida como decimal.
          </p>
        </Card>
      </form>
    </>
  )
}
