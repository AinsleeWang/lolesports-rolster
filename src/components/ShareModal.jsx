import html2canvas from 'html2canvas'
import useRosterStore from '../store/useRosterStore'
import lck2026 from '../data/lck2026'
import lpl2026 from '../data/lpl2026'
import lolesport2026 from '../data/lolesport2026'

const ALL_DATA = { lck: lck2026, lpl: lpl2026, lolesport: lolesport2026 }

const RATINGS = ['favorite', 'like', 'favorable', 'no_opinion', 'avoid']

const RATING_LABELS = {
  favorite: '最愛', like: '喜歡', favorable: '好感',
  no_opinion: '普通', avoid: '不喜',
}

// Dot colors for preview badges (matches PlayerCard CARD_COLORS)
const DOT_COLORS = {
  favorite:   '#3D4FCC',
  like:       '#3D8C3D',
  favorable:  '#8C7D3D',
  no_opinion: '#888888',
  avoid:      '#8C3D3D',
}

async function captureResultImage() {
  const el = document.getElementById('rolster-result')
  if (!el) throw new Error('rolster-result element not found')
  return html2canvas(el, { backgroundColor: '#BFA882', useCORS: true, scale: 2 })
}

export default function ShareModal() {
  const closeShare   = useRosterStore((s) => s.closeShare)
  const activeLeague = useRosterStore((s) => s.activeLeague)
  const username     = useRosterStore((s) => s.username)
  const ratings      = useRosterStore((s) => s.ratings)

  const teams = ALL_DATA[activeLeague] ?? []
  const allTeams = Object.values(ALL_DATA).flat()

  async function handleDownload() {
    const canvas = await captureResultImage()
    const link = document.createElement('a')
    link.download = `lol-rolster-${activeLeague}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  async function handleShare() {
    const canvas = await captureResultImage()
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    const file = new File([blob], 'lol-rolster.png', { type: 'image/png' })

    if (navigator.share && navigator.canShare({ files: [file] })) {
      await navigator.share({ title: 'LoL Rolster', text: `${username} 的選手評分`, files: [file] })
    } else {
      await navigator.clipboard.writeText(window.location.href).catch(() => {})
      alert('連結已複製到剪貼簿！')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={closeShare}
    >
      <div
        className="rounded-2xl p-6 max-w-lg w-full mx-4 max-h-[85vh] overflow-y-auto shadow-2xl"
        style={{ backgroundColor: '#1a1a2e' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-white font-bold text-lg">我的評分預覽</h2>
            {username && <p className="text-white/50 text-xs mt-0.5">{username}</p>}
          </div>
          <button onClick={closeShare} className="text-white/40 hover:text-white text-xl leading-none">✕</button>
        </div>

        {/* Rating summary */}
        <div className="rounded-xl p-4 mb-5" style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
          <p className="text-xs text-white/30 mb-4 uppercase tracking-widest">
            {activeLeague.toUpperCase()} 2026
          </p>
          {RATINGS.map((rating) => {
            const players = allTeams.flatMap((t) =>
              t.players.filter((p) => ratings[p.id] === rating)
            )
            if (!players.length) return null
            const color = DOT_COLORS[rating]
            return (
              <div key={rating} className="mb-3">
                <p className="text-xs font-bold mb-1.5" style={{ color }}>
                  {RATING_LABELS[rating]}
                </p>
                <div className="flex flex-wrap gap-1">
                  {players.map((p) => (
                    <span
                      key={p.id}
                      className="text-xs px-2 py-0.5 rounded-full font-medium text-white"
                      style={{ backgroundColor: `${color}33`, border: `1px solid ${color}66` }}
                    >
                      {p.name}
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
          {Object.keys(ratings).length === 0 && (
            <p className="text-white/30 text-sm">尚未評分任何選手</p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleDownload}
            className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition"
            style={{ backgroundColor: 'rgba(255,255,255,0.12)', color: '#fff' }}
          >
            下載 PNG
          </button>
          <button
            onClick={handleShare}
            className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition"
            style={{ backgroundColor: '#3D4FCC', color: '#fff' }}
          >
            分享
          </button>
        </div>
      </div>
    </div>
  )
}
