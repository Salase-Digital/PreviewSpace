#!/bin/sh
# Forced command for the Jenkins key on ps-runtime01.
# Accepts four fixed actions. The Python scripts validate the values.
set -euf
app=$(dirname "$(readlink -f "$0")")
# Split on spaces only; "set -f" prevents file name expansion.
# shellcheck disable=SC2086
set -- ${SSH_ORIGINAL_COMMAND:-}
case "${1:-}:$#" in
  deploy:4) exec python3 "$app/preview.py" deploy "$2" "$3" "$4" ;;
  remove:2) exec python3 "$app/preview.py" remove "$2" ;;
  promote:3) exec python3 "$app/promote.py" promote "$2" "$3" ;;
  rollback:1) exec python3 "$app/promote.py" rollback ;;
  *) echo "Refused" >&2; exit 1 ;;
esac
