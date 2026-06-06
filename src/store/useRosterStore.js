import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useRosterStore = create(
  persist(
    (set) => ({
      // { [playerId]: 'favorite' | 'like' | 'favorable' | 'no_opinion' | 'avoid' }
      ratings: {},
      username: '',
      activeLeague: 'lck',
      shareOpen: false,

      setRating: (playerId, rating) =>
        set((s) => {
          if (rating === null) {
            const next = { ...s.ratings }
            delete next[playerId]
            return { ratings: next }
          }
          return { ratings: { ...s.ratings, [playerId]: rating } }
        }),

      setUsername: (name) => set({ username: name }),

      resetAll: () => set({ ratings: {} }),

      setActiveLeague: (league) => set({ activeLeague: league }),
      openShare: () => set({ shareOpen: true }),
      closeShare: () => set({ shareOpen: false }),
    }),
    {
      name: 'lol-rolster-ratings',
      partialize: (s) => ({ ratings: s.ratings, username: s.username }),
    }
  )
)

export default useRosterStore
