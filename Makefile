.PHONY: serve

serve:
	@PORT=$${PORT:-$$(python3 -c "import socket; s=socket.socket(); s.bind(('',0)); print(s.getsockname()[1]); s.close()")}; \
	echo "Starting server at http://localhost:$$PORT"; \
	xdg-open "http://localhost:$$PORT" & \
	python3 -m http.server "$$PORT"
