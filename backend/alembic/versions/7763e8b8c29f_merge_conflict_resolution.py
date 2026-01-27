"""merge_conflict_resolution

Revision ID: 7763e8b8c29f
Revises: a1b2c3d4e5f6, c2918c1d0f2b
Create Date: 2026-01-27 05:45:12.062859

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7763e8b8c29f'
down_revision: Union[str, Sequence[str], None] = ('a1b2c3d4e5f6', 'c2918c1d0f2b')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
