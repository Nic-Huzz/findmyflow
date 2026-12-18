/**
 * ScaleConnectPage — post-checkout connect page for Scale MCP.
 * Shows Claude/ChatGPT connect buttons for active subscribers.
 * Shows "Start free trial" CTA for non-subscribers.
 * Route: /create/scale
 */
import { useState, useEffect } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { checkSubscription } from '../lib/subscriptionService'
import { supabase } from '../lib/supabaseClient'
import '../styles/flow-base.css'

const MCP_URL = 'https://scale-mcp.huzz-b9d.workers.dev/mcp'
const CLAUDE_DEEPLINK = `https://claude.ai/customize/connectors/new?name=Scale&url=${encodeURIComponent(MCP_URL)}`

export default function ScaleConnectPage() {
  const { user, loading: authLoading } = useAuth()
  const [subscriptionStatus, setSubscriptionStatus] = useState(null) // null | 'active' | 'expired' | 'none'
  const [hadTrialBefore, setHadTrialBefore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false)

  // Check for post-checkout redirect
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('payment') === 'success') {
      setShowPaymentSuccess(true)
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [])

  // Check subscription status
  useEffect(() => {
    if (authLoading) return
    async function check() {
      if (!user?.id) {
        setSubscriptionStatus('none')
        setLoading(false)
        return
      }
      const { active, plan } = await checkSubscription(user.id)
      if (active && (plan === 'scale' || plan === 'creator' || plan === 'pro')) {
        setSubscriptionStatus('active')
      } else {
        setSubscriptionStatus('none')
        // Check if they had a previous Scale subscription (for CTA text)
        const { data: prev } = await supabase
          .from('user_subscriptions')
          .select('id')
          .eq('user_id', user.id)
          .eq('plan_type', 'scale')
          .maybeSingle()
        if (prev) setHadTrialBefore(true)
      }
      setLoading(false)
    }
    check()
  }, [user?.id, authLoading])

  async function handleStartTrial() {
    if (!user) {
      window.location.href = '/log-in?redirect=/create/scale'
      return
    }
    setCheckoutLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          return_url: `${window.location.origin}/create/scale`,
          plan_type: 'scale',
        }),
      })
      const { url, message } = await resp.json()
      if (url) {
        window.location.href = url
      } else {
        alert(message || 'Could not create checkout session')
      }
    } catch (err) {
      alert('Something went wrong. Please try again.')
    } finally {
      setCheckoutLoading(false)
    }
  }

  function handleCopyUrl() {
    navigator.clipboard.writeText(MCP_URL)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading || authLoading) {
    return (
      <div className="flow-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div className="flow-loading">Loading...</div>
      </div>
    )
  }

  return (
    <div className="flow-container" style={{ maxWidth: 520, margin: '0 auto', padding: '2rem 1rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🧠</div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Scale</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.5 }}>
          Discover what makes you a category of one. AI-powered personal monopoly builder for experience creators.
        </p>
      </div>

      {showPaymentSuccess && (
        <div style={{
          background: 'var(--color-success-bg, #dcfce7)', border: '1px solid var(--color-success, #22c55e)',
          borderRadius: 12, padding: '1rem', marginBottom: '1.5rem', textAlign: 'center',
          color: 'var(--color-success, #22c55e)', fontWeight: 500,
        }}>
          Payment successful. Connect Scale to start.
        </div>
      )}

      {subscriptionStatus === 'active' ? (
        <>
          {/* Connected state — show connect buttons */}
          <div style={{
            background: 'var(--bg-surface)', border: '1px solid var(--border-default)',
            borderRadius: 16, padding: '1.5rem', marginBottom: '1rem',
          }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-primary)' }}>
              Connect to your AI
            </h2>

            {/* Claude button */}
            <a
              href={CLAUDE_DEEPLINK}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex', alignItems: 'center', gap: '0.75rem',
                padding: '0.875rem 1.25rem', borderRadius: 12,
                background: 'var(--gradient-primary, linear-gradient(135deg, #5e17eb, #E9A23B))',
                color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: '1rem',
                marginBottom: '0.75rem',
              }}
            >
              <span style={{ fontSize: '1.25rem' }}>✨</span>
              Connect with Claude
              <span style={{ marginLeft: 'auto', opacity: 0.8, fontSize: '0.85rem' }}>One click</span>
            </a>

            {/* ChatGPT section */}
            <div style={{
              padding: '0.875rem 1.25rem', borderRadius: 12,
              background: 'var(--bg-muted)', border: '1px solid var(--border-light)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '1.25rem' }}>🤖</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Connect with ChatGPT</span>
              </div>
              <ol style={{ margin: 0, paddingLeft: '1.25rem', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                <li>Go to <strong>chatgpt.com/plugins</strong></li>
                <li>Click <strong>"Add custom MCP server"</strong></li>
                <li>Paste the URL below and save</li>
              </ol>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                <code style={{
                  flex: 1, padding: '0.5rem 0.75rem', borderRadius: 8,
                  background: 'var(--bg-input, #f0f0f0)', fontSize: '0.8rem',
                  color: 'var(--text-primary)', wordBreak: 'break-all',
                  border: '1px solid var(--border-input)',
                }}>
                  {MCP_URL}
                </code>
                <button
                  onClick={handleCopyUrl}
                  style={{
                    padding: '0.5rem 0.75rem', borderRadius: 8, border: '1px solid var(--border-default)',
                    background: 'var(--bg-surface)', cursor: 'pointer', fontSize: '0.85rem',
                    color: 'var(--text-primary)', whiteSpace: 'nowrap',
                  }}
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>

          <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: 1.5 }}>
            Both use the same account. You can connect to both at once.
          </p>
        </>
      ) : (
        <>
          {/* No subscription — show trial CTA */}
          <div style={{
            background: 'var(--bg-surface)', border: '1px solid var(--border-default)',
            borderRadius: 16, padding: '1.5rem', marginBottom: '1rem',
          }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
              What you get
            </h2>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
              {[
                'Build your creator identity through conversation',
                'Run the Blow Up Your Brand pipeline (4 stages)',
                'Plan and track events with smart checklists',
                'Live dashboard with revenue, attendance, repeat rate',
                'Works with Claude and ChatGPT',
              ].map((item, i) => (
                <li key={i} style={{
                  display: 'flex', gap: '0.5rem', padding: '0.4rem 0',
                  color: 'var(--text-secondary)', fontSize: '0.95rem',
                }}>
                  <span style={{ color: 'var(--color-success, #22c55e)' }}>✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={handleStartTrial}
            disabled={checkoutLoading}
            style={{
              width: '100%', padding: '1rem', borderRadius: 12, border: 'none',
              background: 'var(--gradient-primary, linear-gradient(135deg, #5e17eb, #E9A23B))',
              color: '#fff', fontWeight: 700, fontSize: '1.1rem', cursor: 'pointer',
              opacity: checkoutLoading ? 0.7 : 1,
            }}
          >
            {checkoutLoading ? 'Loading...' : hadTrialBefore ? 'Subscribe for $50/month' : 'Start 30-day free trial'}
          </button>
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.75rem' }}>
            {hadTrialBefore ? 'Cancel anytime.' : '$50/month after trial. Cancel anytime.'}
          </p>
        </>
      )}
    </div>
  )
}
