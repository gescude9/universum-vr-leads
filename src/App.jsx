import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase, supabaseConfigurado } from './supabaseClient'
import {
  getLeads, getVendedores,
  createLead, updateLead, deleteLead,
  createVendedor, updateVendedor, deleteVendedor,
} from './lib/data'
import { getLeadsSheet, updateLeadSheet, deleteLeadSheet } from './lib/dataSheet'
import { getExtras, createExtra, updateExtra, deleteExtra } from './lib/dataExtras'
import { getPrereservas, createPrereserva, updatePrereserva, deletePrereserva } from './lib/dataPrereservas'
import { getCrossSelling, createCrossSelling, updateCrossSelling, deleteCrossSelling } from './lib/dataCrossSelling'
import { getUpselling, createUpselling, updateUpselling, deleteUpselling } from './lib/dataUpselling'
import LeadsSheet from './components/LeadsSheet'
import { COMISION } from './constants'
import { ultimaHoraInicio, hayConflicto, comisionDe, pctDe } from './lib/helpers'

import { useTranslation } from 'react-i18next'
import { useGoogleCalendar } from './hooks/useGoogleCalendar'
import GoogleCalendarBtn from './components/GoogleCalendarBtn'
import ImportGoogleCalendar from './components/ImportGoogleCalendar'
import ImportGoogleSheets from './components/ImportGoogleSheets'
import Auth from './components/Auth'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import Leads from './components/Leads'
import LeadModal from './components/LeadModal'
import Vendedores from './components/Vendedores'
import VendedorModal from './components/VendedorModal'
import Calendario from './components/Calendario'
import Reportes from './components/Reportes'
import Extras, { ExtraModal } from './components/Extras'
import Prereservas, { PrereservaModal } from './components/Prereservas'
import CrossSelling, { CrossSellingModal } from './components/CrossSelling'
import Upselling, { UpsellingModal } from './components/Upselling'
import GiftCards from './components/GiftCards'
import Analitica from './components/Analitica'
import Toast from './components/Toast'

export default function App() {
  const { t } = useTranslation()

  const gcal = useGoogleCalendar()
  const [session, setSession] = useState(null)
  const isViewer = session?.user?.user_metadata?.rol === "viewer" || session?.user?.app_metadata?.rol === "viewer"
  // Cuentas que no ven la sección Analítica
  const SIN_ANALITICA = ['reynaldo@universumvr.com', 'reyoehp98@gmail.com']
  const puedeVerAnalitica = !SIN_ANALITICA.includes((session?.user?.email || '').toLowerCase())
  const [authReady, setAuthReady] = useState(false)

  const [leads, setLeads] = useState([])
  const [leadsSheet, setLeadsSheet] = useState([])
  const [vendedores, setVendedores] = useState([])
  const [extras, setExtras] = useState([])
  const [prereservas, setPrereservas] = useState([])
  // Comisión siempre recalculada con la misma fórmula (monto ÷ 1.07 × %), sin depender del valor guardado
  const leadsC = useMemo(() => leads.map(l => ({
    ...l,
    comision: l.estado === 'Cerrado' ? comisionDe(l.monto_cerrado, pctDe(vendedores, l.vendedor)) : 0,
  })), [leads, vendedores])
  const [crossSelling, setCrossSelling] = useState([])
  const [upselling, setUpselling] = useState([])
  const [dataReady, setDataReady] = useState(false)

  const [view, setView] = useState('dashboard')
  const [leadModal, setLeadModal] = useState(null)
  const [importModal, setImportModal] = useState(false)
  const [sheetsModal, setSheetsModal] = useState(false)
  const [extraModal, setExtraModal] = useState(null)
  const [prModal, setPrModal] = useState(null)
  const [crossModal, setCrossModal] = useState(null)
  const [upModal, setUpModal] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [filtroEstadoLeads, setFiltroEstadoLeads] = useState("")
  const [vendModal, setVendModal] = useState(null)
  const [saving, setSaving] = useState(false)

  const [toast, setToast] = useState({ msg: '', type: 'ok', show: false })
  const timer = useRef()

  function notify(msg, type = 'ok') {
    setToast({ msg, type, show: true })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 2800)
  }

  // ---------- Sesión ----------
  useEffect(() => {
    if (!supabaseConfigurado) {
      setAuthReady(true)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  // ---------- Carga de datos + Realtime ----------
  useEffect(() => {
    if (!session) return
    let activo = true
    ;(async () => {
      try {
        const [v, l, ex, pr, cs, up] = await Promise.all([getVendedores(), getLeads(), getExtras(), getPrereservas(), getCrossSelling(), getUpselling()])
        if (!activo) return
        setVendedores(v)
        setLeads(l)
        setExtras(ex)
        setPrereservas(pr)
        setCrossSelling(cs)
        setUpselling(up)
      } catch (e) {
        notify(t('common.errorDatos', { msg: e.message }), 'bad')
      } finally {
        if (activo) setDataReady(true)
      }
      try {
        const ls = await getLeadsSheet()
        if (activo) setLeadsSheet(ls)
      } catch (e) {
        console.warn('leads_sheet no disponible aún:', e.message)
      }
    })()

    const channel = supabase
      .channel('universum-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' },
        () => { getLeads().then(l => setLeads(l)) })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leads_sheet' },
        () => { getLeadsSheet().then(ls => setLeadsSheet(ls)) })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vendedores' },
        () => { getVendedores().then(v => setVendedores(v)) })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'extras' },
        () => { getExtras().then(ex => setExtras(ex)) })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'prereservas' },
        () => { getPrereservas().then(pr => setPrereservas(pr)) })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cross_selling' },
        () => { getCrossSelling().then(cs => setCrossSelling(cs)) })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'upselling' },
        () => { getUpselling().then(up => setUpselling(up)) })
      .subscribe()

    return () => {
      activo = false
      supabase.removeChannel(channel)
    }
  }, [session])

  const reloadLeads = async () => setLeads(await getLeads())
  const reloadLeadsSheet = async () => setLeadsSheet(await getLeadsSheet())
  const reloadVend = async () => setVendedores(await getVendedores())
  const reloadExtras = async () => setExtras(await getExtras())
  const reloadPrereservas = async () => setPrereservas(await getPrereservas())
  const reloadCrossSelling = async () => setCrossSelling(await getCrossSelling())
  const reloadUpselling = async () => setUpselling(await getUpselling())

  // ---------- Importar desde Google Calendar ----------
  async function onImportarLead(payload) {
    try {
      await createLead(payload)
    } catch(e) {
      console.error('Error importando lead:', e)
    }
  }

  // ---------- Sincronizar con Google Sheets ----------
  async function onSincronizarSheets(nuevos, actualizados) {
    let countNuevos = 0, countActualizados = 0
    try {
      if (nuevos.length > 0) {
        const { error } = await supabase.from('leads_sheet').insert(nuevos)
        if (error) console.error('Error inserción masiva:', error)
        else countNuevos = nuevos.length
      }
      for (const lead of actualizados) {
        try {
          await updateLeadSheet(lead._id, { estado: lead.estado, monto_venta: lead.monto_venta, notas: lead.notas })
          countActualizados++
        } catch(e) { console.error('actualizado:', e) }
      }
    } catch(e) {
      console.error('Error sincronizando:', e)
    }
    await reloadLeadsSheet()
    return { nuevos: countNuevos, actualizados: countActualizados }
  }

  async function onDeleteLeadSheet(lead) {
    if (!confirm(`¿Eliminar el lead de "${lead.nombre}"?`)) return
    try { await deleteLeadSheet(lead.id); await reloadLeadsSheet() } catch(e) { notify('Error: ' + e.message, 'bad') }
  }

  // ---------- Handlers de leads ----------
  function openNewLead(preset) { setLeadModal({ lead: null, preset: preset || null }) }
  function openEditLead(lead) { setLeadModal({ lead, preset: null }) }

  async function onSaveLead(payload, id) {
    if (!payload.nombre) { notify(t('leadModal.errorNombre'), 'bad'); return false }
    if (!payload.telefono) { notify(t('leadModal.errorTelefono'), 'bad'); return false }

    if (payload.fecha && payload.hora) {
      if (parseInt(payload.hora) > ultimaHoraInicio(payload.fecha)) {
        notify(t('leadModal.errorHora'), 'bad'); return false
      }
    }
    if (payload.estado === 'Cerrado' && (Number(payload.monto_cerrado) || 0) <= 0) {
      notify(t('leadModal.errorCerrado'), 'bad'); return false
    }

    payload.comision =
      payload.estado === 'Cerrado'
        ? comisionDe(payload.monto_cerrado, pctDe(vendedores, payload.vendedor))
        : 0
    if (payload.estado === 'Cerrado' && !payload.fecha_venta) {
      const ahora = new Date()
      const panama = new Date(ahora.toLocaleString('en-US', { timeZone: 'America/Panama' }))
      const y = panama.getFullYear()
      const m = String(panama.getMonth() + 1).padStart(2, '0')
      const d = String(panama.getDate()).padStart(2, '0')
      payload.fecha_venta = `${y}-${m}-${d}`
    }
    if (payload.estado !== 'Cerrado') {
      payload.fecha_venta = null
    }

    try {
      setSaving(true)
      const vNombre = vendedores.find(v => v.id === payload.vendedor)?.nombre || ''

      if (id) {
        const leadExistente = leads.find(l => l.id === id)
        await updateLead(id, payload)

        if (gcal.conectado && payload.fecha && payload.hora) {
          if (payload.estado === 'Cerrado') {
            if (leadExistente?.google_event_id) {
              await gcal.actualizarEvento(leadExistente.google_event_id, payload, vNombre)
            } else {
              const eventId = await gcal.crearEvento(payload, vNombre)
              if (eventId) await updateLead(id, { google_event_id: eventId })
            }
          } else if (leadExistente?.google_event_id) {
            await gcal.eliminarEvento(leadExistente.google_event_id)
            await updateLead(id, { google_event_id: null })
          }
        }
      } else {
        const nuevo = await createLead(payload)

        if (gcal.conectado && payload.estado === 'Cerrado' && payload.fecha && payload.hora) {
          const eventId = await gcal.crearEvento(payload, vNombre)
          if (eventId && nuevo?.id) await updateLead(nuevo.id, { google_event_id: eventId })
        }
      }

      await reloadLeads()
      notify(id ? t('leadModal.exitoActualizado') : t('leadModal.exitoCreado'), 'ok')
      return true
    } catch (e) {
      notify(t('leadModal.errorGuardar', { msg: e.message }), 'bad')
      return false
    } finally {
      setSaving(false)
    }
  }

  async function onDeleteLead(lead) {
    if (!confirm(t('common.confirmarEliminarLead', { nombre: lead.nombre }))) return
    try {
      await deleteLead(lead.id)
      await reloadLeads()
      notify(t('common.leadEliminado'), 'ok')
    } catch (e) {
      notify(t('common.errorEliminar', { msg: e.message }), 'bad')
    }
  }

  // ---------- Handlers de vendedores ----------
  async function onSaveVend(payload, id) {
    if (!payload.nombre) { notify(t('vendedorModal.errorNombre'), 'bad'); return false }
    try {
      setSaving(true)
      if (id) await updateVendedor(id, payload)
      else await createVendedor(payload)
      await reloadVend()
      notify(id ? t('vendedorModal.exitoActualizado') : t('vendedorModal.exitoCreado'), 'ok')
      return true
    } catch (e) {
      notify('Error: ' + e.message, 'bad')
      return false
    } finally {
      setSaving(false)
    }
  }

  async function onDeleteVend(v) {
    const asignados = leads.filter((l) => l.vendedor === v.id).length
    const msg = asignados
      ? `"${v.nombre}" tiene ${asignados} lead(s) asignado(s). Quedarán sin vendedor. ¿Eliminar?`
      : `¿Eliminar al vendedor "${v.nombre}"?`
    if (!confirm(msg)) return
    try {
      await deleteVendedor(v.id)
      await Promise.all([reloadVend(), reloadLeads()])
      notify(t('common.vendedorEliminado'), 'ok')
    } catch (e) {
      notify('Error: ' + e.message, 'bad')
    }
  }

  // ---------- Handlers de extras ----------
  async function onSaveExtra(payload, id) {
    try {
      setSaving(true)
      if (id) await updateExtra(id, payload)
      else await createExtra(payload)
      await reloadExtras()
      notify(id ? 'Extra actualizado' : 'Extra creado', 'ok')
      return true
    } catch (e) {
      notify('Error: ' + e.message, 'bad')
      return false
    } finally {
      setSaving(false)
    }
  }

  async function onDeleteExtra(extra) {
    if (!confirm(`¿Eliminar el extra "${extra.nombre}"?`)) return
    try {
      await deleteExtra(extra.id)
      await reloadExtras()
      notify('Extra eliminado', 'ok')
    } catch (e) {
      notify('Error: ' + e.message, 'bad')
    }
  }

  // ---------- Handlers de pre-reservas ----------
  async function onSavePr(payload, id) {
    try {
      setSaving(true)
      if (id) await updatePrereserva(id, payload)
      else await createPrereserva(payload)
      await reloadPrereservas()
      notify(id ? 'Pre-reserva actualizada' : 'Pre-reserva creada', 'ok')
      return true
    } catch (e) {
      notify('Error: ' + e.message, 'bad')
      return false
    } finally {
      setSaving(false)
    }
  }

  async function onDeletePr(pr) {
    if (!confirm(`¿Eliminar la pre-reserva de "${pr.nombre}"?`)) return
    try {
      await deletePrereserva(pr.id)
      await reloadPrereservas()
      notify('Pre-reserva eliminada', 'ok')
    } catch (e) {
      notify('Error: ' + e.message, 'bad')
    }
  }


  // ---------- Handlers de cross-selling ----------
  async function onSaveCrossSelling(payload, id) {
    try {
      setSaving(true)
      if (id) await updateCrossSelling(id, payload)
      else await createCrossSelling(payload)
      await reloadCrossSelling()
      notify(id ? 'Cross-selling actualizado' : 'Cross-selling creado', 'ok')
      return true
    } catch (e) {
      notify('Error: ' + e.message, 'bad')
      return false
    } finally {
      setSaving(false)
    }
  }

  async function onDeleteCrossSelling(item) {
    if (!confirm(`¿Eliminar el cross-selling de "${item.nombre}"?`)) return
    try {
      await deleteCrossSelling(item.id)
      await reloadCrossSelling()
      notify('Cross-selling eliminado', 'ok')
    } catch (e) {
      notify('Error: ' + e.message, 'bad')
    }
  }

  // ---------- Handlers de upselling ----------
  async function onSaveUpselling(payload, id) {
    try {
      setSaving(true)
      if (id) await updateUpselling(id, payload)
      else await createUpselling(payload)
      await reloadUpselling()
      notify(id ? 'Upselling actualizado' : 'Upselling creado', 'ok')
      return true
    } catch (e) {
      notify('Error: ' + e.message, 'bad')
      return false
    } finally {
      setSaving(false)
    }
  }

  async function onDeleteUpselling(item) {
    if (!confirm(`¿Eliminar el upselling de "${item.nombre}"?`)) return
    try {
      await deleteUpselling(item.id)
      await reloadUpselling()
      notify('Upselling eliminado', 'ok')
    } catch (e) {
      notify('Error: ' + e.message, 'bad')
    }
  }

  async function logout() {
    await supabase.auth.signOut()
    setDataReady(false)
    setLeads([])
    setVendedores([])
    setExtras([])
    setPrereservas([])
    setCrossSelling([])
    setUpselling([])
  }

  // ---------- Render ----------
  if (!authReady) {
    return (
      <div className="center-screen">
        <div><div className="spinner"></div><div className="loading-text">{t('common.cargando')}</div></div>
      </div>
    )
  }

  if (!session) return <Auth />

  if (!dataReady) {
    return (
      <div className="center-screen">
        <div><div className="spinner"></div><div className="loading-text">{t('common.cargandoDatos')}</div></div>
      </div>
    )
  }

  return (
    <>
      <div className="app">
        <Sidebar
          view={view}
          setView={setView}
          email={session.user?.email}
          puedeVerAnalitica={puedeVerAnalitica}
          isViewer={isViewer}
          onLogout={logout}
          gcal={gcal}
          onImportar={() => setImportModal(true)}
          onSheetsImport={() => setSheetsModal(true)}
          onSyncDirect={async () => { setSyncing(true); setSheetsModal(true); setSyncing(false) }}
        />
        <main className="main">
          {view === 'dashboard' && (
            <Dashboard leads={leadsC} vendedores={vendedores} extras={extras} prereservas={prereservas} crossSelling={crossSelling} upselling={upselling} onNewLead={() => openNewLead()} isViewer={isViewer} setView={setView} setFiltroEstado={setFiltroEstadoLeads} />
          )}
          {view === 'leads' && (
            <Leads
              leads={leadsC}
              vendedores={vendedores}
              prereservas={prereservas}
              onNew={() => openNewLead()}
              isViewer={isViewer}
              onEdit={openEditLead}
              onDelete={onDeleteLead}
            />
          )}
          {view === 'leadssheet' && (
            <LeadsSheet
              leads={leadsSheet}
              onSync={() => setSheetsModal(true)}
              onDelete={onDeleteLeadSheet}
              syncing={syncing}
            />
          )}
          {view === 'vendedores' && (
            <Vendedores
              vendedores={vendedores}
              leads={leadsC}
              onNew={() => setVendModal({ vendedor: null })}
              isViewer={isViewer}
              onEdit={(v) => setVendModal({ vendedor: v })}
              onDelete={onDeleteVend}
            />
          )}
          {view === 'reportes' && (
            <Reportes leads={leadsC} vendedores={vendedores} extras={extras} prereservas={prereservas} crossSelling={crossSelling} upselling={upselling} />
          )}
          {view === 'calendario' && (
            <Calendario leads={leads} onNew={openNewLead} onEdit={openEditLead} isViewer={isViewer} />
          )}
          {view === 'extras' && (
            <Extras
              extras={extras}
              vendedores={vendedores}
              onNew={() => setExtraModal({ extra: null })}
              onEdit={(e) => setExtraModal({ extra: e })}
              onDelete={onDeleteExtra}
              isViewer={isViewer}
            />
          )}
          {view === 'prereservas' && (
            <Prereservas
              prereservas={prereservas}
              vendedores={vendedores}
              onNew={() => setPrModal({ pr: null })}
              onEdit={(p) => setPrModal({ pr: p })}
              onDelete={onDeletePr}
              isViewer={isViewer}
            />
          )}
          {view === 'crossselling' && (
            <CrossSelling
              crossSelling={crossSelling}
              vendedores={vendedores}
              onNew={() => setCrossModal({ item: null })}
              onEdit={(p) => setCrossModal({ item: p })}
              onDelete={onDeleteCrossSelling}
              isViewer={isViewer}
            />
          )}
          {view === 'upselling' && (
            <Upselling
              upselling={upselling}
              vendedores={vendedores}
              onNew={() => setUpModal({ item: null })}
              onEdit={(p) => setUpModal({ item: p })}
              onDelete={onDeleteUpselling}
              isViewer={isViewer}
            />
          )}
          {view === 'giftcards' && (
            <GiftCards isViewer={isViewer} />
          )}
          {view === 'analitica' && puedeVerAnalitica && (
            <Analitica leads={leadsC} vendedores={vendedores} prereservas={prereservas} extras={extras} crossSelling={crossSelling} upselling={upselling} />
          )}
        </main>
      </div>

      {leadModal && (
        <LeadModal
          key={leadModal.lead?.id || 'nuevo'}
          lead={leadModal.lead}
          preset={leadModal.preset}
          vendedores={vendedores}
          onSave={onSaveLead}
          onDelete={onDeleteLead}
          onClose={() => setLeadModal(null)}
          saving={saving}
        />
      )}
      {vendModal && (
        <VendedorModal
          key={vendModal.vendedor?.id || 'nuevo'}
          vendedor={vendModal.vendedor}
          onSave={onSaveVend}
          onClose={() => setVendModal(null)}
          saving={saving}
        />
      )}
      {extraModal && (
        <ExtraModal
          key={extraModal.extra?.id || 'nuevo-extra'}
          extra={extraModal.extra}
          vendedores={vendedores}
          onSave={onSaveExtra}
          onDelete={(e) => { setExtraModal(null); onDeleteExtra(e) }}
          onClose={() => setExtraModal(null)}
          saving={saving}
        />
      )}
      {prModal && (
        <PrereservaModal
          key={prModal.pr?.id || 'nueva-prereserva'}
          pr={prModal.pr}
          vendedores={vendedores}
          onSave={onSavePr}
          onDelete={(p) => { setPrModal(null); onDeletePr(p) }}
          onClose={() => setPrModal(null)}
          saving={saving}
        />
      )}

      {crossModal && (
        <CrossSellingModal
          key={crossModal.item?.id || 'nuevo-cross'}
          pr={crossModal.item}
          vendedores={vendedores}
          onSave={onSaveCrossSelling}
          onDelete={(p) => { setCrossModal(null); onDeleteCrossSelling(p) }}
          onClose={() => setCrossModal(null)}
          saving={saving}
        />
      )}
      {upModal && (
        <UpsellingModal
          key={upModal.item?.id || 'nuevo-up'}
          pr={upModal.item}
          vendedores={vendedores}
          onSave={onSaveUpselling}
          onDelete={(p) => { setUpModal(null); onDeleteUpselling(p) }}
          onClose={() => setUpModal(null)}
          saving={saving}
        />
      )}

      {sheetsModal && (
        <ImportGoogleSheets
          leadsSheet={leadsSheet}
          onSincronizar={onSincronizarSheets}
          onClose={() => { setSheetsModal(false); setView('leadssheet') }}
        />
      )}
      {importModal && (
        <ImportGoogleCalendar
          gcal={gcal}
          vendedores={vendedores}
          onImportar={onImportarLead}
          onClose={() => { setImportModal(false); reloadLeads() }}
        />
      )}
      <Toast toast={toast} />
    </>
  )
}
