import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from './api'
import { Act, Notice, PageHead, Table } from './ui'

interface Report { total: number; ok: number; added: number; updated: number; errors: { row: number; id: string; errors: string[] }[] }

/** Yuklash ikki qadamda: avval tekshiriladi, xato qatorlar ko‘rsatiladi, keyin bazaga yoziladi */
export function ImportPage() {
  const [file, setFile] = useState<File | null>(null)
  const [update, setUpdate] = useState(false)
  const [report, setReport] = useState<Report | null>(null)
  const [saved, setSaved] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad' | 'info'; text: string } | null>(null)
  const send = async (apply: boolean, f = file, upd = update) => {
    if (!f) return
    setMsg(null)
    try { setReport(await api<Report>('POST', `/questions/import?apply=${apply ? 1 : 0}&update=${upd ? 1 : 0}`, f, 120_000)); setSaved(apply) } catch (e) { setReport(null); setMsg({ kind: 'bad', text: (e as Error).message }) }
  }
  const images = async (files: FileList | null) => {
    if (!files?.length) return
    const bad: string[] = []
    for (const [i, f] of [...files].entries()) {
      if (i % 20 === 0) setMsg({ kind: 'info', text: `Rasmlar yuklanmoqda: ${i} / ${files.length}. Sahifani yopmang.` })
      try { await api('PUT', `/images/${encodeURIComponent(f.name)}`, f) } catch (e) { bad.push(`${f.name}: ${(e as Error).message}`) }
    }
    setMsg(bad.length ? { kind: 'bad', text: `${files.length - bad.length} ta rasm yuklandi, ${bad.length} tasi yuklanmadi. ${bad.slice(0, 5).join(' ')}` } : { kind: 'ok', text: `${files.length} ta rasm yuklandi.` })
    if (file && !saved) await send(false)
  }
  return (
    <>
      <PageHead title="Savollarni jadvaldan yuklash" sub="Avval rasmlarni, keyin Excel faylni tanlang. Fayl tekshiriladi, bazaga faqat siz tasdiqlagandan keyin yoziladi."><Link className="btn btn-quiet" to="/maktab/savollar">Savollarga qaytish</Link></PageHead>
      <div className="s-form is-wide">
        <label className="s-field"><span className="s-label">1. Rasmlar (savollarda rasm bo‘lsa)</span><input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={(e) => void images(e.target.files)} /><span className="s-hint">Fayl nomi jadvaldagi “rasm” ustuni bilan bir xil bo‘lsin</span></label>
        <label className="s-field"><span className="s-label">2. Savollar jadvali (.xlsx)</span><input type="file" accept=".xlsx" onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); setReport(null); setSaved(false); void send(false, f) }} /></label>
        <label className="s-check"><input type="checkbox" checked={update} onChange={(e) => { setUpdate(e.target.checked); void send(false, file, e.target.checked) }} />Bazada bor id’li savollarni jadvaldagisi bilan yangilash</label>
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {report && (saved ? (
        <Notice kind="ok">Bazaga yozildi: {report.added} ta yangi, {report.updated} ta yangilangan savol. <Link to="/maktab/savollar?status=qoralama">Qoralamalarni ko‘rib chiqish</Link></Notice>
      ) : (
        <section className="s-card s-call"><div><h2>{report.total} ta savoldan {report.ok} tasi yuklashga tayyor</h2><p>{report.errors.length ? `${report.errors.length} ta qatorda xato bor. Ularni jadvalda tuzatib, faylni qayta tanlang yoki faqat to‘g‘ri qatorlarni yuklang.` : 'Hamma qator to‘g‘ri.'}</p></div>{report.ok > 0 && <Act kind="primary" run={() => send(true)}>{report.ok} ta savolni yuklash</Act>}</section>
      ))}
      {!!report?.errors.length && <Table label="Xato qatorlar"><thead><tr><th scope="col">Qator</th><th scope="col">id</th><th scope="col">Nima xato</th></tr></thead><tbody>{report.errors.slice(0, 300).map((e) => <tr key={e.row}><td>{e.row}</td><td>{e.id}</td><td>{e.errors.join('; ')}</td></tr>)}</tbody></Table>}
    </>
  )
}
