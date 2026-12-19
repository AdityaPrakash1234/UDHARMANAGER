from app import create_app
from app.config.database import engine
from app.config.settings import Settings
from app.models import Base

app = create_app()

if Settings.DATABASE_URL.startswith("sqlite"):
    Base.metadata.create_all(bind=engine)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=Settings.PORT, debug=Settings.DEBUG)
