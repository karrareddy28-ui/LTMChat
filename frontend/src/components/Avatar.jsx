const STATUS_COLORS = {
  ONLINE: 'bg-green-400',
  AWAY: 'bg-yellow-400',
  DND: 'bg-red-400',
  OFFLINE: 'bg-gray-500'
}

const COLORS = ['bg-brand-600', 'bg-purple-600', 'bg-pink-600', 'bg-teal-600', 'bg-orange-600', 'bg-cyan-600']

function getColor(name = '') {
  const idx = name.charCodeAt(0) % COLORS.length
  return COLORS[idx]
}

export default function Avatar({ user, size = 'md', showStatus = false, className = '' }) {
  const sizes = { xs: 'w-6 h-6 text-[10px]', sm: 'w-8 h-8 text-xs', md: 'w-9 h-9 text-sm', lg: 'w-11 h-11 text-base', xl: 'w-14 h-14 text-lg' }
  const dotSizes = { xs: 'w-2 h-2', sm: 'w-2.5 h-2.5', md: 'w-3 h-3', lg: 'w-3.5 h-3.5', xl: 'w-4 h-4' }
  const initials = (user?.name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className={`relative inline-flex flex-shrink-0 ${className}`}>
      {user?.avatar ? (
        <img src={user.avatar} alt={user.name} className={`${sizes[size]} rounded-full object-cover`} />
      ) : (
        <div className={`${sizes[size]} ${getColor(user?.name)} rounded-full flex items-center justify-center font-semibold text-white flex-shrink-0`}>
          {initials}
        </div>
      )}
      {showStatus && user?.status && (
        <span className={`absolute -bottom-0.5 -right-0.5 ${dotSizes[size]} ${STATUS_COLORS[user.status] || STATUS_COLORS.OFFLINE} rounded-full border-2 border-[#1a1d23]`} />
      )}
    </div>
  )
}
