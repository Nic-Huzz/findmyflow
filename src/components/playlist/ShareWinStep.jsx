/**
 * ShareWinStep — share screen shown after courage challenge completion.
 *
 * Sharing is the default action. Photo is optional enrichment.
 * "Keep private" posts a minimal anonymous entry instead.
 * If a photo is selected, it also creates a playlist_feed post for the
 * media-rich feed (separate from community_feed).
 */
import { useEffect, useRef, useState } from 'react'
import {
  uploadFeedMedia,
  createFeedPost,
  fetchPostEnrichment,
} from '../../lib/playlistFeedService'
import { postSharedWahoo } from '../../lib/communityFeed'
import './ShareWinStep.css'

export default function ShareWinStep({
  userId,
  challenge,
  beforeState,
  afterState,
  questLabel,
  onDone,
}) {
  const fileInputRef = useRef(null)
  const sharingRef = useRef(false)
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [dimensions, setDimensions] = useState({ w: null, h: null })
  const [sharing, setSharing] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    return () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }
  }, [previewUrl])

  const handleFilePick = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) { setError('Please choose an image'); return }
    if (f.size > 5 * 1024 * 1024) { setError('Image must be under 5MB'); return }
    setError(null)
    setFile(f)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    const url = URL.createObjectURL(f)
    setPreviewUrl(url)
    const img = new Image()
    img.onload = () => setDimensions({ w: img.naturalWidth, h: img.naturalHeight })
    img.src = url
  }

  const handleShare = async () => {
    if (sharingRef.current) return
    sharingRef.current = true
    setSharing(true)
    setError(null)
    try {
      let publicUrl = null

      // If photo selected, upload and create playlist_feed post
      if (file) {
        const enrichment = await fetchPostEnrichment(userId)
        const { publicUrl: url } = await uploadFeedMedia(userId, file)
        publicUrl = url
        await createFeedPost({
          userId,
          groanChallengeId: challenge?.id,
          challengeTitle: challenge?.title || challenge?.source_label || null,
          visibilityLayer: challenge?.visibility_layer || null,
          beforeState,
          afterState,
          mediaUrl: url,
          mediaWidth: dimensions.w,
          mediaHeight: dimensions.h,
          caption: null,
          enrichment,
        })
      }

      // Build enrichment metadata for community_feed
      const metadata = {}
      if (challenge?.dimension_values) metadata.dimension_values = challenge.dimension_values
      if (questLabel) metadata.quest_label = questLabel
      if (afterState) metadata.ns_after_state = afterState

      await postSharedWahoo(
        userId,
        challenge?.title || challenge?.source_label || 'Completed a courage challenge',
        null,
        publicUrl,
        Object.keys(metadata).length > 0 ? metadata : null
      )

      setSharing(false)
      onDone?.({ shared: true })
    } catch (err) {
      console.error('Share error:', err)
      setError(err.message || 'Something went wrong')
      setSharing(false)
    }
  }

  const handleSkip = () => onDone?.({ shared: false })

  return (
    <div className="sws-container">
      <h2 className="sws-title">Share with the community?</h2>
      <p className="sws-subtitle">
        Everyone loves seeing courage challenges.
      </p>

      {!previewUrl && (
        <button type="button" className="sws-picker" onClick={() => fileInputRef.current?.click()}>
          <span className="sws-picker-icon">📷</span>
          <span className="sws-picker-label">Add a photo</span>
          <span className="sws-picker-hint">(optional)</span>
        </button>
      )}

      {previewUrl && (
        <div className="sws-preview-wrap">
          <img src={previewUrl} alt="Preview" className="sws-preview" />
          <button type="button" className="sws-replace-btn" onClick={() => fileInputRef.current?.click()}>
            Replace
          </button>
        </div>
      )}

      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFilePick} style={{ display: 'none' }} />

      {error && <p className="sws-error">{error}</p>}

      <div className="sws-actions">
        <button type="button" className="sws-share-btn" onClick={handleShare} disabled={sharing}>
          {sharing ? 'Sharing...' : 'Share'}
        </button>
        <button type="button" className="sws-done-btn" onClick={handleSkip} disabled={sharing}>
          Keep private
        </button>
      </div>
    </div>
  )
}
