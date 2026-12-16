
import { useState, useEffect } from 'react'
import api from './api/axios'
import './App.css'

function App() {
  const [connectionStatus, setConnectionStatus] = useState('Checking backend...')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loginStatus, setLoginStatus] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)
  const [registrationUsername, setRegistrationUsername] = useState('')
  const [registrationEmail, setRegistrationEmail] = useState('')
  const [registrationPassword, setRegistrationPassword] = useState('')
  const [registrationRole, setRegistrationRole] = useState('CONSUMER')
  const [registrationStatus, setRegistrationStatus] = useState('')

  const [isLoggedIn, setIsLoggedIn] = useState(
    Boolean(localStorage.getItem('access_token'))
  )

  const [userRole, setUserRole] = useState('')

  const [listings, setListings] = useState([])
  const [requests, setRequests] = useState([])
  const [trades, setTrades] = useState([])
  const [dashboardStats, setDashboardStats] = useState(null)

  const [paymentMessage, setPaymentMessage] = useState('')
  const [processingPayment, setProcessingPayment] = useState(false)

  const [selectedPayment, setSelectedPayment] = useState(null)
  const [paymentDetailsLoading, setPaymentDetailsLoading] = useState(false)
  const [paymentDetailsError, setPaymentDetailsError] = useState('')

  const [energy, setEnergy] = useState('')
  const [price, setPrice] = useState('')
  const [expiry, setExpiry] = useState('')

  const [neededEnergy, setNeededEnergy] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  const [dataError, setDataError] = useState('')
  const [activePage, setActivePage] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const [expandedMenus, setExpandedMenus] = useState({
    energy: true,
    marketplace: true
  })

  const retailTariff = 25
  const exportCreditRate = 10
  const mmr = (retailTariff + exportCreditRate) / 2

  function toggleMenu(menu) {
    setExpandedMenus(previous => ({
      ...previous,
      [menu]: !previous[menu]
    }))
  }

  useEffect(() => {
    api.get('energy/connection-test/')
      .then(response => {
        setConnectionStatus(response.data.message)
      })
      .catch(error => {
        console.error('Backend connection error:', error)
        setConnectionStatus('Backend connection failed.')
      })
  }, [])

  async function loadListings() {
    const response = await api.get('energy/listings/')

    setListings(response.data.map(item => ({
      id: item.id,
      energy: Number(item.remaining_kwh),
      price: Number(item.reserve_price),
      seller: item.prosumer_username,
      expiry: item.expiry_time
    })))
  }

  async function loadRequests() {
    const response = await api.get('energy/requests/')

    setRequests(response.data.map(item => ({
      id: item.id,
      energy: Number(item.quantity_kwh),
      maxPrice: Number(item.max_price),
      buyer: item.consumer_username,
      status: item.status
    })))
  }

  async function loadTrades() {
    const response = await api.get('energy/trades/')

    setTrades(response.data.map(item => ({
      id: item.id,
      seller: item.prosumer_username,
      buyer: item.consumer_username,
      energy: Number(item.quantity_kwh),
      price: Number(item.price_per_kwh),
      total: Number(item.total_amount),
      status: item.status,
      paymentId: item.payment_id,
      paymentStatus: item.payment_status,
      paymentMethod: item.payment_method,
      transactionReference: item.transaction_reference
    })))
  }

  async function loadDashboardStats() {
    const response = await api.get('energy/dashboard-stats/')
    setDashboardStats(response.data)
  }

  async function loadUserProfile() {
    const response = await api.get('users/profile/')

    setUserRole(response.data.role)
    setUsername(response.data.username)
  }

  async function loadDashboard() {
    try {
      setDataError('')

      await Promise.all([
        loadListings(),
        loadRequests(),
        loadTrades(),
        loadDashboardStats()
      ])
    } catch (error) {
      console.error('Dashboard loading error:', error)
      setDataError('Some dashboard information could not be loaded.')
    }
  }

  useEffect(() => {
    async function initializeDashboard() {
      if (localStorage.getItem('access_token')) {
        try {
          await loadUserProfile()
          await loadDashboard()
        } catch (error) {
          console.error('Profile loading error:', error)
          setDataError('Could not load your user profile.')
        }
      }
    }

    initializeDashboard()
  }, [])

  async function handleLogin(event) {
    event.preventDefault()

    try {
      const response = await api.post('users/login/', {
        username,
        password
      })

      localStorage.setItem('access_token', response.data.access)
      localStorage.setItem('refresh_token', response.data.refresh)

      await loadUserProfile()

      setIsLoggedIn(true)
      setLoginStatus('Login successful!')
      setPassword('')

      await loadDashboard()
    } catch (error) {
      console.error('Login error:', error)
      setLoginStatus('Login failed. Check your username and password.')
    }
  }

  async function handleRegister(event) {
    event.preventDefault()

    try {
      await api.post('users/register/', {
        username: registrationUsername,
        email: registrationEmail,
        password: registrationPassword,
        role: registrationRole
      })

      setUsername(registrationUsername)
      setPassword('')
      setRegistrationUsername('')
      setRegistrationEmail('')
      setRegistrationPassword('')
      setRegistrationStatus('Account created. Sign in to continue.')
      setLoginStatus('')
      setIsRegistering(false)
    } catch (error) {
      const details = error.response?.data
      const message = details
        ? Object.entries(details)
          .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(' ') : messages}`)
          .join(' ')
        : 'Could not create your account. Please try again.'

      setRegistrationStatus(message)
    }
  }

  function handleLogout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')

    setIsLoggedIn(false)
    setUserRole('')
    setUsername('')
    setPassword('')
    setListings([])
    setRequests([])
    setTrades([])
    setDashboardStats(null)
    setPaymentMessage('')
    setSelectedPayment(null)
    setPaymentDetailsError('')
    setPaymentDetailsLoading(false)
    setDataError('')
    setActivePage('overview')
    setLoginStatus('You have logged out.')
  }

  async function addListing(event) {
    event.preventDefault()

    if (Number(energy) <= 0 || Number(price) <= 0) {
      alert('Enter valid listing details.')
      return
    }

    if (new Date(expiry) <= new Date()) {
      alert('Expiry must be in the future.')
      return
    }

    try {
      await api.post('energy/listings/', {
        quantity_kwh: energy,
        reserve_price: price,
        expiry_time: new Date(expiry).toISOString()
      })

      await loadDashboard()

      setEnergy('')
      setPrice('')
      setExpiry('')

      alert('Energy listing created successfully!')
      setActivePage('listings')
    } catch (error) {
      console.error('Listing creation error:', error)

      alert(
        error.response?.data
          ? JSON.stringify(error.response.data)
          : 'Could not create listing.'
      )
    }
  }

  async function addRequest(event) {
    event.preventDefault()

    if (Number(neededEnergy) <= 0 || Number(maxPrice) <= 0) {
      alert('Enter valid purchase details.')
      return
    }

    try {
      await api.post('energy/requests/', {
        quantity_kwh: neededEnergy,
        max_price: maxPrice
      })

      await loadDashboard()

      setNeededEnergy('')
      setMaxPrice('')

      alert('Purchase request submitted successfully!')
      setActivePage('requests')
    } catch (error) {
      console.error('Purchase request error:', error)

      alert(
        error.response?.data
          ? JSON.stringify(error.response.data)
          : 'Could not submit purchase request.'
      )
    }
  }

  async function matchEnergy(request) {
    try {
      const response = await api.post(
        `energy/requests/${request.id}/match/`
      )

      await loadDashboard()

      if (response.data.trades_created > 0) {
        alert('Energy successfully matched!')
      } else {
        alert('No compatible energy listings were found.')
      }
    } catch (error) {
      console.error('Matching error:', error)

      alert(
        error.response?.data
          ? JSON.stringify(error.response.data)
          : 'Could not match energy.'
      )
    }
  }

  async function initiatePayment(trade) {
    try {
      setProcessingPayment(true)
      setPaymentMessage(
        `Initiating payment for trade #${trade.id}...`
      )

      const response = await api.post(
        `energy/payments/${trade.id}/`,
        {
          payment_method: 'SIMULATED'
        }
      )

      setPaymentMessage(
        `${response.data.message} Payment status: ${response.data.payment.status}.`
      )

      await loadDashboard()
    } catch (error) {
      console.error('Payment initiation error:', error)

      setPaymentMessage(
        error.response?.data?.error ||
        'Could not initiate payment.'
      )
    } finally {
      setProcessingPayment(false)
    }
  }

  async function viewPaymentDetails(paymentId) {
    try {
      setPaymentDetailsLoading(true)
      setPaymentDetailsError('')
      setSelectedPayment(null)

      const response = await api.get(
        `energy/payments/${paymentId}/details/`
      )

      setSelectedPayment(response.data)
    } catch (error) {
      console.error('Payment details error:', error)

      setPaymentDetailsError(
        error.response?.data?.error ||
        'Could not load payment details.'
      )
    } finally {
      setPaymentDetailsLoading(false)
    }
  }

  function navigate(page) {
    setActivePage(page)
    setPaymentMessage('')
    setSelectedPayment(null)
    setPaymentDetailsError('')
  }

  function renderPage() {
    switch (activePage) {
      case 'overview':
        return (
          <>
            <div className="page-heading">
              <div>
                <p className="subtitle">PEER-TO-PEER ENERGY TRADING</p>
                <h2>Dashboard Overview</h2>
                <p>Welcome to your SOLX energy management dashboard.</p>
              </div>
            </div>

            {dashboardStats && userRole === 'PROSUMER' && (
              <div className="statistics">
                <div className="stat-card">
                  <p>Total Listings</p>
                  <h3>{dashboardStats.total_listings}</h3>
                </div>
                <div className="stat-card">
                  <p>Total Energy Listed</p>
                  <h3>{Number(dashboardStats.total_energy_listed).toFixed(2)} kWh</h3>
                </div>
                <div className="stat-card">
                  <p>Available Energy</p>
                  <h3>{Number(dashboardStats.available_energy).toFixed(2)} kWh</h3>
                </div>
                <div className="stat-card">
                  <p>Completed Sales</p>
                  <h3>{dashboardStats.total_sales}</h3>
                </div>
                <div className="stat-card">
                  <p>Total Sales Value</p>
                  <h3>KSh {Number(dashboardStats.total_sales_value).toFixed(2)}</h3>
                </div>
              </div>
            )}

            {dashboardStats && userRole === 'CONSUMER' && (
              <div className="statistics">
                <div className="stat-card">
                  <p>Total Requests</p>
                  <h3>{dashboardStats.total_requests}</h3>
                </div>
                <div className="stat-card">
                  <p>Pending Requests</p>
                  <h3>{dashboardStats.pending_requests}</h3>
                </div>
                <div className="stat-card">
                  <p>Completed Purchases</p>
                  <h3>{dashboardStats.total_purchases}</h3>
                </div>
                <div className="stat-card">
                  <p>Energy Purchased</p>
                  <h3>{Number(dashboardStats.total_energy_purchased).toFixed(2)} kWh</h3>
                </div>
                <div className="stat-card">
                  <p>Total Purchase Value</p>
                  <h3>KSh {Number(dashboardStats.total_purchase_value).toFixed(2)}</h3>
                </div>
              </div>
            )}

            {!dashboardStats && (
              <div className="content-card">
                <p>Loading dashboard statistics...</p>
              </div>
            )}

            <div className="content-card">
              <h3>Recent Trades</h3>

              {trades.length === 0 ? (
                <p>No trades available yet.</p>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Trade</th>
                        <th>Energy</th>
                        <th>Total Amount</th>
                        <th>Status</th>
                        <th>Payment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trades.slice(0, 5).map(trade => (
                        <tr key={trade.id}>
                          <td>#{trade.id}</td>
                          <td>{trade.energy} kWh</td>
                          <td>KSh {trade.total.toFixed(2)}</td>
                          <td>{trade.status.replaceAll('_', ' ')}</td>
                          <td>{trade.paymentStatus || 'Not initiated'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="content-card">
              <h3>Backend Connection</h3>
              <p>{connectionStatus}</p>
            </div>
          </>
        )

      case 'listings':
        return (
          <>
            <div className="page-heading">
              <h2>Energy Listings</h2>
              <p>Browse available surplus solar energy.</p>
            </div>

            <div className="content-card">
              <div className="section-heading">
                <h3>Available Energy</h3>
                <button onClick={() => navigate('sell')}>Create Listing</button>
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Seller</th>
                      <th>Available Energy</th>
                      <th>Price per kWh</th>
                      <th>Expiry</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listings.filter(item => item.energy > 0).map(item => (
                      <tr key={item.id}>
                        <td>{item.seller}</td>
                        <td>{item.energy} kWh</td>
                        <td>KSh {item.price.toFixed(2)}</td>
                        <td>{new Date(item.expiry).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {listings.length === 0 && <p>No listings available.</p>}
            </div>
          </>
        )

      case 'sell':
        return (
          <>
            <div className="page-heading">
              <h2>Sell Surplus Energy</h2>
              <p>Publish your available solar energy for other users.</p>
            </div>

            <div className="content-card form-card">
              <h3>Create Energy Listing</h3>
              <form onSubmit={addListing}>
                <label>Energy Quantity (kWh)</label>
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={energy}
                  onChange={event => setEnergy(event.target.value)}
                  required
                />

                <label>Reserve Price (KSh per kWh)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={price}
                  onChange={event => setPrice(event.target.value)}
                  required
                />

                <label>Listing Expiry</label>
                <input
                  type="datetime-local"
                  value={expiry}
                  onChange={event => setExpiry(event.target.value)}
                  required
                />

                <button type="submit">Publish Listing</button>
              </form>
            </div>
          </>
        )

      case 'marketplace':
        return (
          <>
            <div className="page-heading">
              <h2>Marketplace</h2>
              <p>Explore surplus energy available from prosumers.</p>
            </div>

            <div className="listing-grid">
              {listings.filter(item => item.energy > 0).map(item => (
                <div className="listing-card" key={item.id}>
                  <h3>{item.seller}</h3>
                  <p>Available Energy</p>
                  <h2>{item.energy} kWh</h2>
                  <p>Price: KSh {item.price.toFixed(2)}/kWh</p>
                  <button onClick={() => navigate('buy')}>Request Energy</button>
                </div>
              ))}
            </div>

            {listings.length === 0 && (
              <div className="content-card">
                <p>No energy listings are available currently.</p>
              </div>
            )}
          </>
        )

      case 'buy':
        return (
          <>
            <div className="page-heading">
              <h2>Buy Energy</h2>
              <p>Submit a request for the energy you need.</p>
            </div>

            <div className="content-card form-card">
              <h3>Purchase Request</h3>
              <form onSubmit={addRequest}>
                <label>Energy Required (kWh)</label>
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={neededEnergy}
                  onChange={event => setNeededEnergy(event.target.value)}
                  required
                />

                <label>Maximum Price (KSh per kWh)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={maxPrice}
                  onChange={event => setMaxPrice(event.target.value)}
                  required
                />

                <button type="submit">Submit Request</button>
              </form>
            </div>
          </>
        )

      case 'requests':
        return (
          <>
            <div className="page-heading">
              <h2>Purchase Requests</h2>
              <p>Review and manage submitted energy requests.</p>
            </div>

            <div className="content-card">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Buyer</th>
                      <th>Requested Energy</th>
                      <th>Maximum Price</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map(request => (
                      <tr key={request.id}>
                        <td>{request.buyer}</td>
                        <td>{request.energy} kWh</td>
                        <td>KSh {request.maxPrice.toFixed(2)}</td>
                        <td>{request.status.replaceAll('_', ' ')}</td>
                        <td>
                          {request.status !== 'FULFILLED' &&
                           request.status !== 'CANCELLED' && (
                            <button onClick={() => matchEnergy(request)}>
                              Match Energy
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {requests.length === 0 && <p>No purchase requests found.</p>}
            </div>
          </>
        )

      case 'trades':
        return (
          <>
            <div className="page-heading">
              <h2>Trade History</h2>
              <p>View your energy trading transactions and payment details.</p>
            </div>

            <div className="content-card">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Trade ID</th>
                      <th>Seller</th>
                      <th>Buyer</th>
                      <th>Energy</th>
                      <th>Price/kWh</th>
                      <th>Total</th>
                      <th>Trade Status</th>
                      <th>Payment Status</th>
                      <th>Payment Method</th>
                      <th>Transaction Reference</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trades.map(trade => (
                      <tr key={trade.id}>
                        <td>#{trade.id}</td>
                        <td>{trade.seller}</td>
                        <td>{trade.buyer}</td>
                        <td>{trade.energy} kWh</td>
                        <td>KSh {trade.price.toFixed(2)}</td>
                        <td>KSh {trade.total.toFixed(2)}</td>
                        <td>{trade.status.replaceAll('_', ' ')}</td>
                        <td>
                          {trade.paymentStatus
                            ? trade.paymentStatus.replaceAll('_', ' ')
                            : 'Not initiated'}
                        </td>
                        <td>{trade.paymentMethod || 'Not available'}</td>
                        <td>{trade.transactionReference || 'Not available'}</td>
                        <td>
                          {userRole === 'CONSUMER' &&
                            ['MATCHED', 'AWAITING_PAYMENT'].includes(trade.status) &&
                            trade.paymentStatus !== 'SUCCESSFUL' && (
                              <button
                                onClick={() => initiatePayment(trade)}
                                disabled={processingPayment}
                              >
                                {processingPayment ? 'Processing...' : 'Pay Now'}
                              </button>
                            )}

                          {trade.paymentId && (
                            <button
                              onClick={() => viewPaymentDetails(trade.paymentId)}
                              disabled={paymentDetailsLoading}
                            >
                              View Details
                            </button>
                          )}

                          {trade.status === 'PAID' && (
                            <span>Payment completed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {paymentMessage && (
                <p className="payment-status">{paymentMessage}</p>
              )}

              {paymentDetailsLoading && (
                <p>Loading payment details...</p>
              )}

              {paymentDetailsError && (
                <p className="error-message">{paymentDetailsError}</p>
              )}

              {selectedPayment && (
                <div className="content-card">
                  <h3>Payment Details</h3>
                  <p><strong>Payment ID:</strong> #{selectedPayment.id}</p>
                  <p><strong>Trade ID:</strong> #{selectedPayment.trade_id}</p>
                  <p><strong>Payer:</strong> {selectedPayment.payer_username}</p>
                  <p><strong>Recipient:</strong> {selectedPayment.recipient_username}</p>
                  <p>
                    <strong>Amount:</strong> KSh {Number(selectedPayment.amount).toFixed(2)}
                  </p>
                  <p><strong>Payment Method:</strong> {selectedPayment.payment_method}</p>
                  <p><strong>Payment Status:</strong> {selectedPayment.status}</p>
                  <p>
                    <strong>Transaction Reference:</strong>{' '}
                    {selectedPayment.transaction_reference || 'Not available'}
                  </p>
                  <p>
                    <strong>Created:</strong>{' '}
                    {new Date(selectedPayment.created_at).toLocaleString()}
                  </p>
                  <button onClick={() => setSelectedPayment(null)}>
                    Close Details
                  </button>
                </div>
              )}

              {trades.length === 0 && <p>No trades found.</p>}
            </div>
          </>
        )

      case 'pricing':
        return (
          <>
            <div className="page-heading">
              <h2>MMR Pricing</h2>
              <p>Market Matching Rate calculation and tariff information.</p>
            </div>

            <div className="statistics">
              <div className="stat-card">
                <p>Retail Tariff</p>
                <h3>KSh {retailTariff}</h3>
              </div>
              <div className="stat-card">
                <p>Export Credit Rate</p>
                <h3>KSh {exportCreditRate}</h3>
              </div>
              <div className="stat-card">
                <p>Market Matching Rate</p>
                <h3>KSh {mmr.toFixed(2)}</h3>
              </div>
            </div>

            <div className="content-card">
              <h3>MMR Formula</h3>
              <p>MMR = (Retail Tariff + Export Credit Rate) / 2</p>
              <p>MMR = ({retailTariff} + {exportCreditRate}) / 2</p>
              <h3>Current MMR: KSh {mmr.toFixed(2)}/kWh</h3>
            </div>
          </>
        )

      default:
        return <h2>Page not found</h2>
    }
  }

  if (!isLoggedIn) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h1>SOLX</h1>
          <p>Peer-to-Peer Solar Energy Trading</p>
          {isRegistering ? (
            <>
              <h2>Create your account</h2>
              <form onSubmit={handleRegister}>
                <label htmlFor="registration-username">Username</label>
                <input
                  id="registration-username"
                  type="text"
                  autoComplete="username"
                  value={registrationUsername}
                  onChange={event => setRegistrationUsername(event.target.value)}
                  required
                />

                <label htmlFor="registration-email">Email</label>
                <input
                  id="registration-email"
                  type="email"
                  autoComplete="email"
                  value={registrationEmail}
                  onChange={event => setRegistrationEmail(event.target.value)}
                  required
                />

                <label htmlFor="registration-password">Password</label>
                <input
                  id="registration-password"
                  type="password"
                  autoComplete="new-password"
                  minLength="8"
                  value={registrationPassword}
                  onChange={event => setRegistrationPassword(event.target.value)}
                  required
                />

                <label htmlFor="registration-role">Account type</label>
                <select
                  id="registration-role"
                  value={registrationRole}
                  onChange={event => setRegistrationRole(event.target.value)}
                >
                  <option value="CONSUMER">Consumer</option>
                  <option value="PROSUMER">Prosumer</option>
                </select>

                <button type="submit">Create account</button>
              </form>
              {registrationStatus && <p role="status">{registrationStatus}</p>}
              <button
                className="auth-switch-button"
                type="button"
                onClick={() => {
                  setIsRegistering(false)
                  setRegistrationStatus('')
                }}
              >
                Already have an account? Sign in
              </button>
            </>
          ) : (
            <>
              <h2>Sign in to your account</h2>
              <form onSubmit={handleLogin}>
                <label htmlFor="login-username">Username</label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={event => setUsername(event.target.value)}
                  required
                />

                <label htmlFor="login-password">Password</label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  required
                />

                <button type="submit">Login</button>
              </form>

              {registrationStatus && <p role="status">{registrationStatus}</p>}
              {loginStatus && <p role="status">{loginStatus}</p>}
              <button
                className="auth-switch-button"
                type="button"
                onClick={() => {
                  setIsRegistering(true)
                  setRegistrationStatus('')
                  setLoginStatus('')
                }}
              >
                New to SOLX? Create an account
              </button>
            </>
          )}
          <p className="connection-status">{connectionStatus}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`app ${sidebarOpen ? '' : 'sidebar-collapsed'}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>SOLX</h2>
          <span>Energy Trading</span>
        </div>

        <nav className="sidebar-navigation">
          <p className="menu-label">MAIN MENU</p>

          <button
            className={activePage === 'overview' ? 'active' : ''}
            onClick={() => navigate('overview')}
          >
            Overview
          </button>

          {userRole === 'PROSUMER' && (
            <>
              <button className="menu-parent" onClick={() => toggleMenu('energy')}>
                Energy Management
                <span>{expandedMenus.energy ? '−' : '+'}</span>
              </button>

              {expandedMenus.energy && (
                <div className="submenu">
                  <button
                    className={activePage === 'listings' ? 'active' : ''}
                    onClick={() => navigate('listings')}
                  >
                    My Listings
                  </button>
                  <button
                    className={activePage === 'sell' ? 'active' : ''}
                    onClick={() => navigate('sell')}
                  >
                    Sell Energy
                  </button>
                </div>
              )}
            </>
          )}

          {userRole === 'CONSUMER' && (
            <>
              <button className="menu-parent" onClick={() => toggleMenu('marketplace')}>
                Marketplace
                <span>{expandedMenus.marketplace ? '−' : '+'}</span>
              </button>

              {expandedMenus.marketplace && (
                <div className="submenu">
                  <button
                    className={activePage === 'marketplace' ? 'active' : ''}
                    onClick={() => navigate('marketplace')}
                  >
                    Browse Energy
                  </button>
                  <button
                    className={activePage === 'buy' ? 'active' : ''}
                    onClick={() => navigate('buy')}
                  >
                    Buy Energy
                  </button>
                  <button
                    className={activePage === 'requests' ? 'active' : ''}
                    onClick={() => navigate('requests')}
                  >
                    Purchase Requests
                  </button>
                </div>
              )}
            </>
          )}

          <p className="menu-label">TRANSACTIONS</p>

          <button
            className={activePage === 'trades' ? 'active' : ''}
            onClick={() => navigate('trades')}
          >
            Trade History
          </button>

          <button
            className={activePage === 'pricing' ? 'active' : ''}
            onClick={() => navigate('pricing')}
          >
            MMR Pricing
          </button>
        </nav>

        <div className="sidebar-footer">
          <p>Backend</p>
          <span>{connectionStatus}</span>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? 'Close Menu' : 'Open Menu'}
          </button>

          <div className="topbar-account">
            <span>{username || 'SOLX User'}</span>
            <button onClick={handleLogout}>Logout</button>
          </div>
        </header>

        <main className="main-content">
          {dataError && (
            <div className="error-message">{dataError}</div>
          )}

          {renderPage()}
        </main>
      </div>
    </div>
  )
}

export default App
