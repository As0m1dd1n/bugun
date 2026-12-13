PY := backend/.venv/bin/python
API := $(PY) -m uvicorn app.main:app --app-dir backend --port 8000

.PHONY: dev install seed demo-photos test build serve tunnel

install: backend/.venv/.ok frontend/node_modules/.ok

backend/.venv/.ok: backend/requirements.txt
	@if command -v uv >/dev/null; then \
	  uv venv -q --allow-existing --python 3.12 backend/.venv && uv pip install -q -p $(PY) -r backend/requirements.txt; \
	else \
	  python3 -m venv backend/.venv && $(PY) -m pip install -q -r backend/requirements.txt; \
	fi
	@touch $@

frontend/node_modules/.ok: frontend/package.json
	cd frontend && npm install --no-fund --no-audit
	@touch $@

## всё одной командой: API на :8000, приложение на http://localhost:5173
dev: install
	@trap 'kill 0' INT TERM EXIT; \
	$(API) --reload --reload-dir backend/app & \
	npm --prefix frontend run dev

seed: install
	$(PY) scripts/seed.py

demo-photos: install
	$(PY) scripts/make_demo_photos.py

test: install
	cd backend && .venv/bin/python -m pytest -q
	cd frontend && npx tsc --noEmit -p .
	$(PY) scripts/check_i18n.py

build: install
	npm --prefix frontend run build

## собранное приложение и API на одном порту :8000 (для туннеля)
serve: build
	$(API)

## во втором терминале после `make serve`
tunnel:
	cloudflared tunnel --url http://localhost:8000
