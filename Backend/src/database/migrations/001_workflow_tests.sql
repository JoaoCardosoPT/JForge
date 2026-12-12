CREATE TABLE IF NOT EXISTS workflow_tests (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    request_id uuid NOT NULL UNIQUE,
    workflow_id text NOT NULL,
    workflow_name text NOT NULL,
    channel_id text NOT NULL,
    action text NOT NULL CHECK (action IN ('fetch_message', 'list_messages', 'send_message')),
    started_at timestamptz NOT NULL DEFAULT now(),
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
    duration_ms integer,
    message_count integer NOT NULL DEFAULT 0,
    sent_message_id text,
    error text
);
CREATE INDEX IF NOT EXISTS workflow_tests_started ON workflow_tests (started_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS workflow_tests_workflow ON workflow_tests (workflow_id, id DESC);

CREATE TABLE IF NOT EXISTS workflow_test_messages (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    test_id bigint NOT NULL REFERENCES workflow_tests(id),
    payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS workflow_test_messages_test ON workflow_test_messages (test_id, id);
