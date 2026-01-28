"""add_unique_constraint_daily_quest_completion

Revision ID: f5fed6331b4a
Revises: 593b3f589889
Create Date: 2026-01-28 05:01:17.549051

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f5fed6331b4a'
down_revision: Union[str, Sequence[str], None] = '593b3f589889'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
