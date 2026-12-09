package db

import "time"

type User struct {
	ID          string    `json:"id"`
	Issuer      string    `json:"-"`
	Subject     string    `json:"-"`
	Email       string    `json:"email"`
	DisplayName string    `json:"displayName"`
	AvatarURL   string    `json:"avatarUrl,omitempty"`
	CreatedAt   time.Time `json:"createdAt"`
}

type Session struct {
	ID              string
	UserID          string
	TokenHash       []byte
	CSRFToken       string
	RefreshTokenEnc []byte
	TokenExpiresAt  *time.Time
	ExpiresAt       time.Time
	RevokedAt       *time.Time
	UserAgent       string
	CreatedAt       time.Time
	LastSeenAt      time.Time
}

type SessionSummary struct {
	ID         string    `json:"id"`
	UserAgent  string    `json:"userAgent"`
	CreatedAt  time.Time `json:"createdAt"`
	LastSeenAt time.Time `json:"lastSeenAt"`
	ExpiresAt  time.Time `json:"expiresAt"`
	IsCurrent  bool      `json:"isCurrent"`
}

type Preferences struct {
	Favorites   []string `json:"favorites"`
	RecentPaths []string `json:"recentPaths"`
	Theme       string   `json:"theme"`
	Locale      string   `json:"locale"`
}

type HistoryEntry struct {
	ID           int64     `json:"id"`
	UserID       string    `json:"-"`
	SessionID    string    `json:"sessionId"`
	ToolPath     string    `json:"toolPath"`
	Sensitivity  string    `json:"sensitivity"`
	PayloadJSON  *string   `json:"payload,omitempty"`
	PayloadBytes int       `json:"payloadBytes"`
	CreatedAt    time.Time `json:"createdAt"`
}

type ToolUsageStat struct {
	ToolPath   string    `json:"toolPath"`
	Count      int       `json:"count"`
	LastUsedAt time.Time `json:"lastUsedAt"`
}

type DailyUsageStat struct {
	Date  string `json:"date"`
	Count int    `json:"count"`
}

type HistoryStats struct {
	TotalUses       int              `json:"totalUses"`
	SessionUses     int              `json:"sessionUses"`
	UniqueToolsUsed int              `json:"uniqueToolsUsed"`
	SavedSnapshots  int              `json:"savedSnapshots"`
	ActiveSessions  int              `json:"activeSessions"`
	TopTools        []ToolUsageStat  `json:"topTools"`
	DailyActivity   []DailyUsageStat `json:"dailyActivity"`
}
