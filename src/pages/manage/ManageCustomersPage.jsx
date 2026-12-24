import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { manageApi } from '../../api/client.js'

export function ManageCustomersPage() {
  const [customers, setCustomers] = useState([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    const timer = window.setTimeout(() => {
      manageApi
        .listCustomers(q)
        .then((data) => {
          if (active) setCustomers(data?.results || [])
        })
        .catch((err) => {
          if (active) setError(err?.message || 'Unable to load customers.')
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 200)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [q])

  return (
    <div>
      <div className="mc-header">
        <div>
          <h1>Customers</h1>
          <p>View registered customer accounts, total order counts, and estimated COD value.</p>
        </div>
      </div>

      <div className="mc-toolbar">
        <div className="mc-search">
          <Search size={17} className="mc-search-icon" aria-hidden="true" />
          <input
            type="search"
            placeholder="Search customer name, email, or phone…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      <div className="mc-card">
        {loading ? (
          <div className="skeleton" style={{ height: 180 }} />
        ) : customers.length === 0 ? (
          <p style={{ color: 'var(--muted)', margin: 0 }}>No customers found.</p>
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Orders</th>
                  <th>Total Value</th>
                  <th>Joined</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.full_name}</strong></td>
                    <td>{c.email}</td>
                    <td>
                      {c.default_phone ? <a href={`tel:${c.default_phone}`}>{c.default_phone}</a> : <span style={{ color: 'var(--muted)' }}>—</span>}
                    </td>
                    <td><strong>{c.order_count}</strong></td>
                    <td>{c.total_value_display}</td>
                    <td style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>{c.joined_display}</td>
                    <td>
                      <span className={`badge ${c.is_active ? 'badge-green' : 'badge-danger'}`}>
                        {c.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
