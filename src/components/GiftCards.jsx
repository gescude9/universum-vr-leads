import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'

const SITE = 'https://universum-regalos.vercel.app'

const EXP = { titanic: 'Titanic', colosseum: 'Gladiador', bluemoon: 'Viaje a la Luna', everest: 'Everest', murchison: 'Aventura Africana', paraiso: 'Paraíso Salvaje', gaming: 'Gaming' }
const OCC = { navidad: '🎄 Navidad', cumple: '🎂 Cumpleaños', mama: '💐 Mamá', papa: '👔 Papá', amigas: '👯 Amigas', aniversario: '💞 Aniversario', otro: '✨ Regalo' }
const ESTADOS = {
  pending:   { label: 'Pago pendiente', color: 'var(--amber, #f6ad55)' },
  paid:      { label: 'Activa',         color: 'var(--green, #48bb78)' },
  redeemed:  { label: 'Canjeada',       color: 'var(--blue, #63b3ed)' },
  cancelled: { label: 'Cancelada',      color: 'var(--muted)' },
}

const money = (c) => '$' + ((Number(c) || 0) / 100).toFixed(2)
const fecha = (s) => s ? new Date(s).toLocaleDateString('es-PA', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

function boletos(g) {
  const t = g.tickets || {}
  if (g.category === 'juegos') return `${t.general || 0} jugador${t.general === 1 ? '' : 'es'}`
  const p = []
  if (t.general) p.push(`${t.general} adulto${t.general === 1 ? '' : 's'}`)
  if (t.kids) p.push(`${t.kids} niño${t.kids === 1 ? '' : 's'}`)
  if (t.seniors) p.push(`${t.seniors} jubilado${t.seniors === 1 ? '' : 's'}`)
  if (t.family) p.push(`${t.family} paq. familiar`)
  return p.join(' + ')
}
function queEs(g) {
  if (g.category === 'juegos') return 'Universum Gaming · Videojuegos'
  return (g.experience ? EXP[g.experience] : 'Experiencia a elección') + (g.day_type === 'weekday' ? ' · lun–jue' : ' · cualquier día')
}

export default function GiftCards({ isViewer }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState('todas')
  const [busqueda, setBusqueda] = useState('')
  const [busy, setBusy] = useState('')

  async function cargar() {
    setLoading(true); setError('')
    const { data, error } = await supabase.rpc('admin_gift_cards')
    if (error) setError('No se pudieron cargar las Gift Cards: ' + error.message)
    else setItems(data || [])
    setLoading(false)
  }
  useEffect(() => { cargar() }, [])

  async function cambiar(g, status) {
    const textos = {
      paid: `¿Confirmas que ${g.buyer_name} pagó ${money(g.amount_cents)} por la Gift Card ${g.code}? Se activa por 12 meses.`,
      cancelled: `¿Cancelar la Gift Card ${g.code}? Ya no se podrá usar.`,
      pending: `¿Volver a poner ${g.code} como pago pendiente?`,
    }
    if (!window.confirm(textos[status])) return
    setBusy(g.code)
    const { data, error } = await supabase.rpc('admin_gift_card_set_status', { p_code: g.code, p_status: status })
    setBusy('')
    if (error) { alert('No se pudo actualizar: ' + error.message); return }
    setItems(list => list.map(x => x.code === g.code ? data : x))
    if (status === 'paid') enviar(data)
  }

  function enviar(g) {
    const link = `${SITE}/tarjeta?c=${encodeURIComponent(g.code)}`
    const tel = String(g.buyer_phone || '').replace(/\D/g, '')
    const txt = `¡Hola ${g.buyer_name}! 🎁 Confirmamos tu pago. Tu Gift Card de Universum ya está activa.\n\nCódigo: ${g.code}\n${queEs(g)} · ${boletos(g)}\n\nAquí está la tarjeta para regalar (se puede descargar como imagen):\n${link}\n\nQuien la recibe entra al enlace, toca «Reservar mi experiencia» y elige el día y la hora. Vale 12 meses.`
    window.open(`https://wa.me/${tel}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener')
  }

  const lista = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return items.filter(g => (filtro === 'todas' || g.status === filtro) && (!q ||
      [g.code, g.buyer_name, g.buyer_phone, g.to_name, g.from_name, g.booking_code].some(v => (v || '').toLowerCase().includes(q))))
  }, [items, filtro, busqueda])

  const vendidas = items.filter(g => g.status === 'paid' || g.status === 'redeemed')
  const totalVendido = vendidas.reduce((s, g) => s + (g.amount_cents || 0), 0)
  const pendientes = items.filter(g => g.status === 'pending').length

  return (
    <section className="view">
      <div className="page-head">
        <div>
          <h1>🎁 Gift Cards</h1>
          <p>Tarjetas de regalo de <a href={SITE} target="_blank" rel="noopener noreferrer">universum-regalos.vercel.app</a></p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Código, nombre, teléfono…"
            style={{ background: 'var(--panel-solid)', border: '1px solid var(--border)', color: 'var(--text)', font: 'inherit', fontSize: 14, padding: '9px 12px', borderRadius: 'var(--radius-sm)', width: 220 }} />
          <select value={filtro} onChange={e => setFiltro(e.target.value)}
            style={{ background: 'var(--panel-solid)', border: '1px solid var(--border)', color: 'var(--text)', font: 'inherit', fontSize: 14, padding: '9px 12px', borderRadius: 'var(--radius-sm)' }}>
            <option value="todas">Todas</option>
            {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <button className="btn btn-ghost btn-sm" onClick={cargar}>↻ Actualizar</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 20 }}>
        <div className="card" style={{ padding: '14px 20px' }}>
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>Vendido (pagadas y canjeadas)</div>
          <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 28, fontWeight: 700, color: 'var(--blue)' }}>{money(totalVendido)}</div>
        </div>
        <div className="card" style={{ padding: '14px 20px' }}>
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>Gift Cards vendidas</div>
          <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 28, fontWeight: 700 }}>{vendidas.length}</div>
        </div>
        <div className="card" style={{ padding: '14px 20px' }}>
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>Esperando pago</div>
          <div style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 28, fontWeight: 700, color: ESTADOS.pending.color }}>{pendientes}</div>
        </div>
      </div>

      {error && <div className="card" style={{ color: 'var(--red, #fc8181)', marginBottom: 16 }}>{error}</div>}
      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--muted)' }}>Cargando…</div>
      ) : lista.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--muted)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🎁</div>
          <div>No hay Gift Cards {filtro !== 'todas' ? 'con ese estado' : 'todavía'}</div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr>
              <th>Código</th><th>Comprador</th><th>Regalo</th><th>Para</th><th>Monto</th><th>Estado</th>{!isViewer && <th>Acciones</th>}
            </tr></thead>
            <tbody>
              {lista.map(g => {
                const est = ESTADOS[g.status] || ESTADOS.pending
                return (
                  <tr key={g.code}>
                    <td data-label="Código" className="strong">
                      <a href={`${SITE}/tarjeta?c=${encodeURIComponent(g.code)}`} target="_blank" rel="noopener noreferrer">{g.code}</a>
                      <div style={{ color: 'var(--muted)', fontSize: 12 }}>{fecha(g.created_at)}</div>
                    </td>
                    <td data-label="Comprador">
                      {g.buyer_name}
                      <div style={{ fontSize: 12 }}><a href={`https://wa.me/${String(g.buyer_phone || '').replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">{g.buyer_phone}</a></div>
                    </td>
                    <td data-label="Regalo">
                      <span className="pkg-tag">{queEs(g)}</span>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{boletos(g)} · {OCC[g.occasion] || ''}</div>
                    </td>
                    <td data-label="Para">{g.to_name || '—'}{g.from_name ? <div style={{ fontSize: 12, color: 'var(--muted)' }}>De: {g.from_name}</div> : null}</td>
                    <td data-label="Monto" style={{ color: 'var(--blue)', fontWeight: 600 }}>{money(g.amount_cents)}</td>
                    <td data-label="Estado">
                      <span style={{ color: est.color, fontWeight: 700 }}>{est.label}</span>
                      {g.status === 'paid' && g.expires_at && <div style={{ fontSize: 12, color: 'var(--muted)' }}>Vence {g.expires_at.split('-').reverse().join('/')}</div>}
                      {g.status === 'redeemed' && <div style={{ fontSize: 12, color: 'var(--muted)' }}>{EXP[g.booking_experience] || ''} · {g.booking_code}</div>}
                    </td>
                    {!isViewer && (
                      <td data-label="Acciones" style={{ whiteSpace: 'nowrap' }}>
                        {g.status === 'pending' && <button className="btn btn-primary btn-sm" disabled={busy === g.code} onClick={() => cambiar(g, 'paid')}>✓ Marcar pagada</button>}
                        {g.status === 'paid' && <button className="btn btn-ghost btn-sm" onClick={() => enviar(g)}>📲 Enviar tarjeta</button>}
                        {(g.status === 'pending' || g.status === 'paid') && <button className="btn btn-danger btn-sm" style={{ marginLeft: 4 }} disabled={busy === g.code} onClick={() => cambiar(g, 'cancelled')}>Cancelar</button>}
                        {g.status === 'cancelled' && <button className="btn btn-ghost btn-sm" disabled={busy === g.code} onClick={() => cambiar(g, 'paid')}>Reactivar como pagada</button>}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p style={{ color: 'var(--muted)', fontSize: 12, marginTop: 12 }}>
        Al marcarla como pagada se abre WhatsApp con el mensaje y el enlace de la tarjeta para el comprador. Una Gift Card canjeada sale en $0 en la reserva, con su código.
      </p>
    </section>
  )
}
