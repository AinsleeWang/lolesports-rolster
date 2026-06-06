import useRosterStore from '../store/useRosterStore'
import { LEAGUE_COLORS } from '../tokens/colors'
import TeamBlock from './TeamBlock'
import lck2026 from '../data/lck2026'
import lpl2026 from '../data/lpl2026'
import lolesport2026 from '../data/lolesport2026'

const LEAGUES = [
  { key: 'lck',      label: 'LCK',       data: lck2026 },
  { key: 'lpl',      label: 'LPL',       data: lpl2026 },
  { key: 'lolesport',label: 'LoL Esport',data: lolesport2026 },
]

export default function LeagueTabs() {
  const activeLeague = useRosterStore((s) => s.activeLeague)
  const setActiveLeague = useRosterStore((s) => s.setActiveLeague)
  const openShare = useRosterStore((s) => s.openShare)

  const current = LEAGUES.find((l) => l.key === activeLeague)

  return (
    <div>
      <div className="flex gap-2 mb-6 items-center">
        {LEAGUES.map((l) => {
          const isActive = l.key === activeLeague
          return (
            <button
              key={l.key}
              onClick={() => setActiveLeague(l.key)}
              className="px-4 py-1.5 rounded-full text-sm font-semibold border transition-all"
              style={{
                backgroundColor: isActive ? LEAGUE_COLORS[l.key] : 'transparent',
                borderColor: LEAGUE_COLORS[l.key],
                color: isActive ? '#fff' : LEAGUE_COLORS[l.key],
              }}
            >
              {l.label}
            </button>
          )
        })}
        <button
          onClick={openShare}
          className="ml-auto px-3 py-1.5 rounded-full text-sm border border-gray-600 text-gray-400 hover:text-white hover:border-white transition-all"
        >
          分享
        </button>
      </div>

      {current && current.data.map((team) => (
        <TeamBlock key={team.team} team={team} />
      ))}
    </div>
  )
}
