import { useState } from 'react'

export default function App() {
  const [budget, setBudget] = useState(20000)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [copied, setCopied] = useState(false)

  const handleOptimize = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch('/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ budget: Number(budget) })
      })

      const data = await response.json()
      setResults(data)
    } 
    
    catch (error) {
      console.error("Optimization failed:", error)
    } 
    
    finally {
      setLoading(false)
    }
  }

  const handleCopyJson = () => {
    if (!results) return
    navigator.clipboard.writeText(JSON.stringify(results, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const totalUnits = results?.fleet_configuration?.reduce((sum, qty) => sum + qty, 0) || 0
  const utilizationPct = results && Number(budget) > 0 ? Math.min(100, (results.total_cost / Number(budget)) * 100) : 0
  const efficiencyPerK = results && results.total_cost > 0 ? Math.round((results.optimal_score / results.total_cost) * 1000) : 0

  return (
    <div className="min-h-screen bg-gray-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-950/30 via-gray-950 to-gray-950 text-gray-100 px-6 py-10 font-sans">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-800/80 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              <span className="text-xs font-semibold uppercase tracking-widest text-blue-400">Evolutionary Fleet Allocation</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mt-1">Enterprise Compute Optimizer</h1>
            <p className="text-gray-400 text-sm sm:text-base mt-1">Constrained integer knapsack solver powered by a vectorized pure-NumPy Genetic Algorithm</p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-medium">
            <span className="px-3 py-1.5 rounded-full bg-gray-900 border border-gray-800 text-gray-300">NumPy Vectorized</span>
            <span className="px-3 py-1.5 rounded-full bg-gray-900 border border-gray-800 text-gray-300">100 Generations</span>
            <span className="px-3 py-1.5 rounded-full bg-blue-950/50 border border-blue-800/60 text-blue-300">MLflow Tracked</span>
          </div>
        </header>

        {/* Budget Configuration Card */}
        <form onSubmit={handleOptimize} className="bg-gray-900/75 backdrop-blur-sm p-6 rounded-xl border border-gray-800 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 sm:items-end">
            <div className="flex-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Capital Budget Ceiling (USD)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400 font-semibold">$</span>
                <input
                  type="number"
                  min="1000"
                  step="500"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-700/90 rounded-lg pl-8 pr-4 py-3 text-lg font-semibold text-white tabular-nums focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                  required
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold py-3.5 px-8 rounded-lg shadow-lg shadow-blue-600/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer">
              {loading && (
                <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
              )}
              {loading ? 'Evolving Fleet...' : 'Optimize Compute'}
            </button>
          </div>

          {/* Quick Budget Presets */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-gray-500 mr-1">Quick Presets:</span>
            {[20000, 40000, 60000, 100000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setBudget(preset)}
                className={`px-3 py-1 rounded-md border transition cursor-pointer tabular-nums ${
                  Number(budget) === preset
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300 font-semibold'
                    : 'bg-gray-950/80 border-gray-800 text-gray-400 hover:border-gray-700 hover:text-gray-200'
                }`}
              >
                ${preset.toLocaleString()}
              </button>
            ))}
          </div>
        </form>

        {/* Results Dashboard */}
        {results && (
          <div className="space-y-6">{results.optimal_score === 0 ? (
          <div className="bg-amber-950/30 border border-amber-800/60 text-amber-200 p-4 rounded-xl text-sm">
            No valid hardware configuration converged within{' '}
            <span className="font-semibold">${Number(budget).toLocaleString()}</span>. Try selecting{' '}
            <button type="button" onClick={() => setBudget(40000)} className="underline font-semibold text-amber-300 hover:text-white cursor-pointer">$40,000</button>{' '} or higher.
          </div>
          ) : (
          <>
          {/* 3-Card KPI Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-gray-900/80 p-6 rounded-xl border border-gray-800">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Optimal Geekbench Score</p>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Multi-Core</span>
            </div>
            
            <p className="text-3xl font-bold text-white mt-3 tabular-nums">{results.optimal_score.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">Across {totalUnits} total Mac {totalUnits === 1 ? 'unit' : 'units'}</p>
          </div>

          <div className="bg-gray-900/80 p-6 rounded-xl border border-gray-800">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Total Fleet Cost</p>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 tabular-nums">{utilizationPct.toFixed(1)}% Used</span>
          </div>
          
          <p className="text-3xl font-bold text-white mt-3 tabular-nums">${results.total_cost.toLocaleString()}</p>
          <div className="w-full bg-gray-950 h-1.5 rounded-full mt-3 overflow-hidden border border-gray-800">
            <div className="bg-gradient-to-r from-blue-500 to-emerald-400 h-full rounded-full transition-all duration-500" style={{ width: `${utilizationPct}%` }}/></div>
          </div>

          <div className="bg-gray-900/80 p-6 rounded-xl border border-gray-800">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Compute Efficiency</p>
            <span className="text-xs px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">Score / $1k</span>
          </div>
          <p className="text-3xl font-bold text-white mt-3 tabular-nums">{efficiencyPerK.toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-1 tabular-nums">${Math.max(0, Number(budget) - results.total_cost).toLocaleString()} unspent buffer</p>
          </div>
        </div>

        {/* Fleet Breakdown & Raw Vector */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Allocated Hardware List */}
          <div className="lg:col-span-2 bg-gray-900/80 p-6 rounded-xl border border-gray-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Allocated Hardware Fleet</h2>
            <span className="text-xs text-gray-400">
              {results.fleet_details?.length || results.fleet_configuration.filter((q) => q > 0).length} distinct models
            </span>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {(results.fleet_details && results.fleet_details.length > 0 ? results.fleet_details : results.fleet_configuration.map((qty, index) => ({
              index,
              name: `Mac Configuration #${index + 1}`,
              quantity: qty,
              subtotal_cost: null,
              subtotal_score: null
            })).filter((item) => item.quantity > 0)).map((item) => {
              const sharePct = item.subtotal_score && results.optimal_score > 0 ? (item.subtotal_score / results.optimal_score) * 100 : 0
              return (
              <div key={item.index} className="bg-gray-950/90 border border-gray-800/90 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 text-xs font-bold rounded bg-blue-600/20 text-blue-300 border border-blue-500/30 tabular-nums">{item.quantity}×</span>
                    <span className="font-medium text-gray-100 text-sm">{item.name}</span>
                  </div>
                  {sharePct > 0 && (
                    <div className="flex items-center gap-2 pt-1">
                      <div className="flex-1 bg-gray-900 h-1.5 rounded-full overflow-hidden max-w-xs">
                        <div className="bg-emerald-400/80 h-full rounded-full" style={{ width: `${sharePct}%` }}/></div>
                        <span className="text-[11px] text-gray-500 tabular-nums">{sharePct.toFixed(1)}% of compute</span>
                      </div>
                  )}
                </div>

                {item.subtotal_cost !== null && (
                  <div className="text-left sm:text-right text-xs tabular-nums shrink-0">
                    <p className="font-semibold text-emerald-400">+{item.subtotal_score.toLocaleString()} pts</p>
                    <p className="text-gray-400 mt-0.5">${item.subtotal_cost.toLocaleString()}</p>
                  </div>
                )}
              </div>)
            })}
            </div>
          </div>

          {/* Raw Genome Vector */}
          <div className="bg-gray-900/80 p-6 rounded-xl border border-gray-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-blue-400">Genome Vector</h2>
              <button type="button" onClick={handleCopyJson} className="text-xs px-2.5 py-1 rounded bg-gray-950 border border-gray-700 text-gray-300 hover:border-blue-500 hover:text-white transition cursor-pointer">
                {copied ? 'Copied!' : 'Copy JSON'}
              </button>
            </div>
            <p className="text-xs text-gray-400 mb-3">
              Optimal chromosome array logged to MLflow (<code className="text-gray-300">optimal_fleet.json</code>):
            </p>
            <div className="bg-gray-950 p-4 rounded-lg font-mono text-xs text-emerald-300 break-words border border-gray-800 leading-relaxed">
              [{results.fleet_configuration.join(', ')}]
            </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-800/80 text-xs text-gray-500 space-y-1">
            <p>Selection: Tournament</p>
            <p>Crossover Rate: 0.80 | Mutation: 0.05</p>
            <p>Max Units / Model: 3</p>
            </div>
          </div>
        </div>
        </>)}
      </div>
      )}
    </div>
  </div>)
}