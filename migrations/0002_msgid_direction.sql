-- Self-sent mail legitimately exists twice in one inbox: an outbound copy and the
-- looped-back inbound copy, which share the same Message-ID. The old unique index
-- (inbox_id, message_id_header) rejected the inbound row with a UNIQUE error.
-- Add `direction` so the pair is allowed while inbound-vs-inbound retries are still
-- deduplicated (same direction), preserving Message-ID dedup for real duplicate deliveries.
DROP INDEX IF EXISTS idx_messages_inbox_msgid;
CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_inbox_msgid ON messages(inbox_id, message_id_header, direction);
