package db

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"
	"time"

	_ "github.com/go-sql-driver/mysql"
	"github.com/google/uuid"

	"github.com/daviante-org/dgtools/backend/migrations"
)

var ErrNotFound = errors.New("not found")

type Store struct {
	db *sql.DB
}

func Open(dsn string) (*Store, error) {
	conn, err := sql.Open("mysql", dsn)
	if err != nil {
		return nil, err
	}
	conn.SetMaxOpenConns(25)
	conn.SetMaxIdleConns(10)
	conn.SetConnMaxLifetime(5 * time.Minute)
	conn.SetConnMaxIdleTime(2 * time.Minute)

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := conn.PingContext(ctx); err != nil {
		_ = conn.Close()
		return nil, err
	}
	return &Store{db: conn}, nil
}

func (s *Store) Close() error {
	return s.db.Close()
}

func (s *Store) Ping(ctx context.Context) error {
	return s.db.PingContext(ctx)
}

// AutoMigrate executes the embedded idempotent DDL statements.
func (s *Store) AutoMigrate(ctx context.Context) error {
	for _, stmt := range strings.Split(migrations.InitUpSQL, ";") {
		q := strings.TrimSpace(stmt)
		if q == "" {
			continue
		}
		if _, err := s.db.ExecContext(ctx, q); err != nil {
			return err
		}
	}
	return nil
}

func (s *Store) UpsertUser(ctx context.Context, issuer, subject, email, displayName, avatarURL string) (*User, error) {
	var existing User
	err := s.db.QueryRowContext(ctx, `
		SELECT id, issuer, subject, email, display_name, avatar_url, created_at
		FROM users
		WHERE issuer = ? AND subject = ?
	`, issuer, subject).Scan(
		&existing.ID, &existing.Issuer, &existing.Subject,
		&existing.Email, &existing.DisplayName, &existing.AvatarURL, &existing.CreatedAt,
	)
	if err == nil {
		_, err = s.db.ExecContext(ctx, `
			UPDATE users SET email = ?, display_name = ?, avatar_url = ? WHERE id = ?
		`, email, displayName, avatarURL, existing.ID)
		if err != nil {
			return nil, err
		}
		existing.Email = email
		existing.DisplayName = displayName
		existing.AvatarURL = avatarURL
		return &existing, nil
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return nil, err
	}

	id := uuid.NewString()
	now := time.Now().UTC()
	_, err = s.db.ExecContext(ctx, `
		INSERT INTO users (id, issuer, subject, email, display_name, avatar_url, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?)
	`, id, issuer, subject, email, displayName, avatarURL, now, now)
	if err != nil {
		return nil, err
	}
	return &User{
		ID:          id,
		Issuer:      issuer,
		Subject:     subject,
		Email:       email,
		DisplayName: displayName,
		AvatarURL:   avatarURL,
		CreatedAt:   now,
	}, nil
}

func (s *Store) CreateSession(ctx context.Context, sess *Session) error {
	_, err := s.db.ExecContext(ctx, `
		INSERT INTO sessions (id, user_id, token_hash, csrf_token, refresh_token_enc, token_expires_at, expires_at, user_agent, created_at, last_seen_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, sess.ID, sess.UserID, sess.TokenHash, sess.CSRFToken, sess.RefreshTokenEnc, sess.TokenExpiresAt, sess.ExpiresAt, sess.UserAgent, sess.CreatedAt, sess.LastSeenAt)
	return err
}

func (s *Store) GetSessionWithUserByTokenHash(ctx context.Context, tokenHash []byte) (*Session, *User, error) {
	var sess Session
	var user User
	var tokenExp sql.NullTime
	var revoked sql.NullTime

	err := s.db.QueryRowContext(ctx, `
		SELECT
			s.id, s.user_id, s.token_hash, s.csrf_token, s.refresh_token_enc,
			s.token_expires_at, s.expires_at, s.revoked_at, s.user_agent, s.created_at, s.last_seen_at,
			u.id, u.issuer, u.subject, u.email, u.display_name, u.avatar_url, u.created_at
		FROM sessions s
		INNER JOIN users u ON u.id = s.user_id
		WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > UTC_TIMESTAMP(3)
	`, tokenHash).Scan(
		&sess.ID, &sess.UserID, &sess.TokenHash, &sess.CSRFToken, &sess.RefreshTokenEnc,
		&tokenExp, &sess.ExpiresAt, &revoked, &sess.UserAgent, &sess.CreatedAt, &sess.LastSeenAt,
		&user.ID, &user.Issuer, &user.Subject, &user.Email, &user.DisplayName, &user.AvatarURL, &user.CreatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil, ErrNotFound
	}
	if err != nil {
		return nil, nil, err
	}
	if tokenExp.Valid {
		t := tokenExp.Time
		sess.TokenExpiresAt = &t
	}
	if revoked.Valid {
		t := revoked.Time
		sess.RevokedAt = &t
	}
	return &sess, &user, nil
}

func (s *Store) UpdateSessionRefresh(ctx context.Context, sessionID string, refreshEnc []byte, tokenExp *time.Time) error {
	_, err := s.db.ExecContext(ctx, `
		UPDATE sessions
		SET refresh_token_enc = ?, token_expires_at = ?, last_seen_at = UTC_TIMESTAMP(3)
		WHERE id = ? AND revoked_at IS NULL
	`, refreshEnc, tokenExp, sessionID)
	return err
}

func (s *Store) TouchSession(ctx context.Context, sessionID string) error {
	_, err := s.db.ExecContext(ctx, `UPDATE sessions SET last_seen_at = UTC_TIMESTAMP(3) WHERE id = ?`, sessionID)
	return err
}

func (s *Store) RevokeSession(ctx context.Context, userID, sessionID string) error {
	res, err := s.db.ExecContext(ctx, `
		UPDATE sessions SET revoked_at = UTC_TIMESTAMP(3)
		WHERE id = ? AND user_id = ? AND revoked_at IS NULL
	`, sessionID, userID)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Store) ListActiveSessions(ctx context.Context, userID, currentSessionID string) ([]SessionSummary, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT id, user_agent, created_at, last_seen_at, expires_at
		FROM sessions
		WHERE user_id = ? AND revoked_at IS NULL AND expires_at > UTC_TIMESTAMP(3)
		ORDER BY last_seen_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]SessionSummary, 0)
	for rows.Next() {
		var item SessionSummary
		if err := rows.Scan(&item.ID, &item.UserAgent, &item.CreatedAt, &item.LastSeenAt, &item.ExpiresAt); err != nil {
			return nil, err
		}
		item.IsCurrent = item.ID == currentSessionID
		out = append(out, item)
	}
	return out, rows.Err()
}

func (s *Store) GetPreferences(ctx context.Context, userID string) (*Preferences, error) {
	var favRaw, recRaw []byte
	var theme, locale string
	err := s.db.QueryRowContext(ctx, `
		SELECT favorites_json, recent_paths_json, theme, locale
		FROM user_preferences
		WHERE user_id = ?
	`, userID).Scan(&favRaw, &recRaw, &theme, &locale)
	if errors.Is(err, sql.ErrNoRows) {
		return &Preferences{
			Favorites:   []string{},
			RecentPaths: []string{},
			Theme:       "dark",
			Locale:      "en",
		}, nil
	}
	if err != nil {
		return nil, err
	}

	prefs := &Preferences{
		Favorites:   []string{},
		RecentPaths: []string{},
		Theme:       theme,
		Locale:      locale,
	}
	_ = json.Unmarshal(favRaw, &prefs.Favorites)
	_ = json.Unmarshal(recRaw, &prefs.RecentPaths)
	return prefs, nil
}

func (s *Store) SavePreferences(ctx context.Context, userID string, prefs *Preferences) error {
	favJSON, err := json.Marshal(prefs.Favorites)
	if err != nil {
		return err
	}
	recJSON, err := json.Marshal(prefs.RecentPaths)
	if err != nil {
		return err
	}
	_, err = s.db.ExecContext(ctx, `
		INSERT INTO user_preferences (user_id, favorites_json, recent_paths_json, theme, locale)
		VALUES (?, ?, ?, ?, ?)
		ON DUPLICATE KEY UPDATE
			favorites_json = VALUES(favorites_json),
			recent_paths_json = VALUES(recent_paths_json),
			theme = VALUES(theme),
			locale = VALUES(locale)
	`, userID, favJSON, recJSON, prefs.Theme, prefs.Locale)
	return err
}

func (s *Store) InsertHistory(ctx context.Context, entry *HistoryEntry, maxPerUser int) (int64, error) {
	res, err := s.db.ExecContext(ctx, `
		INSERT INTO tool_history (user_id, session_id, tool_path, sensitivity, payload_json, payload_bytes, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`, entry.UserID, entry.SessionID, entry.ToolPath, entry.Sensitivity, entry.PayloadJSON, entry.PayloadBytes, entry.CreatedAt)
	if err != nil {
		return 0, err
	}
	id, err := res.LastInsertId()
	if err != nil {
		return 0, err
	}

	// Best-effort enforce per-user history retention cap (keep newest maxPerUser entries)
	if maxPerUser > 0 {
		_, _ = s.db.ExecContext(ctx, `
			DELETE FROM tool_history
			WHERE user_id = ? AND id NOT IN (
				SELECT id FROM (
					SELECT id FROM tool_history WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?
				) AS keep_rows
			)
		`, entry.UserID, entry.UserID, maxPerUser)
	}
	return id, nil
}

func (s *Store) ListHistory(ctx context.Context, userID, sessionID, toolPath string, limit, offset int) ([]HistoryEntry, error) {
	var args []any
	var where []string
	where = append(where, "user_id = ?")
	args = append(args, userID)

	if sessionID != "" {
		where = append(where, "session_id = ?")
		args = append(args, sessionID)
	}
	if toolPath != "" {
		where = append(where, "tool_path = ?")
		args = append(args, toolPath)
	}
	args = append(args, limit, offset)

	query := `
		SELECT id, user_id, session_id, tool_path, sensitivity, payload_json, payload_bytes, created_at
		FROM tool_history
		WHERE ` + strings.Join(where, " AND ") + `
		ORDER BY created_at DESC, id DESC
		LIMIT ? OFFSET ?
	`
	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]HistoryEntry, 0)
	for rows.Next() {
		var item HistoryEntry
		var payload sql.NullString
		if err := rows.Scan(
			&item.ID, &item.UserID, &item.SessionID, &item.ToolPath,
			&item.Sensitivity, &payload, &item.PayloadBytes, &item.CreatedAt,
		); err != nil {
			return nil, err
		}
		if payload.Valid {
			p := payload.String
			item.PayloadJSON = &p
		}
		out = append(out, item)
	}
	return out, rows.Err()
}

func (s *Store) DeleteHistoryEntry(ctx context.Context, userID string, id int64) error {
	res, err := s.db.ExecContext(ctx, `DELETE FROM tool_history WHERE id = ? AND user_id = ?`, id, userID)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Store) ClearSessionHistory(ctx context.Context, userID, sessionID string) error {
	_, err := s.ClearHistory(ctx, userID, sessionID, "")
	return err
}

func (s *Store) ClearHistory(ctx context.Context, userID, sessionID, toolPath string) (int64, error) {
	where := []string{"user_id = ?"}
	args := []any{userID}

	if sessionID != "" {
		where = append(where, "session_id = ?")
		args = append(args, sessionID)
	}
	if toolPath != "" {
		where = append(where, "tool_path = ?")
		args = append(args, toolPath)
	}

	res, err := s.db.ExecContext(ctx, `DELETE FROM tool_history WHERE `+strings.Join(where, " AND "), args...)
	if err != nil {
		return 0, err
	}
	n, _ := res.RowsAffected()
	return n, nil
}

func (s *Store) GetHistoryStats(ctx context.Context, userID, sessionID string, days int) (*HistoryStats, error) {
	if days < 1 || days > 90 {
		days = 14
	}

	stats := &HistoryStats{
		TopTools:      make([]ToolUsageStat, 0),
		DailyActivity: make([]DailyUsageStat, 0, days),
	}

	var sessionUses, savedSnapshots sql.NullInt64
	if err := s.db.QueryRowContext(ctx, `
		SELECT
			COUNT(*),
			COALESCE(SUM(CASE WHEN session_id = ? THEN 1 ELSE 0 END), 0),
			COUNT(DISTINCT tool_path),
			COALESCE(SUM(CASE WHEN sensitivity = 'full' AND payload_json IS NOT NULL THEN 1 ELSE 0 END), 0)
		FROM tool_history
		WHERE user_id = ?
	`, sessionID, userID).Scan(&stats.TotalUses, &sessionUses, &stats.UniqueToolsUsed, &savedSnapshots); err != nil {
		return nil, err
	}
	stats.SessionUses = int(sessionUses.Int64)
	stats.SavedSnapshots = int(savedSnapshots.Int64)

	if err := s.db.QueryRowContext(ctx, `
		SELECT COUNT(*)
		FROM sessions
		WHERE user_id = ? AND revoked_at IS NULL AND expires_at > UTC_TIMESTAMP(3)
	`, userID).Scan(&stats.ActiveSessions); err != nil {
		return nil, err
	}

	topRows, err := s.db.QueryContext(ctx, `
		SELECT tool_path, COUNT(*) AS cnt, MAX(created_at) AS last_used
		FROM tool_history
		WHERE user_id = ?
		GROUP BY tool_path
		ORDER BY cnt DESC, last_used DESC
		LIMIT 10
	`, userID)
	if err != nil {
		return nil, err
	}
	defer topRows.Close()
	for topRows.Next() {
		var t ToolUsageStat
		if err := topRows.Scan(&t.ToolPath, &t.Count, &t.LastUsedAt); err != nil {
			return nil, err
		}
		stats.TopTools = append(stats.TopTools, t)
	}
	if err := topRows.Err(); err != nil {
		return nil, err
	}

	dailyRows, err := s.db.QueryContext(ctx, `
		SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day_key, COUNT(*) AS cnt
		FROM tool_history
		WHERE user_id = ? AND created_at >= DATE_SUB(UTC_DATE(), INTERVAL ? DAY)
		GROUP BY day_key
		ORDER BY day_key ASC
	`, userID, days-1)
	if err != nil {
		return nil, err
	}
	defer dailyRows.Close()

	countsByDay := make(map[string]int, days)
	for dailyRows.Next() {
		var dayKey string
		var cnt int
		if err := dailyRows.Scan(&dayKey, &cnt); err != nil {
			return nil, err
		}
		countsByDay[dayKey] = cnt
	}
	if err := dailyRows.Err(); err != nil {
		return nil, err
	}

	today := time.Now().UTC().Truncate(24 * time.Hour)
	for i := days - 1; i >= 0; i-- {
		d := today.AddDate(0, 0, -i).Format("2006-01-02")
		stats.DailyActivity = append(stats.DailyActivity, DailyUsageStat{
			Date:  d,
			Count: countsByDay[d],
		})
	}

	return stats, nil
}

func (s *Store) PruneExpired(ctx context.Context, retentionDays int) error {
	if _, err := s.db.ExecContext(ctx, `DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP(3) OR (revoked_at IS NOT NULL AND revoked_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 7 DAY))`); err != nil {
		return err
	}
	_, err := s.db.ExecContext(ctx, `DELETE FROM tool_history WHERE created_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL ? DAY)`, retentionDays)
	return err
}
