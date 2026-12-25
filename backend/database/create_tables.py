from sqlalchemy import text

from database.db import get_engine
from database.models import Base


def create_tables() -> None:
    engine = get_engine()

    with engine.begin() as connection:
        connection.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))

    Base.metadata.create_all(engine)

    # create_all never alters existing tables. These columns hold model-written
    # text and used to be length-limited, which made long values fail to save.
    # Widening VARCHAR to TEXT keeps existing data and is safe to repeat.
    with engine.begin() as connection:
        connection.execute(
            text(
                """
                ALTER TABLE privacy_attributes
                ALTER COLUMN effective_date TYPE TEXT,
                ALTER COLUMN contact_email TYPE TEXT
                """
            )
        )

    with engine.begin() as connection:
        connection.execute(
            text(
                """
                CREATE INDEX IF NOT EXISTS policy_chunks_embedding_idx
                ON policy_chunks USING hnsw (embedding vector_cosine_ops)
                """
            )
        )

    print("Tables and pgvector index ready.")


if __name__ == "__main__":
    from database.db import create_database

    create_database()
    create_tables()
