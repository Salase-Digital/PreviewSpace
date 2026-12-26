FROM python:3.12.8-slim

WORKDIR /app

COPY app/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY app /app/app

RUN useradd --create-home appuser
USER appuser

EXPOSE 8080

CMD ["python", "-m", "waitress", "--listen=0.0.0.0:8080", "app.app:app"]