"""API Quản lý Quiz và Câu hỏi (QZ-1...QZ-3, FR-QUIZ-01...05, FR-AUTHZ-03)."""

import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.gateway_interface import GeminiGatewayProtocol
from app.api.deps import get_gemini_gateway, get_redis, get_session, require_permissions
from app.core.rbac import PermissionCode
from app.models.quiz import Question, Quiz
from app.schemas.quiz import (
    QuestionCreate,
    QuestionOptionResponse,
    QuestionRegenerateRequest,
    QuestionReorderRequest,
    QuestionResponse,
    QuestionUpdate,
    QuizCloneRequest,
    QuizCreate,
    QuizDetailResponse,
    QuizResponse,
    QuizUpdate,
)
from app.services import quiz_service

router = APIRouter(prefix="/quizzes", tags=["quizzes"])

RequireQuizWrite = Annotated[
    dict[str, Any], Depends(require_permissions(PermissionCode.QUIZ_WRITE_OWN))
]
DatabaseSession = Annotated[AsyncSession, Depends(get_session)]


def _to_question_response(q: Question) -> QuestionResponse:
    from datetime import UTC, datetime

    now = datetime.now(UTC)
    return QuestionResponse(
        id=q.id,
        quiz_id=q.quiz_id,
        position=q.position,
        type=q.type,
        content=q.content,
        time_limit_s=q.time_limit_s,
        points=q.points,
        explanation=q.explanation,
        topic=q.topic,
        source_ref=q.source_ref,
        ai_generated=bool(q.ai_generated),
        created_at=q.created_at if q.created_at is not None else now,
        options=[
            QuestionOptionResponse(
                id=opt.id,
                position=opt.position,
                content=opt.content,
                is_correct=opt.is_correct,
            )
            for opt in q.options
        ],
    )


def _to_quiz_response(quiz: Quiz, *, likes_count: int = 0, is_liked: bool = False) -> QuizResponse:
    from datetime import UTC, datetime

    now = datetime.now(UTC)
    q_count = len(quiz.questions) if "questions" in quiz.__dict__ and quiz.questions else 0
    return QuizResponse(
        id=quiz.id,
        owner_id=quiz.owner_id,
        title=quiz.title,
        description=quiz.description,
        visibility=quiz.visibility,
        status=quiz.status,
        version=quiz.version if quiz.version is not None else 1,
        tags=quiz.tags or [],
        play_count=quiz.play_count if quiz.play_count is not None else 0,
        question_count=q_count,
        cloned_from_id=getattr(quiz, "cloned_from_id", None),
        likes_count=likes_count,
        is_liked=is_liked,
        created_at=quiz.created_at if quiz.created_at is not None else now,
        updated_at=quiz.updated_at if quiz.updated_at is not None else now,
    )


def _to_quiz_detail_response(quiz: Quiz) -> QuizDetailResponse:
    from datetime import UTC, datetime

    now = datetime.now(UTC)
    questions = [_to_question_response(q) for q in (quiz.questions or [])]
    return QuizDetailResponse(
        id=quiz.id,
        owner_id=quiz.owner_id,
        title=quiz.title,
        description=quiz.description,
        visibility=quiz.visibility,
        status=quiz.status,
        version=quiz.version if quiz.version is not None else 1,
        tags=quiz.tags or [],
        play_count=quiz.play_count if quiz.play_count is not None else 0,
        question_count=len(questions),
        created_at=quiz.created_at if quiz.created_at is not None else now,
        updated_at=quiz.updated_at if quiz.updated_at is not None else now,
        questions=questions,
    )


@router.post("", response_model=QuizDetailResponse, status_code=status.HTTP_201_CREATED)
async def create_quiz(
    body: QuizCreate,
    claims: RequireQuizWrite,
    session: DatabaseSession,
) -> QuizDetailResponse:
    """Tạo mới một bộ Quiz ở trạng thái draft (QZ-1, FR-QUIZ-01)."""
    user_id = uuid.UUID(claims["sub"])
    async with session.begin():
        quiz = await quiz_service.create_quiz(session, user_id, body)
        return _to_quiz_detail_response(quiz)


@router.get("", response_model=list[QuizResponse])
async def list_quizzes(
    claims: RequireQuizWrite,
    session: DatabaseSession,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
) -> list[QuizResponse]:
    """Lấy danh sách các Quiz do chính host đang đăng nhập tạo ra."""
    from sqlalchemy import func, select

    from app.models.quiz import QuizLike

    user_id = uuid.UUID(claims["sub"])
    async with session.begin():
        quizzes = await quiz_service.list_user_quizzes(session, user_id, skip=skip, limit=limit)
        quiz_ids = [q.id for q in quizzes]
        likes_map: dict[uuid.UUID, int] = {}
        if quiz_ids and hasattr(session, "execute"):
            rows = (
                await session.execute(
                    select(QuizLike.quiz_id, func.count(QuizLike.user_id))
                    .where(QuizLike.quiz_id.in_(quiz_ids))
                    .group_by(QuizLike.quiz_id)
                )
            ).all()
            likes_map = {qid: int(cnt) for qid, cnt in rows}
    return [_to_quiz_response(q, likes_count=likes_map.get(q.id, 0)) for q in quizzes]


@router.get("/public", response_model=list[QuizResponse])
async def list_public_quizzes(
    request: Request,
    session: DatabaseSession,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    tag: str | None = Query(None),
    search: str | None = Query(None),
) -> list[QuizResponse]:
    """Lấy danh sách các Quiz công khai và đã xuất bản (QZ-5)."""
    from sqlalchemy import func, select

    from app.core import security
    from app.models.quiz import QuizLike

    current_user_id: uuid.UUID | None = None
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.lower().startswith("bearer "):
        try:
            claims = security.decode_token(auth_header.split()[1], expected_type="access")
            sub = claims.get("sub")
            if sub:
                current_user_id = uuid.UUID(str(sub))
        except Exception:
            current_user_id = None

    async with session.begin():
        quizzes = await quiz_service.list_public_quizzes(
            session, skip=skip, limit=limit, tag=tag, search=search
        )
        quiz_ids = [q.id for q in quizzes]
        likes_map: dict[uuid.UUID, int] = {}
        liked_ids: set[uuid.UUID] = set()
        if quiz_ids and hasattr(session, "execute"):
            rows = (
                await session.execute(
                    select(QuizLike.quiz_id, func.count(QuizLike.user_id))
                    .where(QuizLike.quiz_id.in_(quiz_ids))
                    .group_by(QuizLike.quiz_id)
                )
            ).all()
            likes_map = {qid: int(cnt) for qid, cnt in rows}
            if current_user_id is not None:
                liked_rows = (
                    await session.execute(
                        select(QuizLike.quiz_id).where(
                            QuizLike.quiz_id.in_(quiz_ids),
                            QuizLike.user_id == current_user_id,
                        )
                    )
                ).all()
                liked_ids = {row[0] for row in liked_rows}
    return [
        _to_quiz_response(
            q,
            likes_count=likes_map.get(q.id, 0),
            is_liked=(q.id in liked_ids),
        )
        for q in quizzes
    ]


@router.post("/{quiz_id}/like")
async def toggle_quiz_like(
    quiz_id: uuid.UUID,
    session: DatabaseSession,
    claims: RequireQuizWrite,
) -> dict[str, Any]:
    """Thả tim / bỏ tim bộ Quiz trong kho Public."""
    from sqlalchemy import delete, func, select

    from app.models.quiz import Quiz, QuizLike

    user_id = uuid.UUID(claims["sub"])
    async with session.begin():
        quiz = (await session.execute(select(Quiz).where(Quiz.id == quiz_id))).scalar_one_or_none()
        if (
            quiz is None
            or quiz.deleted_at is not None
            or (quiz.visibility != "public" and quiz.owner_id != user_id)
        ):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Không tìm thấy bộ Quiz",
            )
        existing = (
            await session.execute(
                select(QuizLike).where(QuizLike.quiz_id == quiz_id, QuizLike.user_id == user_id)
            )
        ).scalar_one_or_none()
        if existing is not None:
            await session.execute(
                delete(QuizLike).where(QuizLike.quiz_id == quiz_id, QuizLike.user_id == user_id)
            )
            is_liked = False
        else:
            session.add(QuizLike(quiz_id=quiz_id, user_id=user_id))
            is_liked = True
        await session.flush()
        likes_count = (
            await session.execute(
                select(func.count(QuizLike.user_id)).where(QuizLike.quiz_id == quiz_id)
            )
        ).scalar_one()
    return {"likes_count": int(likes_count), "is_liked": is_liked}


@router.get("/{id}", response_model=QuizDetailResponse)
async def get_quiz(
    id: uuid.UUID,
    claims: RequireQuizWrite,
    session: DatabaseSession,
) -> QuizDetailResponse:
    """Lấy thông tin chi tiết Quiz kèm danh sách câu hỏi (FR-AUTHZ-03: host khác -> 404)."""
    user_id = uuid.UUID(claims["sub"])
    user_roles = claims.get("roles", [])
    async with session.begin():
        quiz = await quiz_service.get_quiz(session, id, user_id, user_roles)
        return _to_quiz_detail_response(quiz)


@router.patch("/{id}", response_model=QuizResponse)
async def update_quiz(
    id: uuid.UUID,
    body: QuizUpdate,
    claims: RequireQuizWrite,
    session: DatabaseSession,
) -> QuizResponse:
    """Cập nhật thông tin tiêu đề, mô tả, visibility, tags của Quiz."""
    user_id = uuid.UUID(claims["sub"])
    user_roles = claims.get("roles", [])
    async with session.begin():
        quiz = await quiz_service.update_quiz(session, id, user_id, user_roles, body)
    return _to_quiz_response(quiz)


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_quiz(
    id: uuid.UUID,
    claims: RequireQuizWrite,
    session: DatabaseSession,
) -> Response:
    """Xóa bộ Quiz (FR-AUTHZ-03)."""
    user_id = uuid.UUID(claims["sub"])
    user_roles = claims.get("roles", [])
    async with session.begin():
        await quiz_service.delete_quiz(session, id, user_id, user_roles)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{id}/publish", response_model=QuizDetailResponse)
async def publish_quiz(
    id: uuid.UUID,
    claims: RequireQuizWrite,
    session: DatabaseSession,
) -> QuizDetailResponse:
    """Xuất bản Quiz khi đạt đủ điều kiện (>= 3 câu và mọi câu hợp lệ) (QZ-3, FR-QUIZ-05)."""
    user_id = uuid.UUID(claims["sub"])
    user_roles = claims.get("roles", [])
    async with session.begin():
        quiz = await quiz_service.publish_quiz(session, id, user_id, user_roles)
        return _to_quiz_detail_response(quiz)


@router.post(
    "/{id}/questions", response_model=QuestionResponse, status_code=status.HTTP_201_CREATED
)
async def add_question(
    id: uuid.UUID,
    body: QuestionCreate,
    claims: RequireQuizWrite,
    session: DatabaseSession,
) -> QuestionResponse:
    """Thêm một câu hỏi vào Quiz (kiểm tra bộ luật QZ-2, vi phạm -> 422)."""
    user_id = uuid.UUID(claims["sub"])
    user_roles = claims.get("roles", [])
    async with session.begin():
        question = await quiz_service.add_question(session, id, user_id, user_roles, body)
    return _to_question_response(question)


@router.put("/{id}/questions/reorder", response_model=QuizDetailResponse)
async def reorder_questions(
    id: uuid.UUID,
    body: QuestionReorderRequest,
    claims: RequireQuizWrite,
    session: DatabaseSession,
) -> QuizDetailResponse:
    """Đổi thứ tự danh sách câu hỏi trong Quiz (QZ-3, FR-QUIZ-04)."""
    user_id = uuid.UUID(claims["sub"])
    user_roles = claims.get("roles", [])
    async with session.begin():
        quiz = await quiz_service.reorder_questions(session, id, user_id, user_roles, body)
        return _to_quiz_detail_response(quiz)


@router.get("/{id}/questions/{qid}", response_model=QuestionResponse)
async def get_question(
    id: uuid.UUID,
    qid: uuid.UUID,
    claims: RequireQuizWrite,
    session: DatabaseSession,
) -> QuestionResponse:
    """Xem chi tiết một câu hỏi trong Quiz."""
    user_id = uuid.UUID(claims["sub"])
    user_roles = claims.get("roles", [])
    async with session.begin():
        question = await quiz_service.get_question(session, id, qid, user_id, user_roles)
    return _to_question_response(question)


@router.put("/{id}/questions/{qid}", response_model=QuestionResponse)
async def update_question(
    id: uuid.UUID,
    qid: uuid.UUID,
    body: QuestionUpdate,
    claims: RequireQuizWrite,
    session: DatabaseSession,
) -> QuestionResponse:
    """Sửa câu hỏi trong Quiz (kiểm tra bộ luật QZ-2, vi phạm -> 422)."""
    user_id = uuid.UUID(claims["sub"])
    user_roles = claims.get("roles", [])
    async with session.begin():
        question = await quiz_service.update_question(session, id, qid, user_id, user_roles, body)
    return _to_question_response(question)


@router.delete("/{id}/questions/{qid}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_question(
    id: uuid.UUID,
    qid: uuid.UUID,
    claims: RequireQuizWrite,
    session: DatabaseSession,
) -> Response:
    """Xóa một câu hỏi khỏi Quiz."""
    user_id = uuid.UUID(claims["sub"])
    user_roles = claims.get("roles", [])
    async with session.begin():
        await quiz_service.delete_question(session, id, qid, user_id, user_roles)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{id}/clone", response_model=QuizDetailResponse, status_code=status.HTTP_201_CREATED)
async def clone_quiz(
    id: uuid.UUID,
    body: QuizCloneRequest,
    claims: RequireQuizWrite,
    session: DatabaseSession,
) -> QuizDetailResponse:
    """Sao chép Quiz thành bản nháp mới thuộc sở hữu của người gọi (QZ-5)."""
    user_id = uuid.UUID(claims["sub"])
    user_roles = claims.get("roles", [])
    async with session.begin():
        cloned = await quiz_service.clone_quiz(session, id, user_id, user_roles, body)
        return _to_quiz_detail_response(cloned)


@router.post(
    "/{id}/questions/{qid}/regenerate",
    response_model=QuestionResponse,
    status_code=status.HTTP_200_OK,
)
async def regenerate_question(
    id: uuid.UUID,
    qid: uuid.UUID,
    body: QuestionRegenerateRequest,
    claims: RequireQuizWrite,
    session: DatabaseSession,
    redis: Annotated[Redis, Depends(get_redis)],
    gateway: Annotated[GeminiGatewayProtocol, Depends(get_gemini_gateway)],
) -> QuestionResponse:
    """Yêu cầu AI sinh lại một câu hỏi cụ thể trong Quiz (FR-AIGEN-09)."""
    user_id = uuid.UUID(claims["sub"])
    user_roles = claims.get("roles", [])
    async with session.begin():
        question = await quiz_service.regenerate_question(
            session=session,
            redis=redis,
            gateway=gateway,
            quiz_id=id,
            question_id=qid,
            user_id=user_id,
            user_roles=user_roles,
            data=body,
        )
    return _to_question_response(question)
