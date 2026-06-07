import { ref, computed, watch } from 'vue'

const STORAGE_KEY = 'travelingout.favorites.v1'

export interface FavoriteCity {
  city: string
  province: string
  spots: string[]
  foods: string[]
  themeName: string
  savedAt: number
}

function load(): FavoriteCity[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed as FavoriteCity[]
  } catch (e) {
    console.warn('useFavorites load failed', e)
  }
  return []
}

const favorites = ref<FavoriteCity[]>(load())

watch(favorites, (val) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
  } catch (e) {
    console.warn('useFavorites save failed', e)
  }
}, { deep: true })

export function useFavorites() {
  const count = computed(() => favorites.value.length)

  function isFavorite(city: string): boolean {
    return favorites.value.some(f => f.city === city)
  }

  function add(fav: Omit<FavoriteCity, 'savedAt'>) {
    if (isFavorite(fav.city)) return
    favorites.value.unshift({ ...fav, savedAt: Date.now() })
  }

  function remove(city: string) {
    favorites.value = favorites.value.filter(f => f.city !== city)
  }

  function toggle(fav: Omit<FavoriteCity, 'savedAt'>) {
    if (isFavorite(fav.city)) remove(fav.city)
    else add(fav)
  }

  function clear() {
    favorites.value = []
  }

  return {
    favorites,
    count,
    isFavorite,
    add,
    remove,
    toggle,
    clear,
  }
}
