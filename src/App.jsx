import { useState } from 'react'
import LeagueTabs from './components/LeagueTabs'
import ShareModal from './components/ShareModal'
import useRosterStore from './store/useRosterStore'

function UsernameModal({ onConfirm }) {
  const [input, setInput] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const name = input.trim()
    if (name) onConfirm(name)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-8 w-80 shadow-xl">
        <h2 className="text-white text-lg font-bold mb-1">歡迎來到 LoL Rolster</h2>
        <p className="text-white/60 text-sm mb-5">你的名稱 / 帳號？</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            autoFocus
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="輸入名稱…"
            className="rounded-xl px-4 py-2 bg-white/20 text-white placeholder-white/40 border border-white/20 outline-none focus:border-white/60"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="rounded-xl py-2 bg-white/20 hover:bg-white/30 text-white font-semibold transition disabled:opacity-40"
          >
            確認
          </button>
        </form>
      </div>
    </div>
  )
}

export default function App() {
  const shareOpen  = useRosterStore((s) => s.shareOpen)
  const username   = useRosterStore((s) => s.username)
  const setUsername = useRosterStore((s) => s.setUsername)
  const openShare  = useRosterStore((s) => s.openShare)

  const showUsernameModal = !username

  return (
    <div className="min-h-screen text-white" style={{ backgroundColor: '#BFA882' }}>
      {showUsernameModal && (
        <UsernameModal onConfirm={(name) => setUsername(name)} />
      )}

      <header
        className="px-4 py-3 flex items-center justify-between sticky top-0 z-10 backdrop-blur-sm"
        style={{ backgroundColor: 'rgba(0,0,0,0.15)' }}
      >
        <h1 className="text-xl font-bold tracking-wide">LoL Rolster</h1>
        {username && (
          <span className="text-sm text-white/70">{username}</span>
        )}
      </header>

      <main id="rolster-result" className="px-4 py-6 pb-24">
        <LeagueTabs />
      </main>

      {/* Fixed share button */}
      <div className="fixed bottom-0 left-0 right-0 z-20 flex justify-center pb-5 pointer-events-none">
        <button
          onClick={openShare}
          className="pointer-events-auto px-6 py-3 rounded-full font-semibold text-sm shadow-lg transition"
          style={{ backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff', backdropFilter: 'blur(8px)' }}
        >
          分享我的 Rolster
        </button>
      </div>

      {shareOpen && <ShareModal />}
    </div>
  )
}
