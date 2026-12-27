FROM python:3.12.8-slim

WORKDIR /srv
RUN pip install --no-cache-dir Flask==3.1.2 waitress==3.0.2
COPY trigger.py /srv/
COPY static /srv/static
RUN useradd --uid 10001 appuser
USER 10001

EXPOSE 8080
CMD ["python", "-u", "trigger.py", "serve"]
