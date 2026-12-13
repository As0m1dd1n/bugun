"""Несколько первых запросов нового посетителя могут прийти на разные копии сервера."""
from sqlmodel import Session, SQLModel, create_engine

from app import auth
from app.models import User
from app.services import points


def test_user_created_by_another_server_is_reused(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'race.db'}")
    SQLModel.metadata.create_all(engine)
    with Session(engine) as ours, Session(engine) as theirs:
        add = ours.add

        def add_after_rival(row):  # соперник успевает между нашей проверкой и записью
            ours.add = add
            rival = User(tg_id="dev", name="Нодира")  # как из другого процесса: мимо нашего замка
            theirs.add(rival)
            theirs.flush()
            points.add(theirs, rival.id, points.WELCOME, "welcome")
            theirs.commit()
            add(row)

        ours.add = add_after_rival
        user = auth.get_or_create(ours, "dev", "Нодира")
        assert user.tg_id == "dev"
        assert points.balance(ours, user.id) == points.WELCOME  # приветственные поинты начислены один раз
