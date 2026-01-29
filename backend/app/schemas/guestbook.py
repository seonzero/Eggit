from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class GuestbookBase(BaseModel):
    content: str

class GuestbookCreate(GuestbookBase):
    owner_id: int

class GuestbookResponse(GuestbookBase):
    id: int
    owner_id: int
    author_id: Optional[int]
    author_name: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
