"""add_claimed_status

Revision ID: 945ead69db60
Revises: 32b0f2c324ac
Create Date: 2026-01-29 17:29:24.172332

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '945ead69db60'
down_revision: Union[str, Sequence[str], None] = '32b0f2c324ac'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute("ALTER TABLE user_quests MODIFY COLUMN status ENUM('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'CLAIMED') NOT NULL")

def downgrade() -> None:
    """Downgrade schema."""
    op.execute("ALTER TABLE user_quests MODIFY COLUMN status ENUM('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED') NOT NULL")
