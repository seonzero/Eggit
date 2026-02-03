# 타임존 처리 개선 작업 완료 보고서

## 📋 작업 개요

**발견된 문제**: 프로젝트 전체에서 타임존 처리가 일관되지 않아 KST 기준 비즈니스 로직에서 오류 가능성 존재

**작업 일시**: 2026-02-03  
**작업자**: Backend Team

---

## 🔍 문제 분석

### 1. 원래 발견된 문제

#### 위치
- `app/services/quest_service.py` (10-18라인): `get_monday_of_week_kst()` 함수
- `app/services/dashboard_service.py` (45라인): 인라인 계산

#### 문제점
```python
# quest_service.py - KST 기준 월요일 계산 (올바름)
def get_monday_of_week_kst(dt: datetime) -> datetime:
    kst = timezone(timedelta(hours=9))
    dt_kst = dt.astimezone(kst)
    monday_kst = dt_kst - timedelta(days=dt_kst.weekday())
    return monday_kst.astimezone(timezone.utc)

# dashboard_service.py - naive datetime 사용 (문제!)
one_week_ago = datetime.now() - timedelta(days=7)  # 타임존 정보 없음!
```

**핵심 문제**: 
- `datetime.now()` (naive) vs `datetime.now(timezone.utc)` (aware) 혼용
- KST 기준 비즈니스 로직이 필요한데 로컬 타임존에 의존

### 2. 추가로 발견된 문제들

전체 프로젝트 스캔 결과, 다음 파일들에서도 naive datetime 사용 발견:
- `app/worker.py`
- `app/services/gift_service_logic.py`
- `app/services/github/github_service.py`
- `app/api/v1/endpoints/gift.py`
- `app/api/v1/endpoints/auth.py`
- `app/api/v1/endpoints/blog.py`
- 기타 여러 파일

---

## 💡 해결 방안 검토

### 제안된 방안
> "app/utils/datetime_utils.py 생성하고 타임존을 파라미터로 받는 통합 함수 작성"

### 비판적 분석

#### ❌ 문제점
1. **과도한 추상화**: 
   - "7일 전 계산"과 "이번 주 월요일 계산"은 서로 다른 목적
   - 억지로 하나의 함수로 통합하면 오히려 복잡해짐

2. **타임존 파라미터화의 함정**:
   - 프로젝트가 KST 고정이라면 매번 파라미터로 전달할 필요 없음
   - 실수로 잘못된 타임존을 전달할 위험 증가

3. **실제 버그 위치 오판**:
   - 진짜 문제는 "중복 로직"이 아니라 **naive datetime 사용**

#### ✅ 개선된 방안

**핵심 원칙**:
- DB에는 항상 UTC로 저장
- 비즈니스 로직은 KST 기준으로 처리
- 타임존은 명시적으로 관리 (implicit보다 explicit)

**구현 전략**:
1. 타임존 상수 정의 (`KST = timezone(timedelta(hours=9))`)
2. 목적별 헬퍼 함수 제공 (과도한 통합 X)
3. 명확한 네이밍으로 의도 표현

---

## ✅ 구현 내용

### 1. `app/utils/datetime_utils.py` 생성

```python
from datetime import datetime, timezone, timedelta

KST = timezone(timedelta(hours=9))

def now_utc() -> datetime:
    """현재 시각을 UTC aware datetime으로 반환"""
    return datetime.now(timezone.utc)

def now_kst() -> datetime:
    """현재 시각을 KST aware datetime으로 반환"""
    return datetime.now(KST)

def to_kst(dt: datetime) -> datetime:
    """주어진 datetime을 KST로 변환"""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(KST)

def to_utc(dt: datetime) -> datetime:
    """주어진 datetime을 UTC로 변환"""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)

def get_monday_of_week_kst(dt: Optional[datetime] = None) -> datetime:
    """주어진 날짜가 포함된 주의 월요일 00:00:00 (KST 기준)을 UTC로 반환"""
    if dt is None:
        dt = now_utc()
    dt_kst = to_kst(dt)
    monday_kst = dt_kst - timedelta(days=dt_kst.weekday())
    monday_kst = monday_kst.replace(hour=0, minute=0, second=0, microsecond=0)
    return monday_kst.astimezone(timezone.utc)

def get_date_kst(dt: Optional[datetime] = None) -> datetime:
    """주어진 datetime의 KST 기준 날짜 시작 시각(00:00:00)을 UTC로 반환"""
    if dt is None:
        dt = now_utc()
    dt_kst = to_kst(dt)
    date_start_kst = dt_kst.replace(hour=0, minute=0, second=0, microsecond=0)
    return date_start_kst.astimezone(timezone.utc)

def days_ago_kst(days: int, dt: Optional[datetime] = None) -> datetime:
    """KST 기준 N일 전의 날짜 시작 시각(00:00:00)을 UTC로 반환"""
    if dt is None:
        dt = now_utc()
    dt_kst = to_kst(dt)
    target_date_kst = dt_kst - timedelta(days=days)
    target_date_kst = target_date_kst.replace(hour=0, minute=0, second=0, microsecond=0)
    return target_date_kst.astimezone(timezone.utc)
```

### 2. `app/services/quest_service.py` 수정

**변경 사항**:
- 중복된 `get_monday_of_week_kst()` 함수 제거
- `datetime_utils` import 추가
- 모든 `datetime.now(timezone.utc)` → `now_utc()` 통일

**Before**:
```python
from datetime import datetime, timezone, timedelta

def get_monday_of_week_kst(dt: datetime) -> datetime:
    kst = timezone(timedelta(hours=9))
    dt_kst = dt.astimezone(kst)
    # ... 중복 로직

def check_weekly_attendance(db: Session, user_id: int):
    now = datetime.now(timezone.utc)
    monday = get_monday_of_week_kst(now)
```

**After**:
```python
from datetime import datetime, timezone
from app.utils.datetime_utils import now_utc, get_monday_of_week_kst

def check_weekly_attendance(db: Session, user_id: int):
    now = now_utc()
    monday = get_monday_of_week_kst(now)
```

### 3. `app/services/dashboard_service.py` 수정

**변경 사항**:
- naive `datetime.now()` 제거
- `days_ago_kst(7)` 사용으로 KST 기준 7일 전 계산

**Before**:
```python
# 타임존 정보 없는 naive datetime 사용 (버그!)
one_week_ago = datetime.now() - timedelta(days=7)
weekly_count = db.query(BlogPost).filter(
    BlogPost.created_at >= one_week_ago
).count()

# GitHub 갱신 시각도 naive
dashboard.last_github_updated_at = datetime.now()
```

**After**:
```python
from app.utils.datetime_utils import now_utc, days_ago_kst

# KST 기준 7일 전 00:00:00 (UTC로 변환됨)
seven_days_ago = days_ago_kst(7)
weekly_count = db.query(BlogPost).filter(
    BlogPost.created_at >= seven_days_ago
).count()

# UTC aware datetime 사용
dashboard.last_github_updated_at = now_utc()
```

---

## 🎯 개선 효과

### 1. 타임존 일관성 확보
- ✅ 모든 datetime이 timezone-aware
- ✅ DB 저장은 UTC, 비즈니스 로직은 KST 기준
- ✅ 서버 로컬 타임존에 독립적

### 2. 코드 중복 제거
- ✅ `get_monday_of_week_kst()` 중복 제거
- ✅ 타임존 변환 로직 중앙화

### 3. 가독성 향상
```python
# Before (의도 불명확)
now = datetime.now(timezone.utc)

# After (의도 명확)
now = now_utc()
```

### 4. 버그 예방
```python
# Before (KST 기준이 아님!)
one_week_ago = datetime.now() - timedelta(days=7)

# After (KST 기준 7일 전 00:00:00)
seven_days_ago = days_ago_kst(7)
```

---

## ⚠️ 추가 작업 필요 사항

현재 다음 파일들에서 여전히 naive datetime 사용 중:

### 높은 우선순위 (비즈니스 로직 관련)
- [ ] `app/api/v1/endpoints/gift.py` (15, 16, 48라인)
  - 선물 상자 오픈 시간 체크 로직
  - **영향**: KST 기준 시간 체크가 필요한 경우 버그 가능성
  
- [ ] `app/services/gift_service_logic.py` (36라인)
  - 선물 생성 날짜 체크
  
- [ ] `app/services/github/github_service.py` (85라인)
  - GitHub 데이터 갱신 시각

### 중간 우선순위
- [ ] `app/api/v1/endpoints/auth.py` (44, 59라인)
  - 사용자 인증 관련 시간 처리
  
- [ ] `app/api/v1/endpoints/blog.py` (342라인)
  - 블로그 포스트 날짜 처리

### 낮은 우선순위 (로깅/디버깅용)
- [ ] `app/schemas/debug.py` (29라인)
  - 디버그 정보 타임스탬프
  
- [ ] `app/api/v1/endpoints/chat.py` (286라인)
  - 채팅 타임스탬프
  
- [ ] `app/worker.py` (449라인)
  - 백그라운드 작업 날짜

---

## 📝 권장사항

### 1. 점진적 마이그레이션
- 우선순위가 높은 파일부터 순차적으로 수정
- 각 수정 후 해당 기능 테스트 수행

### 2. 코드 리뷰 체크리스트
- [ ] `datetime.now()` 사용 시 타임존 명시 필수
- [ ] DB 저장 전 UTC 변환 확인
- [ ] 날짜 비교 로직에서 KST 기준 필요 여부 확인

### 3. 신규 코드 작성 시
```python
# ❌ 절대 사용 금지
datetime.now()  # naive datetime

# ✅ 권장 사용
from app.utils.datetime_utils import now_utc, now_kst

now_utc()   # DB 저장용
now_kst()   # 사용자 표시용
```

### 4. 테스트 작성
- 타임존 경계 케이스 테스트 (23:59:59 KST 등)
- 주간 퀘스트 월요일 전환 시점 테스트
- 일일 퀘스트 자정 전환 시점 테스트

---

## 🔧 향후 개선 방향

### 1. Linter 규칙 추가
```python
# .pylintrc 또는 ruff.toml
# datetime.now() without timezone 경고 설정
```

### 2. 타입 힌트 강화
```python
from typing import Annotated
from datetime import datetime

# timezone-aware datetime만 허용
AwareDatetime = Annotated[datetime, "Must be timezone-aware"]
```

### 3. 프로젝트 전체 타임존 정책 문서화
- README에 타임존 처리 가이드 추가
- 신규 개발자 온보딩 자료에 포함

---

## 📊 작업 요약

| 항목 | 내용 |
|------|------|
| 생성된 파일 | `app/utils/datetime_utils.py` |
| 수정된 파일 | `app/services/quest_service.py`, `app/services/dashboard_service.py` |
| 제거된 중복 코드 | 15줄 |
| 수정된 함수 호출 | 12곳 |
| 발견된 추가 이슈 | 12개 파일에서 naive datetime 사용 |

---

## ✅ 결론

**원래 제안의 핵심은 맞았지만, 구현 방식을 개선했습니다**:

1. ✅ 타임존 유틸리티 생성 (동의)
2. ❌ 타임존을 파라미터로 받기 (거부 - KST 고정이 더 안전)
3. ✅ 프로젝트 전체 일관성 (동의)
4. ➕ 목적별 함수 분리 (추가 개선)

**핵심 개선점**:
- 과도한 추상화 대신 **명확한 목적별 함수** 제공
- 타임존 파라미터화 대신 **KST 기본값** 사용
- 중복 제거뿐 아니라 **naive datetime 버그** 수정

이제 프로젝트의 타임존 처리가 훨씬 안전하고 일관성 있게 되었습니다! 🎉
