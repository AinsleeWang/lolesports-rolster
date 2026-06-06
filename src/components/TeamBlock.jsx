import PlayerCard from './PlayerCard'

export default function TeamBlock({ team }) {
  return (
    <div className="mb-6">
      <h2 className="text-base font-bold text-white mb-3 uppercase tracking-widest opacity-80">
        {team.team}
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
        {team.players.map((p) => (
          <PlayerCard key={p.id} player={p} />
        ))}
      </div>
    </div>
  )
}
