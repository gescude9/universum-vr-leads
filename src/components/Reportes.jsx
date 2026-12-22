import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { money, fmtFecha, comisionDe, pctDe } from '../lib/helpers'
import { supabase } from '../supabaseClient'

const MESES_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const MESES_EN = ['January','February','March','April','May','June','July','August','September','October','November','December']

export default function Reportes({ leads, vendedores, extras, prereservas, crossSelling, upselling }) {
  const { t, i18n } = useTranslation()
  const MESES = i18n.language?.startsWith('en') ? MESES_EN : MESES_ES

  const [vista, setVista] = useState('meses')
  const [mesSeleccionado, setMesSeleccionado] = useState(null)
  const [vendedorSeleccionado, setVendedorSeleccionado] = useState(null)
  const [preMesSeleccionado, setPreMesSeleccionado] = useState(null)
  const [preExpSeleccionada, setPreExpSeleccionada] = useState(null)
  const [ventasManuales, setVentasManuales] = useState([])
  const [ano, setAno] = useState(new Date().getFullYear())

  useEffect(() => {
    supabase.from('ventas_manuales').select('*').then(({ data }) => {
      if (data) setVentasManuales(data)
    })
  }, [])

  const cerrados = leads.filter(l => l.estado === 'Cerrado')
  const vName = id => vendedores.find(v => v.id === id)?.nombre || '-'
  // Comisión de extras y pre-reservas: misma fórmula que los eventos (monto ÷ 1.07 × % del vendedor)
  const comItem = x => comisionDe(x.monto, pctDe(vendedores, x.vendedor))
  const sumCom = arr => arr.reduce((s, x) => s + comItem(x), 0)
  // Cross-selling: comisión fija de 5% (sin ITBMS), sin importar el % del vendedor
  const PCT_CROSS = 5
  const comCross = x => comisionDe(x.monto, PCT_CROSS)
  const sumComCross = arr => arr.reduce((s, x) => s + comCross(x), 0)

  function getFechaVenta(lead) { return lead.fecha_venta || lead.fecha || '' }
  function getMes(lead) { return parseInt(getFechaVenta(lead).slice(5, 7)) - 1 }
  function getAno(lead) { return parseInt(getFechaVenta(lead).slice(0, 4)) }

  const extrasArr = extras || []
  const prereservasArr = prereservas || []
  const crossArr = crossSelling || []
  const upArr = upselling || []

  const anos = [...new Set([
    ...cerrados.map(l => getAno(l)).filter(Boolean),
    ...ventasManuales.map(v => v.ano),
    ...extrasArr.map(e => e.ano),
    ...prereservasArr.map(p => p.ano),
    ...crossArr.map(p => p.ano),
    ...upArr.map(p => p.ano),
  ])].sort((a,b) => b - a)

  const cerradosAno = cerrados.filter(l => l.fecha_venta && getAno(l) === ano)
  const extrasAno = extrasArr.filter(e => e.ano === ano)
  const prereservasAno = prereservasArr.filter(p => p.ano === ano)
  const crossAno = crossArr.filter(p => p.ano === ano)
  const upAno = upArr.filter(p => p.ano === ano)

  const hoyMes = new Date().getMonth()
  const hoyAno = new Date().getFullYear()

  const resumenMeses = MESES.map((nombre, i) => {
    const manual = ventasManuales.find(v => v.mes === i + 1 && v.ano === ano)
    const totalManual = manual ? Number(manual.total) : 0
    const esMesActual = i === hoyMes && ano === hoyAno

    const extrasDelMes = extrasAno.filter(e => e.mes === i + 1)
    const totalExtras = extrasDelMes.reduce((s, e) => s + (Number(e.monto) || 0), 0)

    const prereservasDelMes = prereservasAno.filter(p => p.mes === i + 1)
    const totalPrereservas = prereservasDelMes.reduce((s, p) => s + (Number(p.monto) || 0), 0)

    const crossDelMes = crossAno.filter(p => p.mes === i + 1)
    const totalCross = crossDelMes.reduce((s, p) => s + (Number(p.monto) || 0), 0)
    const upDelMes = upAno.filter(p => p.mes === i + 1)
    const totalUp = upDelMes.reduce((s, p) => s + (Number(p.monto) || 0), 0)
    const comisionCross = sumComCross(crossDelMes)
    const comisionUp = sumCom(upDelMes)

    if (manual) {
      const del = esMesActual ? cerradosAno.filter(l => getMes(l) === i) : []
      const totalSistema = del.reduce((s, l) => s + (Number(l.monto_cerrado) || 0), 0)
      return {
        mes: i, nombre, cantidad: del.length,
        totalSistema, totalManual, totalExtras, totalPrereservas,
        totalCross, totalUp, comisionCross, comisionUp,
        total: totalManual + totalSistema + totalExtras + totalPrereservas + totalCross + totalUp,
        comision: del.reduce((s, l) => s + (Number(l.comision) || 0), 0),
        comisionExtras: sumCom(extrasDelMes),
        comisionPrereservas: sumCom(prereservasDelMes),
        esManual: true, notas: manual.notas || '',
        eventos: del.sort((a,b) => getFechaVenta(a).localeCompare(getFechaVenta(b))),
        extras: extrasDelMes,
        prereservas: prereservasDelMes,
        cross: crossDelMes,
        up: upDelMes,
      }
    }
    const del = cerradosAno.filter(l => getMes(l) === i)
    const totalSistema = del.reduce((s, l) => s + (Number(l.monto_cerrado) || 0), 0)
    return {
      mes: i, nombre, cantidad: del.length,
      totalSistema, totalManual: 0, totalExtras, totalPrereservas,
      totalCross, totalUp, comisionCross, comisionUp,
      total: totalSistema + totalExtras + totalPrereservas + totalCross + totalUp,
      comision: del.reduce((s, l) => s + (Number(l.comision) || 0), 0),
      comisionExtras: sumCom(extrasDelMes),
      comisionPrereservas: sumCom(prereservasDelMes),
      esManual: false, notas: '',
      eventos: del.sort((a,b) => getFechaVenta(a).localeCompare(getFechaVenta(b))),
      extras: extrasDelMes,
      prereservas: prereservasDelMes,
      cross: crossDelMes,
      up: upDelMes,
    }
  }).filter(m => m.total > 0 || m.cantidad > 0)

  // Resumen por vendedor: incluye extras y prereservas
  const resumenVendedores = vendedores.map(v => {
    const sus = cerradosAno.filter(l => l.vendedor === v.id)
    const susExtras = extrasAno.filter(e => e.vendedor === v.id)
    const susPrereservas = prereservasAno.filter(p => p.vendedor === v.id)
    const susCross = crossAno.filter(p => p.vendedor === v.id)
    const susUp = upAno.filter(p => p.vendedor === v.id)

    const porMes = MESES.map((nombre, i) => {
      const del = sus.filter(l => getMes(l) === i)
      const delExtras = susExtras.filter(e => e.mes === i + 1)
      const delPrereservas = susPrereservas.filter(p => p.mes === i + 1)
      const delCross = susCross.filter(p => p.mes === i + 1)
      const delUp = susUp.filter(p => p.mes === i + 1)
      const totalLeads = del.reduce((s,l) => s+(Number(l.monto_cerrado)||0),0)
      const totalExtrasM = delExtras.reduce((s,e) => s+(Number(e.monto)||0),0)
      const totalPrereservasM = delPrereservas.reduce((s,p) => s+(Number(p.monto)||0),0)
      return {
        mes: i, nombre,
        cantidad: del.length,
        total: totalLeads + totalExtrasM + totalPrereservasM + delCross.reduce((s,p) => s+(Number(p.monto)||0),0) + delUp.reduce((s,p) => s+(Number(p.monto)||0),0),
        totalLeads,
        totalExtras: totalExtrasM,
        totalPrereservas: totalPrereservasM,
        comision: del.reduce((s,l) => s+(Number(l.comision)||0),0),
        comisionExtras: sumCom(delExtras),
        comisionPrereservas: sumCom(delPrereservas),
        comisionCrossUp: sumComCross(delCross) + sumCom(delUp),
        eventos: del.sort((a,b) => getFechaVenta(a).localeCompare(getFechaVenta(b))),
        extras: delExtras,
        prereservas: delPrereservas,
        cross: delCross,
        up: delUp,
      }
    }).filter(m => m.cantidad > 0 || m.extras.length > 0 || m.prereservas.length > 0 || m.cross.length > 0 || m.up.length > 0)

    const totalLeadsAno = sus.reduce((s,l) => s+(Number(l.monto_cerrado)||0),0)
    const totalExtrasAno = susExtras.reduce((s,e) => s+(Number(e.monto)||0),0)
    const totalPrereservasAno = susPrereservas.reduce((s,p) => s+(Number(p.monto)||0),0)
    const totalCrossAno = susCross.reduce((s,p) => s+(Number(p.monto)||0),0)
    const totalUpAno = susUp.reduce((s,p) => s+(Number(p.monto)||0),0)
    return {
      ...v,
      totalAno: totalLeadsAno + totalExtrasAno + totalPrereservasAno + totalCrossAno + totalUpAno,
      totalCrossAno,
      totalUpAno,
      cantidadCrossAno: susCross.length,
      cantidadUpAno: susUp.length,
      comisionCrossUpAno: sumComCross(susCross) + sumCom(susUp),
      totalLeadsAno,
      totalExtrasAno,
      totalPrereservasAno,
      comisionExtrasAno: sumCom(susExtras),
      comisionPrereservasAno: sumCom(susPrereservas),
      comisionAno: sus.reduce((s,l) => s+(Number(l.comision)||0),0),
      cantidadAno: sus.length,
      cantidadExtrasAno: susExtras.length,
      cantidadPrereservasAno: susPrereservas.length,
      porMes
    }
  }).filter(v => v.cantidadAno > 0 || v.cantidadExtrasAno > 0 || v.cantidadPrereservasAno > 0 || v.cantidadCrossAno > 0 || v.cantidadUpAno > 0).sort((a,b) => b.totalAno - a.totalAno)

  function seleccionarMes(mes) {
    setMesSeleccionado(mesSeleccionado === mes ? null : mes)
    if (mesSeleccionado !== mes) {
      setTimeout(() => {
        const el = document.getElementById('detalle-mes')
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 50)
    }
  }

  function seleccionarVendedor(id) {
    setVendedorSeleccionado(vendedorSeleccionado === id ? null : id)
    if (vendedorSeleccionado !== id) {
      setTimeout(() => {
        const el = document.getElementById('detalle-vendedor')
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 50)
    }
  }

  const totalAno = resumenMeses.reduce((s,m) => s + m.total, 0)

  return (
    <section className="view">
      <div className="page-head">
        <div>
          <h1>{t('reportes.titulo')}</h1>
          <p>{t('reportes.subtitulo')}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select value={ano} onChange={e => { setAno(Number(e.target.value)); setMesSeleccionado(null); setVendedorSeleccionado(null) }}
            style={{ background: 'var(--panel-solid)', border: '1px solid var(--border)', color: 'var(--text)', font: 'inherit', fontSize: 14, padding: '9px 12px', borderRadius: 'var(--radius-sm)' }}>
            {anos.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <button className={`btn ${vista === 'meses' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setVista('meses'); setMesSeleccionado(null) }}>
            {t('reportes.porMes')}
          </button>
          <button className={`btn ${vista === 'vendedores' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setVista('vendedores'); setVendedorSeleccionado(null) }}>
            {t('reportes.porVendedor')}
          </button>
          <button className={`btn ${vista === 'prereservas' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => { setVista('prereservas'); setPreMesSeleccionado(null); setPreExpSeleccionada(null) }}
            style={{ background: vista === 'prereservas' ? 'rgba(99,179,237,.85)' : '', borderColor: vista === 'prereservas' ? '#63b3ed' : '' }}>
            📋 Pre-reservas
          </button>
          <button className={`btn ${vista === 'crossselling' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => { setVista('crossselling'); setPreMesSeleccionado(null); setPreExpSeleccionada(null) }}
            style={{ background: vista === 'crossselling' ? 'rgba(99,179,237,.85)' : '', borderColor: vista === 'crossselling' ? '#63b3ed' : '' }}>
            🔀 Cross-selling
          </button>
          <button className={`btn ${vista === 'upselling' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => { setVista('upselling'); setPreMesSeleccionado(null); setPreExpSeleccionada(null) }}
            style={{ background: vista === 'upselling' ? 'rgba(99,179,237,.85)' : '', borderColor: vista === 'upselling' ? '#63b3ed' : '' }}>
            ⬆️ Upselling
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ color: 'var(--muted)', fontSize: 13 }}>Total vendido {ano}</div>
        <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 28, fontWeight: 700, color: 'var(--good)' }}>{money(totalAno)}</div>
      </div>

      {vista === 'meses' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px,1fr))', gap: 12, marginBottom: 24 }}>
            {resumenMeses.map(m => (
              <div key={m.mes}
                onClick={() => (!m.esManual || m.totalExtras > 0 || m.totalPrereservas > 0 || m.totalCross > 0 || m.totalUp > 0 || (m.esManual && m.cantidad > 0)) && seleccionarMes(m.mes)}
                style={{
                  background: mesSeleccionado === m.mes ? 'rgba(168,85,247,.15)' : 'var(--panel)',
                  border: `1px solid ${mesSeleccionado === m.mes ? 'var(--purple)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius)', padding: 16,
                  cursor: 'pointer', transition: '.15s'
                }}>
                <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: 15, marginBottom: 8 }}>
                  {m.nombre}
                  {m.esManual && <span style={{ fontSize: 10, color: 'var(--muted)', marginLeft: 6, background: 'rgba(140,108,255,.15)', padding: '2px 6px', borderRadius: 4 }}>histórico</span>}
                </div>
                <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 22, fontWeight: 700, color: 'var(--good)' }}>
                  {money(m.total)}
                </div>
                {m.totalExtras > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--purple)', marginTop: 3 }}>
                    + {money(m.totalExtras)} en extras
                  </div>
                )}
                {m.totalPrereservas > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--blue)', marginTop: 3 }}>
                    + {money(m.totalPrereservas)} en pre-reservas
                  </div>
                )}
                {m.totalCross > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--blue)', marginTop: 3 }}>
                    + {money(m.totalCross)} en cross-selling
                  </div>
                )}
                {m.totalUp > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--blue)', marginTop: 3 }}>
                    + {money(m.totalUp)} en upselling
                  </div>
                )}
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                  {m.esManual ? m.notas : `${m.cantidad} ${m.cantidad === 1 ? 'evento' : 'eventos'} · ${money(m.comision + m.comisionExtras + m.comisionPrereservas + m.comisionCross + m.comisionUp)} com.`}
                </div>
                <div style={{ fontSize: 11, color: 'var(--purple)', marginTop: 6 }}>
                  {mesSeleccionado === m.mes ? t('reportes.ocultarDetalle') : t('reportes.verDetalle')}
                </div>
              </div>
            ))}
          </div>

          <div id="detalle-mes"></div>
          {mesSeleccionado !== null && (() => {
            const m = resumenMeses.find(m => m.mes === mesSeleccionado)
            if (!m) return null
            const tieneDetalle = m.cantidad > 0 || m.extras.length > 0 || m.prereservas.length > 0 || m.cross.length > 0 || m.up.length > 0
            if (!tieneDetalle) return null
            return (
              <div>
                <h2 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 20, marginBottom: 14, color: 'var(--purple)' }}>
                  {m.nombre} {ano}
                </h2>

                {/* Tabla leads del sistema */}
                {m.cantidad > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                      Cumpleaños ({m.cantidad})
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead><tr>
                          <th>Cliente</th><th>Fecha venta</th><th>Fecha evento</th><th>Paquete</th>
                          <th>Personas</th><th>Vendedor</th><th>Monto</th><th>Comision</th>
                        </tr></thead>
                        <tbody>
                          {m.eventos.map(l => (
                            <tr key={l.id}>
                              <td data-label="Cliente" className="strong">{l.nombre}</td>
                              <td data-label="Fecha venta" style={{ color: 'var(--blue)' }}>{fmtFecha(l.fecha_venta || l.fecha)}</td>
                              <td data-label="Fecha evento" style={{ color: 'var(--muted)' }}>{fmtFecha(l.fecha)}</td>
                              <td data-label="Paquete"><span className="pkg-tag">{l.paquete}</span></td>
                              <td data-label="Personas">{l.personas}p</td>
                              <td data-label="Vendedor">{vName(l.vendedor)}</td>
                              <td data-label="Monto" style={{ color: 'var(--blue)', fontWeight: 600 }}>{money(l.monto_cerrado)}</td>
                              <td data-label="Comision" style={{ color: 'var(--good)', fontWeight: 600 }}>{money(l.comision)}</td>
                            </tr>
                          ))}
                          <tr style={{ borderTop: '2px solid var(--border)' }}>
                            <td colSpan={6} style={{ color: 'var(--muted)', fontSize: 12, padding: '12px 16px' }}>
                              Total {m.cantidad} eventos
                            </td>
                            <td style={{ color: 'var(--blue)', fontWeight: 700, padding: '12px 16px' }}>
                              {money(m.totalSistema)}
                            </td>
                            <td style={{ color: 'var(--good)', fontWeight: 700, padding: '12px 16px' }}>
                              {money(m.comision)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Tabla extras */}
                {m.extras.length > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                      ⚡ Extras ({m.extras.length})
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead><tr>
                          <th>Nombre / Descripción</th><th>Vendedor</th><th>Monto</th><th>Comisión</th><th>Notas</th>
                        </tr></thead>
                        <tbody>
                          {m.extras.map(e => (
                            <tr key={e.id}>
                              <td data-label="Nombre" className="strong">
                                <span style={{ background: 'rgba(168,85,247,.12)', color: 'var(--purple)', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, marginRight: 6 }}>EXTRA</span>
                                {e.nombre}
                              </td>
                              <td data-label="Vendedor">{vName(e.vendedor)}</td>
                              <td data-label="Monto" style={{ color: 'var(--blue)', fontWeight: 600 }}>{money(e.monto)}</td>
                              <td data-label="Comisión" style={{ color: 'var(--good)', fontWeight: 600 }}>{money(comItem(e))}</td>
                              <td data-label="Notas" style={{ color: 'var(--muted)', fontSize: 12 }}>{e.notas || '-'}</td>
                            </tr>
                          ))}
                          <tr style={{ borderTop: '2px solid var(--border)' }}>
                            <td colSpan={2} style={{ color: 'var(--muted)', fontSize: 12, padding: '12px 16px' }}>
                              Total {m.extras.length} extras
                            </td>
                            <td style={{ color: 'var(--blue)', fontWeight: 700, padding: '12px 16px' }}>
                              {money(m.totalExtras)}
                            </td>
                            <td style={{ color: 'var(--good)', fontWeight: 700, padding: '12px 16px' }}>
                              {money(m.comisionExtras)}
                            </td>
                            <td></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Tabla pre-reservas */}
                {m.prereservas.length > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                      📋 Pre-reservas ({m.prereservas.length})
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead><tr>
                          <th>Cliente</th><th>Experiencia</th><th>Personas</th><th>Vendedor</th><th>Monto</th><th>Comisión</th><th>Notas</th>
                        </tr></thead>
                        <tbody>
                          {m.prereservas.map(p => (
                            <tr key={p.id}>
                              <td data-label="Cliente" className="strong">
                                <span style={{ background: 'rgba(99,179,237,.12)', color: 'var(--blue)', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, marginRight: 6 }}>PRE</span>
                                {p.nombre}
                              </td>
                              <td data-label="Experiencia"><span className="pkg-tag">{p.experiencia}</span></td>
                              <td data-label="Personas">{p.personas}p</td>
                              <td data-label="Vendedor">{vName(p.vendedor)}</td>
                              <td data-label="Monto" style={{ color: 'var(--blue)', fontWeight: 600 }}>{money(p.monto)}</td>
                              <td data-label="Comisión" style={{ color: 'var(--good)', fontWeight: 600 }}>{money(comItem(p))}</td>
                              <td data-label="Notas" style={{ color: 'var(--muted)', fontSize: 12 }}>{p.notas || '-'}</td>
                            </tr>
                          ))}
                          <tr style={{ borderTop: '2px solid var(--border)' }}>
                            <td colSpan={4} style={{ color: 'var(--muted)', fontSize: 12, padding: '12px 16px' }}>
                              Total {m.prereservas.length} pre-reservas
                            </td>
                            <td style={{ color: 'var(--blue)', fontWeight: 700, padding: '12px 16px' }}>
                              {money(m.totalPrereservas)}
                            </td>
                            <td style={{ color: 'var(--good)', fontWeight: 700, padding: '12px 16px' }}>
                              {money(m.comisionPrereservas)}
                            </td>
                            <td></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Tabla Cross-selling */}
                {m.cross.length > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                      🔀 Cross-selling ({m.cross.length})
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead><tr>
                          <th>Cliente</th><th>Experiencia</th><th>Personas</th><th>Vendedor</th><th>Monto</th><th>Comisión</th><th>Notas</th>
                        </tr></thead>
                        <tbody>
                          {m.cross.map(p => (
                            <tr key={p.id}>
                              <td data-label="Cliente" className="strong">
                                <span style={{ background: 'rgba(99,179,237,.12)', color: 'var(--blue)', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, marginRight: 6 }}>CROSS</span>
                                {p.nombre}
                              </td>
                              <td data-label="Experiencia"><span className="pkg-tag">{p.experiencia}</span></td>
                              <td data-label="Personas">{p.personas}p</td>
                              <td data-label="Vendedor">{vName(p.vendedor)}</td>
                              <td data-label="Monto" style={{ color: 'var(--blue)', fontWeight: 600 }}>{money(p.monto)}</td>
                              <td data-label="Comisión" style={{ color: 'var(--good)', fontWeight: 600 }}>{money(comCross(p))}</td>
                              <td data-label="Notas" style={{ color: 'var(--muted)', fontSize: 12 }}>{p.notas || '-'}</td>
                            </tr>
                          ))}
                          <tr style={{ borderTop: '2px solid var(--border)' }}>
                            <td colSpan={5} style={{ color: 'var(--muted)', fontSize: 12, padding: '12px 16px' }}>
                              Total {m.cross.length} Cross-selling
                            </td>
                            <td style={{ color: 'var(--blue)', fontWeight: 700, padding: '12px 16px' }}>{money(m.totalCross)}</td>
                            <td style={{ color: 'var(--good)', fontWeight: 700, padding: '12px 16px' }}>{money(m.comisionCross)}</td>
                            <td></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Tabla Upselling */}
                {m.up.length > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                      ⬆️ Upselling ({m.up.length})
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead><tr>
                          <th>Cliente</th><th>Experiencia</th><th>Personas</th><th>Vendedor</th><th>Monto</th><th>Comisión</th><th>Notas</th>
                        </tr></thead>
                        <tbody>
                          {m.up.map(p => (
                            <tr key={p.id}>
                              <td data-label="Cliente" className="strong">
                                <span style={{ background: 'rgba(99,179,237,.12)', color: 'var(--blue)', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, marginRight: 6 }}>UP</span>
                                {p.nombre}
                              </td>
                              <td data-label="Experiencia"><span className="pkg-tag">{p.experiencia}</span></td>
                              <td data-label="Personas">{p.personas}p</td>
                              <td data-label="Vendedor">{vName(p.vendedor)}</td>
                              <td data-label="Monto" style={{ color: 'var(--blue)', fontWeight: 600 }}>{money(p.monto)}</td>
                              <td data-label="Comisión" style={{ color: 'var(--good)', fontWeight: 600 }}>{money(comItem(p))}</td>
                              <td data-label="Notas" style={{ color: 'var(--muted)', fontSize: 12 }}>{p.notas || '-'}</td>
                            </tr>
                          ))}
                          <tr style={{ borderTop: '2px solid var(--border)' }}>
                            <td colSpan={5} style={{ color: 'var(--muted)', fontSize: 12, padding: '12px 16px' }}>
                              Total {m.up.length} Upselling
                            </td>
                            <td style={{ color: 'var(--blue)', fontWeight: 700, padding: '12px 16px' }}>{money(m.totalUp)}</td>
                            <td style={{ color: 'var(--good)', fontWeight: 700, padding: '12px 16px' }}>{money(m.comisionUp)}</td>
                            <td></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Desglose por vendedor — solo octubre en adelante (mes >= 9) */}
                {m.mes >= 9 && !m.esManual && (m.cantidad > 0 || m.extras.length > 0 || m.prereservas.length > 0 || m.cross.length > 0 || m.up.length > 0) && (() => {
                  const porVend = vendedores.map(v => {
                    const suyos = m.eventos.filter(l => l.vendedor === v.id)
                    const susExtras = m.extras.filter(e => e.vendedor === v.id)
                    const susPrereservas = m.prereservas.filter(p => p.vendedor === v.id)
                    const susCross = m.cross.filter(p => p.vendedor === v.id)
                    const susUp = m.up.filter(p => p.vendedor === v.id)
                    if (suyos.length === 0 && susExtras.length === 0 && susPrereservas.length === 0 && susCross.length === 0 && susUp.length === 0) return null
                    return {
                      ...v,
                      eventos: suyos,
                      extras: susExtras,
                      prereservas: susPrereservas,
                      cross: susCross,
                      up: susUp,
                      cantidad: suyos.length,
                      total: suyos.reduce((s,l) => s+(Number(l.monto_cerrado)||0),0)
                           + susExtras.reduce((s,e) => s+(Number(e.monto)||0),0)
                           + susPrereservas.reduce((s,p) => s+(Number(p.monto)||0),0)
                           + susCross.reduce((s,p) => s+(Number(p.monto)||0),0)
                           + susUp.reduce((s,p) => s+(Number(p.monto)||0),0),
                      comisionExtras: sumCom(susExtras),
                      comisionPrereservas: sumCom(susPrereservas),
                      comisionCrossUp: sumComCross(susCross) + sumCom(susUp),
                      comision: suyos.reduce((s,l) => s+(Number(l.comision)||0),0),
                    }
                  }).filter(Boolean).sort((a,b) => b.cantidad - a.cantidad)

                  if (porVend.length === 0) return null
                  return (
                    <div style={{ marginTop: 24 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                        Desglose por vendedor
                      </div>
                      <div className="table-wrap">
                        <table>
                          <thead><tr>
                            <th>Vendedor</th><th style={{ textAlign: 'center' }}>Eventos</th><th>Total vendido</th><th>Comisión</th>
                          </tr></thead>
                          <tbody>
                            {porVend.map(v => (
                              <>
                                <tr key={v.id}>
                                  <td className="strong">{v.nombre}</td>
                                  <td style={{ textAlign: 'center' }}>
                                    <span style={{ background: 'rgba(140,108,255,.15)', color: 'var(--purple)', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: 15, borderRadius: 6, padding: '2px 10px' }}>
                                      {v.cantidad}
                                    </span>
                                  </td>
                                  <td style={{ color: 'var(--blue)', fontWeight: 600 }}>{money(v.total)}</td>
                                  <td style={{ color: 'var(--good)', fontWeight: 600 }}>{money(v.comision + v.comisionExtras + v.comisionPrereservas + v.comisionCrossUp)}</td>
                                </tr>
                                {v.eventos.map(l => (
                                  <tr key={l.id} style={{ background: 'rgba(140,108,255,.03)' }}>
                                    <td style={{ paddingLeft: 28, color: 'var(--muted)', fontSize: 12 }}>↳ {l.nombre}</td>
                                    <td style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 12 }}>{fmtFecha(l.fecha_venta || l.fecha)}</td>
                                    <td style={{ color: 'var(--blue)', fontSize: 12 }}>{money(l.monto_cerrado)}</td>
                                    <td style={{ color: 'var(--good)', fontSize: 12 }}>{money(l.comision)}</td>
                                  </tr>
                                ))}
                                {v.extras.map(e => (
                                  <tr key={e.id} style={{ background: 'rgba(168,85,247,.04)' }}>
                                    <td style={{ paddingLeft: 28, color: 'var(--muted)', fontSize: 12 }}>
                                      <span style={{ background: 'rgba(168,85,247,.15)', color: 'var(--purple)', fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 3, marginRight: 5 }}>EXTRA</span>
                                      {e.nombre}
                                    </td>
                                    <td style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 12 }}>—</td>
                                    <td style={{ color: 'var(--blue)', fontSize: 12 }}>{money(e.monto)}</td>
                                    <td style={{ color: 'var(--good)', fontSize: 12 }}>{money(comItem(e))}</td>
                                  </tr>
                                ))}
                                {v.prereservas.map(p => (
                                  <tr key={p.id} style={{ background: 'rgba(99,179,237,.04)' }}>
                                    <td style={{ paddingLeft: 28, color: 'var(--muted)', fontSize: 12 }}>
                                      <span style={{ background: 'rgba(99,179,237,.15)', color: 'var(--blue)', fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 3, marginRight: 5 }}>PRE</span>
                                      {p.nombre}
                                    </td>
                                    <td style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 12 }}>{p.experiencia}</td>
                                    <td style={{ color: 'var(--blue)', fontSize: 12 }}>{money(p.monto)}</td>
                                    <td style={{ color: 'var(--good)', fontSize: 12 }}>{money(comItem(p))}</td>
                                  </tr>
                                ))}
                                {v.cross.map(p => (
                                  <tr key={p.id} style={{ background: 'rgba(99,179,237,.04)' }}>
                                    <td style={{ paddingLeft: 28, color: 'var(--muted)', fontSize: 12 }}>
                                      <span style={{ background: 'rgba(99,179,237,.15)', color: 'var(--blue)', fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 3, marginRight: 5 }}>CROSS</span>
                                      {p.nombre}
                                    </td>
                                    <td style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 12 }}>{p.experiencia}</td>
                                    <td style={{ color: 'var(--blue)', fontSize: 12 }}>{money(p.monto)}</td>
                                    <td style={{ color: 'var(--good)', fontSize: 12 }}>{money(comCross(p))}</td>
                                  </tr>
                                ))}
                                {v.up.map(p => (
                                  <tr key={p.id} style={{ background: 'rgba(99,179,237,.04)' }}>
                                    <td style={{ paddingLeft: 28, color: 'var(--muted)', fontSize: 12 }}>
                                      <span style={{ background: 'rgba(99,179,237,.15)', color: 'var(--blue)', fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 3, marginRight: 5 }}>UP</span>
                                      {p.nombre}
                                    </td>
                                    <td style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 12 }}>{p.experiencia}</td>
                                    <td style={{ color: 'var(--blue)', fontSize: 12 }}>{money(p.monto)}</td>
                                    <td style={{ color: 'var(--good)', fontSize: 12 }}>{money(comItem(p))}</td>
                                  </tr>
                                ))}
                              </>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )
                })()}
              </div>
            )
          })()}
        </div>
      )}

      {vista === 'vendedores' && (
        <div>
          <div className="table-wrap" style={{ marginBottom: 20 }}>
            <table>
              <thead><tr>
                <th>Vendedor</th><th>Eventos</th><th>Extras</th><th>Pre-reservas</th><th>Cross-selling</th><th>Upselling</th><th>Total vendido</th><th>Comision</th>
              </tr></thead>
              <tbody>
                {resumenVendedores.length === 0 ? (
                  <tr><td colSpan={8} className="empty">No hay ventas cerradas en {ano}.</td></tr>
                ) : resumenVendedores.map(v => (
                  <>
                    <tr key={v.id}
                      onClick={() => seleccionarVendedor(v.id)}
                      style={{ cursor: 'pointer', background: vendedorSeleccionado === v.id ? 'rgba(168,85,247,.08)' : '' }}>
                      <td data-label="Vendedor">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ color: 'var(--muted)', fontSize: 12 }}>{vendedorSeleccionado === v.id ? '▼' : '▶'}</span>
                          <strong>{v.nombre}</strong>
                        </div>
                      </td>
                      <td data-label="Eventos">{v.cantidadAno}</td>
                      <td data-label="Extras">
                        {v.cantidadExtrasAno > 0
                          ? <span style={{ color: 'var(--purple)', fontWeight: 600 }}>{v.cantidadExtrasAno} <span style={{ fontSize: 11, fontWeight: 400 }}>({money(v.totalExtrasAno)})</span></span>
                          : <span style={{ color: 'var(--muted)' }}>—</span>}
                      </td>
                      <td data-label="Pre-reservas">
                        {v.cantidadPrereservasAno > 0
                          ? <span style={{ color: 'var(--blue)', fontWeight: 600 }}>{v.cantidadPrereservasAno} <span style={{ fontSize: 11, fontWeight: 400 }}>({money(v.totalPrereservasAno)})</span></span>
                          : <span style={{ color: 'var(--muted)' }}>—</span>}
                      </td>
                      <td data-label="Cross-selling">
                        {v.cantidadCrossAno > 0
                          ? <span style={{ color: 'var(--blue)', fontWeight: 600 }}>{v.cantidadCrossAno} <span style={{ fontSize: 11, fontWeight: 400 }}>({money(v.totalCrossAno)})</span></span>
                          : <span style={{ color: 'var(--muted)' }}>—</span>}
                      </td>
                      <td data-label="Upselling">
                        {v.cantidadUpAno > 0
                          ? <span style={{ color: 'var(--blue)', fontWeight: 600 }}>{v.cantidadUpAno} <span style={{ fontSize: 11, fontWeight: 400 }}>({money(v.totalUpAno)})</span></span>
                          : <span style={{ color: 'var(--muted)' }}>—</span>}
                      </td>
                      <td data-label="Total" style={{ color: 'var(--blue)', fontWeight: 600 }}>{money(v.totalAno)}</td>
                      <td data-label="Comision" style={{ color: 'var(--good)', fontWeight: 600 }}>{money(v.comisionAno + v.comisionExtrasAno + v.comisionPrereservasAno + v.comisionCrossUpAno)}</td>
                    </tr>
                    {vendedorSeleccionado === v.id && (
                      <tr key={v.id + '-detail'} id="detalle-vendedor">
                        <td colSpan={8} style={{ padding: 0, background: 'rgba(140,108,255,.04)' }}>
                          {v.porMes.map(m => (
                            <div key={m.mes} style={{ borderBottom: '1px solid var(--border)', padding: '12px 24px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: 15 }}>{m.nombre}</span>
                                <span style={{ display: 'flex', gap: 20 }}>
                                  <span style={{ color: 'var(--blue)', fontWeight: 600 }}>{money(m.total)}</span>
                                  <span style={{ color: 'var(--good)', fontWeight: 600 }}>{money(m.comision + m.comisionExtras + m.comisionPrereservas + m.comisionCrossUp)} com.</span>
                                </span>
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>
                                Comisión: eventos {money(m.comision)} · extras {money(m.comisionExtras)} · pre-reservas {money(m.comisionPrereservas)} · cross/up {money(m.comisionCrossUp)}
                                <span style={{ marginLeft: 6, opacity: .8 }}>(monto ÷ 1.07 × {Number(v.comision_pct ?? 10)}%)</span>
                              </div>
                              <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                                <tbody>
                                  {m.eventos.map(l => (
                                    <tr key={l.id} style={{ borderBottom: '1px solid rgba(140,108,255,.06)' }}>
                                      <td style={{ padding: '6px 0', fontWeight: 600 }}>{l.nombre}</td>
                                      <td style={{ padding: '6px 8px', color: 'var(--blue)' }}>{fmtFecha(l.fecha_venta || l.fecha)}</td>
                                      <td style={{ padding: '6px 8px' }}><span className="pkg-tag">{l.paquete}</span></td>
                                      <td style={{ padding: '6px 8px', color: 'var(--muted)' }}>{l.personas}p</td>
                                      <td style={{ padding: '6px 8px', color: 'var(--blue)', fontWeight: 600 }}>{money(l.monto_cerrado)}</td>
                                    </tr>
                                  ))}
                                  {m.extras.map(e => (
                                    <tr key={e.id} style={{ borderBottom: '1px solid rgba(140,108,255,.06)', background: 'rgba(168,85,247,.04)' }}>
                                      <td style={{ padding: '6px 0', fontWeight: 600 }}>
                                        <span style={{ background: 'rgba(168,85,247,.15)', color: 'var(--purple)', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 3, marginRight: 5 }}>EXTRA</span>
                                        {e.nombre}
                                      </td>
                                      <td style={{ padding: '6px 8px', color: 'var(--muted)', fontSize: 11 }}>{e.notas || '—'}</td>
                                      <td colSpan={2}></td>
                                      <td style={{ padding: '6px 8px', color: 'var(--blue)', fontWeight: 600 }}>{money(e.monto)}</td>
                                    </tr>
                                  ))}
                                  {m.prereservas.map(p => (
                                    <tr key={p.id} style={{ borderBottom: '1px solid rgba(99,179,237,.06)', background: 'rgba(99,179,237,.04)' }}>
                                      <td style={{ padding: '6px 0', fontWeight: 600 }}>
                                        <span style={{ background: 'rgba(99,179,237,.15)', color: 'var(--blue)', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 3, marginRight: 5 }}>PRE</span>
                                        {p.nombre}
                                      </td>
                                      <td style={{ padding: '6px 8px', color: 'var(--muted)', fontSize: 11 }}>{p.experiencia}</td>
                                      <td colSpan={2}></td>
                                      <td style={{ padding: '6px 8px', color: 'var(--blue)', fontWeight: 600 }}>{money(p.monto)}</td>
                                    </tr>
                                  ))}
                                  {m.cross.map(p => (
                                    <tr key={p.id} style={{ borderBottom: '1px solid rgba(99,179,237,.06)', background: 'rgba(99,179,237,.04)' }}>
                                      <td style={{ padding: '6px 0', fontWeight: 600 }}>
                                        <span style={{ background: 'rgba(99,179,237,.15)', color: 'var(--blue)', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 3, marginRight: 5 }}>CROSS</span>
                                        {p.nombre}
                                      </td>
                                      <td style={{ padding: '6px 8px', color: 'var(--muted)', fontSize: 11 }}>{p.experiencia}</td>
                                      <td colSpan={2}></td>
                                      <td style={{ padding: '6px 8px', color: 'var(--blue)', fontWeight: 600 }}>{money(p.monto)}</td>
                                    </tr>
                                  ))}
                                  {m.up.map(p => (
                                    <tr key={p.id} style={{ borderBottom: '1px solid rgba(99,179,237,.06)', background: 'rgba(99,179,237,.04)' }}>
                                      <td style={{ padding: '6px 0', fontWeight: 600 }}>
                                        <span style={{ background: 'rgba(99,179,237,.15)', color: 'var(--blue)', fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 3, marginRight: 5 }}>UP</span>
                                        {p.nombre}
                                      </td>
                                      <td style={{ padding: '6px 8px', color: 'var(--muted)', fontSize: 11 }}>{p.experiencia}</td>
                                      <td colSpan={2}></td>
                                      <td style={{ padding: '6px 8px', color: 'var(--blue)', fontWeight: 600 }}>{money(p.monto)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ))}
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {['prereservas', 'crossselling', 'upselling'].includes(vista) && (() => {
        const fuente = vista === 'prereservas' ? prereservasArr : vista === 'crossselling' ? crossArr : upArr
        const tipoNombre = vista === 'prereservas' ? 'Pre-reservas' : vista === 'crossselling' ? 'Cross-selling' : 'Upselling'
        const preAnoFiltradas = fuente.filter(p => p.ano === ano)

        const mesesConPre = []
        for (let i = 0; i < 12; i++) {
          const preDelMes = preAnoFiltradas.filter(p => p.mes === i + 1)
          if (preDelMes.length > 0) {
            mesesConPre.push({ mesIdx: i, nombre: MESES[i], prereservas: preDelMes })
          }
        }

        if (mesesConPre.length === 0) {
          return (
            <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>
              No hay registros de {tipoNombre} en {ano}.
            </div>
          )
        }

        const mesActivo = preMesSeleccionado !== null && mesesConPre.find(m => m.mesIdx === preMesSeleccionado)
          ? preMesSeleccionado
          : mesesConPre[0].mesIdx

        const mesData = mesesConPre.find(m => m.mesIdx === mesActivo)
        const preDelMesActivo = mesData ? mesData.prereservas : []

        const experiencias = [...new Set(preDelMesActivo.map(p => p.experiencia).filter(Boolean))].sort()
        const expActiva = preExpSeleccionada && experiencias.includes(preExpSeleccionada)
          ? preExpSeleccionada
          : experiencias[0] || null

        const preDeExp = expActiva ? preDelMesActivo.filter(p => p.experiencia === expActiva) : []
        const totalMonto = preDeExp.reduce((s, p) => s + (Number(p.monto) || 0), 0)
        const totalGeneral = preDelMesActivo.reduce((s, p) => s + (Number(p.monto) || 0), 0)

        return (
          <div>
            {/* Month tabs */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
              {mesesConPre.map(m => (
                <button
                  key={m.mesIdx}
                  onClick={() => { setPreMesSeleccionado(m.mesIdx); setPreExpSeleccionada(null) }}
                  style={{
                    padding: '8px 18px', borderRadius: 'var(--radius-sm)', fontSize: 14, fontWeight: 600,
                    cursor: 'pointer', border: '1px solid',
                    background: mesActivo === m.mesIdx ? 'rgba(99,179,237,.2)' : 'var(--panel)',
                    borderColor: mesActivo === m.mesIdx ? '#63b3ed' : 'var(--border)',
                    color: mesActivo === m.mesIdx ? '#63b3ed' : 'var(--text)',
                    transition: '.15s'
                  }}>
                  {m.nombre}
                  <span style={{
                    marginLeft: 7,
                    background: mesActivo === m.mesIdx ? 'rgba(99,179,237,.3)' : 'rgba(140,108,255,.12)',
                    color: mesActivo === m.mesIdx ? '#63b3ed' : 'var(--muted)',
                    fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 10
                  }}>
                    {m.prereservas.length}
                  </span>
                </button>
              ))}
            </div>

            {/* Summary card for the month */}
            <div className="card" style={{ marginBottom: 20, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ color: 'var(--muted)', fontSize: 13 }}>{MESES[mesActivo]} {ano} — {tipoNombre} total</div>
                <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 24, fontWeight: 700, color: '#63b3ed' }}>{money(totalGeneral)}</div>
              </div>
              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                {experiencias.map(exp => {
                  const expPre = preDelMesActivo.filter(p => p.experiencia === exp)
                  const expMonto = expPre.reduce((s, p) => s + (Number(p.monto) || 0), 0)
                  return (
                    <div key={exp} style={{ textAlign: 'center', cursor: 'pointer' }} onClick={() => setPreExpSeleccionada(exp)}>
                      <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em' }}>{exp}</div>
                      <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: 18, color: '#63b3ed' }}>{money(expMonto)}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{expPre.length} registro{expPre.length !== 1 ? 's' : ''}</div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Experiencia sub-tabs */}
            {experiencias.length > 0 && (
              <div>
                <div style={{ display: 'flex', gap: 0, flexWrap: 'wrap', marginBottom: 0, borderBottom: '2px solid var(--border)' }}>
                  {experiencias.map(exp => (
                    <button
                      key={exp}
                      onClick={() => setPreExpSeleccionada(exp)}
                      style={{
                        padding: '10px 22px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
                        border: 'none', background: 'transparent',
                        borderBottom: expActiva === exp ? '2px solid #63b3ed' : '2px solid transparent',
                        color: expActiva === exp ? '#63b3ed' : 'var(--muted)',
                        marginBottom: -2, transition: '.15s'
                      }}>
                      {exp}
                      <span style={{
                        marginLeft: 6, fontSize: 11, padding: '1px 7px', borderRadius: 10, fontWeight: 700,
                        background: expActiva === exp ? 'rgba(99,179,237,.2)' : 'rgba(140,108,255,.1)',
                        color: expActiva === exp ? '#63b3ed' : 'var(--muted)'
                      }}>
                        {preDelMesActivo.filter(p => p.experiencia === exp).length}
                      </span>
                    </button>
                  ))}
                </div>

                {expActiva && (
                  <div style={{ paddingTop: 20 }}>
                    {/* KPI summary */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 20 }}>
                      {[
                        { label: 'Cantidad', value: preDeExp.length, color: '#63b3ed', fmt: v => v },
                        { label: 'Total monto', value: totalMonto, color: 'var(--good)', fmt: money },
                      ].map(kpi => (
                        <div key={kpi.label} className="card" style={{ padding: '14px 18px', textAlign: 'center' }}>
                          <div style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 4 }}>{kpi.label}</div>
                          <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 22, fontWeight: 700, color: kpi.color }}>
                            {kpi.fmt(kpi.value)}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="table-wrap">
                      <table>
                        <thead><tr>
                          <th>#</th><th>Cliente</th><th>Vendedor</th><th>Monto</th><th>Notas</th>
                        </tr></thead>
                        <tbody>
                          {preDeExp.map((p, idx) => (
                            <tr key={p.id}>
                              <td style={{ color: 'var(--muted)', fontSize: 12 }}>{idx + 1}</td>
                              <td data-label="Cliente" className="strong">{p.nombre}</td>
                              <td data-label="Vendedor">{vName(p.vendedor)}</td>
                              <td data-label="Monto" style={{ color: '#63b3ed', fontWeight: 600 }}>{money(p.monto)}</td>
                              <td data-label="Notas" style={{ color: 'var(--muted)', fontSize: 12, maxWidth: 300 }}>
                                {p.notas ? p.notas.split('\n').slice(0, 3).join(' · ') : '—'}
                              </td>
                            </tr>
                          ))}
                          <tr style={{ borderTop: '2px solid var(--border)', background: 'rgba(99,179,237,.05)' }}>
                            <td colSpan={3} style={{ color: 'var(--muted)', fontSize: 12, padding: '12px 16px', fontWeight: 600 }}>
                              TOTAL — {expActiva}
                            </td>
                            <td style={{ color: '#63b3ed', fontWeight: 700, padding: '12px 16px' }}>{money(totalMonto)}</td>
                            <td></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })()}

    </section>
  )
}
