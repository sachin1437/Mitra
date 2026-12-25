import { useEffect } from 'react'

const HOME_TITLE = 'Mitra: an AI friend for late nights'

export function usePageTitle(title) {
  useEffect(() => { document.title = title ? `${title} | Mitra` : HOME_TITLE }, [title])
}
