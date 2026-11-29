import React, { useState } from 'react';

export function getSavedProfilePrefs() {
  try {
    const raw = localStorage.getItem('hyperflow_profile_prefs');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getUserDisplayName(user) {
  const saved = getSavedProfilePrefs();
  if (saved.displayName && saved.displayName.trim()) {
    return saved.displayName.trim();
  }
  return (
    user?.displayName ||
    user?.full_name ||
    user?.name ||
    user?.username ||
    user?.email ||
    'Workspace User'
  );
}

export function getUserTeamName(user, isBypassed = false) {
  const saved = getSavedProfilePrefs();
  if (saved.teamName && saved.teamName.trim()) {
    return saved.teamName.trim();
  }
  return (
    user?.team ||
    user?.organization ||
    (isBypassed ? 'Local Workspace' : 'Personal Workspace')
  );
}

export function getUserInitials(user) {
  const label = (
    getUserDisplayName(user) ||
    user?.username ||
    user?.email ||
    'HF'
  ).trim();
  const words = label.split(/[\s._-]+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return label.slice(0, 2).toUpperCase() || 'HF';
}

export function getUserAvatarUrl(user) {
  return (
    user?.avatarUrl ||
    user?.avatar_url ||
    user?.picture ||
    user?.avatar ||
    user?.photoURL ||
    ''
  );
}

export default function UserAvatar({ user, size = 22, style = {} }) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatarUrl = !imgFailed ? getUserAvatarUrl(user) : '';
  const initials = getUserInitials(user);

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={getUserDisplayName(user)}
        onError={() => setImgFailed(true)}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          objectFit: 'cover',
          flexShrink: 0,
          border: '1px solid rgba(0, 0, 0, 0.12)',
          ...style,
        }}
      />
    );
  }

  return (
    <span
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        background: '#18181b',
        color: '#ffffff',
        fontSize: `${Math.max(9, Math.round(size * 0.42))}px`,
        fontWeight: 700,
        letterSpacing: '0.02em',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        userSelect: 'none',
        ...style,
      }}
    >
      {initials}
    </span>
  );
}
