BEGIN;

CREATE TABLE IF NOT EXISTS "purchase_plans" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "amount" DECIMAL(12, 2) NOT NULL CHECK ("amount" > 0),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    CONSTRAINT "purchase_plans_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "purchase_plans_user_id_fkey" FOREIGN KEY ("user_id")
        REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "purchase_plans_user_id_created_at_idx"
    ON "purchase_plans" ("user_id", "created_at");

COMMIT;
