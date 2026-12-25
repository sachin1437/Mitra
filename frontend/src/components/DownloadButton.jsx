import { APK } from '@/site'

export default function DownloadButton({ children = 'Download for Android', className = '' }) {
  return (
    <a className={`button ${className}`} href={APK.href} download>{children}</a>
  )
}
