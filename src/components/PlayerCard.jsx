import { RATING_COLORS, ROLE_COLORS } from '../tokens/colors'
import useRosterStore from '../store/useRosterStore'

const RATINGS = ['favorite', 'like', 'favorable', 'no_opinion', 'avoid']

const RATING_LABELS = {
  favorite:   '最愛',
  like:       '喜歡',
  favorable:  '好感',
  no_opinion: '普通',
  avoid:      '不喜',
}

export default function PlayerCard({ player }) {
  const { id, name, role } = player
  const ratings   = useRosterStore((s) => s.ratings)
  const setRating = useRosterStore((s) => s.setRating)

  const current = ratings[id] ?? null
  const cardColor = current ? RATING_COLORS[current] : null

  function handleDotClick(rating) {
    setRating(id, current === rating ? null : rating)
  }

  return (
    <div
      className="rounded-xl border p-3 flex flex-col gap-2 transition-all"
      style={{
        backgroundColor: cardColor ? cardColor.bg : 'rgba(255,255,255,0.05)',
        borderColor:     cardColor ? cardColor.border : 'rgba(255,255,255,0.10)',
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="text-xs font-bold px-1.5 py-0.5 rounded"
          style={{
            backgroundColor: `${ROLE_COLORS[role] ?? '#888'}33`,
            color: ROLE_COLORS[role] ?? '#888',
          }}
        >
          {role[0]}
        </span>
        <span className="font-semibold text-sm text-white leading-tight">{name}</span>
      </div>

      {/* Five rating dots */}
      <div className="flex gap-1.5 flex-wrap">
        {RATINGS.map((r) => {
          const isActive = current === r
          const dotColor = RATING_COLORS[r].border
          return (
            <button
              key={r}
              title={RATING_LABELS[r]}
              onClick={() => handleDotClick(r)}
              className="w-4 h-4 rounded-full border transition-all"
              style={{
                backgroundColor: isActive ? dotColor : 'transparent',
                borderColor: dotColor === 'transparent' ? 'rgba(255,255,255,0.25)' : dotColor,
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
