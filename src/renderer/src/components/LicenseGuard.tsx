import { useQuery } from '@tanstack/react-query'
import { Navigate } from 'react-router-dom'
import type { LicenseInfo } from '../../../shared/types'

interface Props {
  children: React.ReactElement
}

export default function LicenseGuard({ children }: Props): React.ReactElement {
  const { data: license, isLoading } = useQuery<LicenseInfo>({
    queryKey: ['license', 'status'],
    queryFn: () => window.api.license.getStatus(),
    staleTime: 60_000 // 每分鐘重新驗證一次
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background text-muted-foreground text-sm">
        驗證授權中...
      </div>
    )
  }

  if (license?.status !== 'active') {
    return <Navigate to="/license" replace />
  }

  return children
}
