import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { money, fmtFecha, todayISO } from '../lib/helpers'
import { supabase } from '../supabaseClient'

export default function Dashboard({ leads, vendedores, extras, prereservas, crossSelling, upselling, onNewLead, isViewer, setView, setFiltroEstado }) {
  const { t } = useTranslation()
  const [ventasManuales, setVentasManuales] = useState([])
  useEffect(() => {
    supabase.from('ventas_manuales').select('*').then(({ data }) => {
      if (data) setVentasManuales(data)
    })
  }, [])
  const totalManual = ventasManuales.reduce((s, v) => s + (Number(v.total) || 0), 0)
  const vName = id => vendedores.find(v => v.id === id)?.nombre || '-'
  const total = leads.length
  const by = est => leads.filter(l => l.estado === est).length
  const cerrados = leads.filter(l => l.estado === 'Cerrado')
  const totalCerradosManual = ventasManuales.reduce((s, v) => s + (Number(v.cantidad) || 0), 0)
  const totalCerrados = totalCerradosManual > 0 ? totalCerradosManual : cerrados.length
  // Total = historicos manuales + ventas del sistema con fecha_venta + extras
  const ventasSistema = cerrados.filter(l => l.fecha_venta).reduce((s, l) => s + (Number(l.monto_cerrado) || 0), 0)
  const totalExtras = (extras || []).reduce((s, e) => s + (Number(e.monto) || 0), 0)
  const totalPrereservas = (prereservas || []).reduce((s, p) => s + (Number(p.monto) || 0), 0)
  const totalCross = (crossSelling || []).reduce((s, e) => s + (Number(e.monto) || 0), 0)
  const totalUp = (upselling || []).reduce((s, e) => s + (Number(e.monto) || 0), 0)
  const ventas = totalManual + ventasSistema + totalExtras + totalPrereservas + totalCross + totalUp
  const comisiones = cerrados.reduce((s, l) => s + (Number(l.comision) || 0), 0)
  const pct = n => total ? Math.round(n / total * 100) + t('dashboard.delTotal') : '-'

  function irALeads(estado) {
    if (setFiltroEstado) setFiltroEstado(estado)
    if (setView) setView('leads')
  }

  const kpis = [
    { lbl: t('dashboard.totalLeads'), val: total, color: 'var(--purple)', estado: '' },
    { lbl: t('dashboard.nuevos'), val: by('Nuevo'), color: 'var(--blue)', estado: 'Nuevo' },
    { lbl: t('dashboard.enSeguimiento'), val: by('Seguimiento'), color: 'var(--warn)', estado: 'Seguimiento' },
    { lbl: t('dashboard.cerrados'), val: totalCerrados, color: 'var(--good)', estado: 'Cerrado' },
  ]

  const hoy = todayISO()
  const prox = leads
    .filter(l => l.fecha && l.fecha >= hoy && l.estado !== 'Perdido')
    .sort((a, b) => (a.fecha + (a.hora || '')).localeCompare(b.fecha + (b.hora || '')))
    .slice(0, 6)

  return (
    <section className="view">
      <div className="page-head">
        <div><h1>{t('dashboard.titulo')}</h1><p>{t('dashboard.subtitulo')}</p></div>
        {!isViewer && <button className="btn btn-primary" onClick={onNewLead}>{t('dashboard.nuevoLead')}</button>}
      </div>

      <div className="kpis">
        {kpis.map(k => (
          <div className="card kpi" key={k.lbl}
            onClick={() => k.estado && irALeads(k.estado)}
            style={{ cursor: k.estado ? 'pointer' : 'default', transition: '.15s' }}
            title={k.estado ? `Ver leads: ${k.estado}` : ''}>
            <div className="lbl">{k.lbl}</div>
            <div className="val" style={{ color: k.color }}>{k.val}</div>
            <span className="tag">
              <span className="dot" style={{ background: k.color }}></span>
              {pct(k.val)}
            </span>
            {k.estado && <div style={{ fontSize: 10, color: 'var(--muted-2)', marginTop: 6 }}>Ver leads →</div>}
          </div>
        ))}
      </div>

      <div className="kpis money" style={{ marginTop: 2 }}>
        <div className="card kpi">
          <div className="lbl">{t('dashboard.ventasTotales')}</div>
          <div className="val grad">{money(ventas)}</div>
          <span className="tag">{totalCerrados} {t('dashboard.cumplesCerrados')} · {by('Perdido')} {t('dashboard.perdidos')}</span>
        </div>
        <div className="card kpi">
          <div className="lbl">{t('dashboard.comisionesTotales')}</div>
          <div className="val" style={{ color: 'var(--good)' }}>{money(comisiones)}</div>
          <span className="tag">{t('dashboard.sobreMonto')}</span>
        </div>
      </div>

      <div className="page-head" style={{ marginTop: 30, marginBottom: 14 }}>
        <div><h1 style={{ fontSize: 20 }}>{t('dashboard.proximosCumples')}</h1></div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr>
            <th>{t('leads.columnas.cliente')}</th>
            <th>{t('leads.columnas.cumpleanos')}</th>
            <th>Hora</th>
            <th>{t('leads.columnas.paquete')}</th>
            <th>{t('leads.columnas.vendedor')}</th>
            <th>{t('leads.columnas.estado')}</th>
          </tr></thead>
          <tbody>
            {prox.length === 0 ? (
              <tr><td colSpan={6} className="empty"><div className="big">🪐</div>{t('dashboard.noCumples')}</td></tr>
            ) : prox.map(l => (
              <tr key={l.id}>
                <td data-label="Cliente" className="strong">{l.nombre}</td>
                <td data-label="Fecha">{fmtFecha(l.fecha)}</td>
                <td data-label="Hora">{l.hora || '-'}</td>
                <td data-label="Paquete"><span className="pkg-tag">{l.paquete}</span></td>
                <td data-label="Vendedor">{vName(l.vendedor)}</td>
                <td data-label="Estado"><span className={`pill st-${l.estado}`}>{t(`estados.${l.estado}`)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
