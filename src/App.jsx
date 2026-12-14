
import { useState } from 'react'
import './App.css'

function App() {
  const [listings, setListings] = useState([
    { id: 1, energy: 15, price: 18, seller: 'Prosumer 01' },
    { id: 2, energy: 25, price: 20, seller: 'Prosumer 02' },
    { id: 3, energy: 10, price: 16, seller: 'Prosumer 03' }
  ])

  const [requests, setRequests] = useState([])
  const [trades, setTrades] = useState([])

  const [energy, setEnergy] = useState('')
  const [price, setPrice] = useState('')
  const [expiry, setExpiry] = useState('')

  const [neededEnergy, setNeededEnergy] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  const retailTariff = 25
  const exportCreditRate = 10
  const mmr = (retailTariff + exportCreditRate) / 2

  function addListing(event) {
    event.preventDefault()

    if (Number(energy) <= 0 || Number(price) <= 0) {
      alert('Enter valid listing details.')
      return
    }

    if (new Date(expiry) <= new Date()) {
      alert('Expiry must be in the future.')
      return
    }

    setListings([
      ...listings,
      {
        id: Date.now(),
        energy: Number(energy),
        price: Number(price),
        seller: 'You',
        expiry
      }
    ])

    setEnergy('')
    setPrice('')
    setExpiry('')
  }

  function addRequest(event) {
    event.preventDefault()

    if (Number(neededEnergy) <= 0 || Number(maxPrice) <= 0) {
      alert('Enter valid purchase details.')
      return
    }

    const newRequest = {
      id: Date.now(),
      energy: Number(neededEnergy),
      maxPrice: Number(maxPrice),
      buyer: 'You',
      status: 'Pending'
    }

    setRequests([...requests, newRequest])

    setNeededEnergy('')
    setMaxPrice('')
  }

  function matchEnergy(request) {
    const listing = listings.find(item =>
      item.energy > 0 &&
      (!item.expiry || new Date(item.expiry) > new Date()) &&
      item.price <= request.maxPrice
    )

    if (!listing) {
      alert('No compatible energy listing found.')
      return
    }

    if (mmr > request.maxPrice || mmr < listing.price) {
      alert('The MMR is outside the buyer and seller price limits.')
      return
    }

    const matchedEnergy = Math.min(
      listing.energy,
      request.energy
    )

    const trade = {
      id: Date.now(),
      seller: listing.seller,
      buyer: request.buyer,
      energy: matchedEnergy,
      price: mmr,
      total: matchedEnergy * mmr,
      status: 'Matched - Awaiting Payment'
    }

    setListings(previous =>
      previous.map(item =>
        item.id === listing.id
          ? { ...item, energy: item.energy - matchedEnergy }
          : item
      )
    )

    setRequests(previous =>
      previous.map(item =>
        item.id === request.id
          ? {
              ...item,
              energy: item.energy - matchedEnergy,
              status:
                item.energy - matchedEnergy > 0
                  ? 'Partially Matched'
                  : 'Matched'
            }
          : item
      )
    )

    setTrades(previous => [...previous, trade])

    alert('Energy successfully matched!')
  }

  const totalEnergy = listings.reduce(
    (total, item) => total + item.energy,
    0
  )

  return (
    <div className="app">

      <header className="navbar">
        <h1>SOLX</h1>
        <nav>
          <a href="#dashboard">Dashboard</a>
          <a href="#marketplace">Marketplace</a>
          <a href="#create-listing">Sell Energy</a>
          <a href="#purchase">Buy Energy</a>
          <a href="#requests">Requests</a>
          <a href="#trades">Trades</a>
        </nav>
      </header>

      <main id="dashboard">

        <section className="welcome">
          <div>
            <p className="subtitle">PEER-TO-PEER ENERGY TRADING</p>
            <h2>Share Energy. Save Money.</h2>
            <p>Connecting solar energy producers with consumers.</p>
          </div>
        </section>

        <section className="statistics">
          <div className="stat-card">
            <h3>{listings.length}</h3>
            <p>Energy Listings</p>
          </div>

          <div className="stat-card">
            <h3>{totalEnergy} kWh</h3>
            <p>Energy Available</p>
          </div>

          <div className="stat-card">
            <h3>{trades.length}</h3>
            <p>Matched Trades</p>
          </div>
        </section>

        <section className="create-listing" id="create-listing">
          <h2>Sell Surplus Energy</h2>

          <form onSubmit={addListing}>
            <label>Energy Quantity (kWh)</label>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={energy}
              onChange={e => setEnergy(e.target.value)}
              required
            />

            <label>Reserve Price (KSh per kWh)</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={price}
              onChange={e => setPrice(e.target.value)}
              required
            />

            <label>Expiry</label>
            <input
              type="datetime-local"
              value={expiry}
              onChange={e => setExpiry(e.target.value)}
              required
            />

            <button type="submit">Publish Listing</button>
          </form>
        </section>

        <section className="marketplace" id="marketplace">
          <h2>Available Energy</h2>

          <div className="listings">
            {listings.filter(item => item.energy > 0).map(item => (
              <div className="listing-card" key={item.id}>
                <h3>{item.seller}</h3>
                <p>Available: {item.energy} kWh</p>
                <p>Price: KSh {item.price}/kWh</p>
              </div>
            ))}
          </div>
        </section>

        <section className="create-listing" id="purchase">
          <h2>Buy Energy</h2>

          <form onSubmit={addRequest}>
            <label>Energy Required (kWh)</label>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={neededEnergy}
              onChange={e => setNeededEnergy(e.target.value)}
              required
            />

            <label>Maximum Price (KSh per kWh)</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={maxPrice}
              onChange={e => setMaxPrice(e.target.value)}
              required
            />

            <button type="submit">Submit Request</button>
          </form>
        </section>

        <section className="marketplace" id="requests">
          <h2>Purchase Requests</h2>

          <div className="listings">
            {requests.map(request => (
              <div className="listing-card" key={request.id}>
                <h3>{request.buyer}</h3>
                <p>Remaining: {request.energy} kWh</p>
                <p>Maximum Price: KSh {request.maxPrice}/kWh</p>
                <p>Status: {request.status}</p>

                {request.energy > 0 &&
                  request.status !== 'Matched' && (
                    <button onClick={() => matchEnergy(request)}>
                      Match Energy
                    </button>
                  )}
              </div>
            ))}
          </div>
        </section>

        <section className="create-listing">
          <h2>MMR Pricing</h2>
          <p>Retail Tariff: KSh {retailTariff}/kWh</p>
          <p>Export Credit Rate: KSh {exportCreditRate}/kWh</p>
          <h3>Current MMR: KSh {mmr}/kWh</h3>
        </section>

        <section className="marketplace" id="trades">
          <h2>Matched Trades</h2>

          <div className="listings">
            {trades.map(trade => (
              <div className="listing-card" key={trade.id}>
                <h3>Trade #{trade.id}</h3>
                <p>Seller: {trade.seller}</p>
                <p>Buyer: {trade.buyer}</p>
                <p>Energy: {trade.energy} kWh</p>
                <p>Price: KSh {trade.price}/kWh</p>
                <p>Total: KSh {trade.total}</p>
                <p>Status: {trade.status}</p>
              </div>
            ))}
          </div>
        </section>

      </main>
    </div>
  )
}

export default App

