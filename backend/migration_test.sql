-- Running upgrade 32b0f2c324ac -> 945ead69db60

ALTER TABLE user_quests MODIFY COLUMN status ENUM('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'CLAIMED') NOT NULL;

UPDATE alembic_version SET version_num='945ead69db60' WHERE alembic_version.version_num = '32b0f2c324ac';

