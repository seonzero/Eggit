"""temporary merge

Revision ID: 622d8708e5a7
Revises: 7763e8b8c29f, eb5e3fbdccc4
Create Date: 2026-01-28 00:03:09.833361

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '622d8708e5a7'
down_revision: Union[str, Sequence[str], None] = ('7763e8b8c29f', 'eb5e3fbdccc4')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
