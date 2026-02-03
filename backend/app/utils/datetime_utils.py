"""
타임존 관련 유틸리티 함수

프로젝트 전체에서 일관된 타임존 처리를 위한 헬퍼 함수들
모든 datetime은 UTC로 저장하되, 비즈니스 로직은 KST 기준으로 처리
"""
from datetime import datetime, timezone, timedelta
from typing import Optional

# KST 타임존 상수
KST = timezone(timedelta(hours=9))


def now_utc() -> datetime:
    """
    현재 시각을 UTC aware datetime으로 반환
    
    Returns:
        datetime: UTC 기준 현재 시각 (timezone-aware)
    
    Example:
        >>> now = now_utc()
        >>> print(now.tzinfo)  # UTC
    """
    return datetime.now(timezone.utc)


def now_kst() -> datetime:
    """
    현재 시각을 KST aware datetime으로 반환
    
    Returns:
        datetime: KST 기준 현재 시각 (timezone-aware)
    
    Example:
        >>> now = now_kst()
        >>> print(now.tzinfo)  # UTC+09:00
    """
    return datetime.now(KST)


def to_kst(dt: datetime) -> datetime:
    """
    주어진 datetime을 KST로 변환
    
    Args:
        dt: 변환할 datetime (naive인 경우 UTC로 간주)
    
    Returns:
        datetime: KST로 변환된 datetime (timezone-aware)
    """
    if dt.tzinfo is None:
        # naive datetime은 UTC로 간주
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(KST)


def to_utc(dt: datetime) -> datetime:
    """
    주어진 datetime을 UTC로 변환
    
    Args:
        dt: 변환할 datetime (naive인 경우 UTC로 간주)
    
    Returns:
        datetime: UTC로 변환된 datetime (timezone-aware)
    """
    if dt.tzinfo is None:
        # naive datetime은 UTC로 간주
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def get_monday_of_week_kst(dt: Optional[datetime] = None) -> datetime:
    """
    주어진 날짜가 포함된 주의 월요일 00:00:00 (KST 기준)을 UTC로 반환
    
    Args:
        dt: 기준 날짜 (None이면 현재 시각 사용)
    
    Returns:
        datetime: 해당 주 월요일 00:00:00 KST를 UTC로 변환한 값 (timezone-aware)
    
    Example:
        >>> # 2026년 2월 5일 수요일이라면
        >>> monday = get_monday_of_week_kst()
        >>> # 2026년 2월 3일 월요일 00:00:00 KST (= 2월 2일 15:00:00 UTC) 반환
    """
    if dt is None:
        dt = now_utc()
    
    # KST로 변환
    dt_kst = to_kst(dt)
    
    # KST 기준 월요일 계산 (0=월요일, 6=일요일)
    monday_kst = dt_kst - timedelta(days=dt_kst.weekday())
    monday_kst = monday_kst.replace(hour=0, minute=0, second=0, microsecond=0)
    
    # UTC로 변환하여 반환
    return monday_kst.astimezone(timezone.utc)


def get_date_kst(dt: Optional[datetime] = None) -> datetime:
    """
    주어진 datetime의 KST 기준 날짜 시작 시각(00:00:00)을 UTC로 반환
    
    Args:
        dt: 기준 datetime (None이면 현재 시각 사용)
    
    Returns:
        datetime: KST 기준 해당 날짜 00:00:00을 UTC로 변환한 값
    
    Example:
        >>> # 2026-02-03 14:30:00 KST라면
        >>> date_start = get_date_kst()
        >>> # 2026-02-03 00:00:00 KST (= 2026-02-02 15:00:00 UTC) 반환
    """
    if dt is None:
        dt = now_utc()
    
    dt_kst = to_kst(dt)
    date_start_kst = dt_kst.replace(hour=0, minute=0, second=0, microsecond=0)
    
    return date_start_kst.astimezone(timezone.utc)


def days_ago_kst(days: int, dt: Optional[datetime] = None) -> datetime:
    """
    KST 기준 N일 전의 날짜 시작 시각(00:00:00)을 UTC로 반환
    
    Args:
        days: 며칠 전인지 (양수)
        dt: 기준 datetime (None이면 현재 시각 사용)
    
    Returns:
        datetime: KST 기준 N일 전 00:00:00을 UTC로 변환한 값
    
    Example:
        >>> # 오늘이 2026-02-03이라면
        >>> seven_days_ago = days_ago_kst(7)
        >>> # 2026-01-27 00:00:00 KST (= 2026-01-26 15:00:00 UTC) 반환
    """
    if dt is None:
        dt = now_utc()
    
    dt_kst = to_kst(dt)
    target_date_kst = dt_kst - timedelta(days=days)
    target_date_kst = target_date_kst.replace(hour=0, minute=0, second=0, microsecond=0)
    
    return target_date_kst.astimezone(timezone.utc)
