export type genreImages = {
    genre: string,
    url: string
}

export interface AuthUser {
  id: number,
  email: string,
  name: string,
  role: 'listener' | 'artist' | 'admin',
  nickname: string,
  avatarUrl: string,
  profileCoverUrl: string
}

export interface AuthResponse {
  user: AuthUser,
  accessToken: string
}

export interface RefreshResponse {
  accessToken: string
}

export type Role = 'listener' | 'artist' | 'admin'

export type AlbumData = {
  name: string,
  file: File
}

export type TrackData = {
  title: string,
  mp3: File
  genre: string
  coverUrl: File
  features?: string
  playlistId?: string
}

export type FetchTrackData = {
  title: string,
  coverUrl: string
  fileKey: string
  artists: {
    id: number,
    nickname: string
  }[]
  playCount: number,
  duration: number,
  id: number,
  isLiked: boolean,
  uploadedBy: {
    id: number,
    nickname: string,
  }
}

export type TrackList = FetchTrackData[]

export type Playlist = {
  id: number
  createdAt: Date
  name: string
  userId: number
  description: string | null
  isPublic: boolean
  coverUrl: string | null
}

export type PlaylistsData = Playlist[]

export type LikedTrack = {
    id: number
    title: string
    duration: number
    playCount: number
    coverUrl: string | null
    uploadedBy: {
        id: number
        name: string
        nickname: string | null
    }
    artists: {
      id: number,
      nickname: string
    }[]
    isLiked: true
    fileKey: string
};

export type LikedTrackData = LikedTrack[]

export type HistoryTrack = {
    id: number
    title: string
    duration: number
    playCount: number
    coverUrl: string | null
    uploadedBy: {
        id: number
        nickname: string | null
    }
    fileKey: string
    artists: {
      id: number,
      nickname: string
    }[]
    isLiked: boolean
    listenedAt: string
}

export type HistoryList = HistoryTrack[]

export type PublicProfile = {
    id: number
    name: string
    nickname: string | null
    role: Role
    avatarUrl: string | null
    profileCoverUrl: string | null
}