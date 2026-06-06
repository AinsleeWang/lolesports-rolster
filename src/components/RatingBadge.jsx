import { RATING_COLORS } from '../tokens/colors'

const LABELS = {
  favorite:   '最愛',
  like:       '喜歡',
  favorable:  '好感',
  no_opinion: '普通',
  avoid:      '不喜',
}

export default function RatingBadge({ rating, onClick, active = false }) {
  const color = RATING_COLORS[rating]
  return (
    <button
      onClick={onClick}
      style={{
        backgroundColor: active ? color.bg : 'transparent',
        color: active ? color.text : color.bg,
        borderColor: color.border,
      }}
      className="text-xs px-2 py-0.5 rounded-full border font-medium transition-all"
    >
      {LABELS[rating]}
    </button>
  )
}
