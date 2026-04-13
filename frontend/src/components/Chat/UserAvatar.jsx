const SIZES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg'
}

const COLORS = [
  'bg-purple-600', 'bg-blue-600', 'bg-teal-600',
  'bg-green-600', 'bg-yellow-600', 'bg-orange-600',
  'bg-pink-600', 'bg-red-600', 'bg-indigo-600'
]

function getColor(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return COLORS[Math.abs(hash) % COLORS.length]
}

function getInitials(name = '') {
  const parts = name.trim().split(' ')
  if (parts.length === 1) return parts[0][0]?.toUpperCase() || '?'
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function UserAvatar({ user, size = 'md', className = '' }) {
  const sizeClass = SIZES[size] || SIZES.md
  const name = user?.name || ''

  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={name}
        className={`${sizeClass} rounded-full object-cover flex-shrink-0 ${className}`}
      />
    )
  }

  return (
    <div className={`${sizeClass} rounded-full ${getColor(name)} flex items-center justify-center font-medium text-white flex-shrink-0 ${className}`}>
      {getInitials(name)}
    </div>
  )
}
