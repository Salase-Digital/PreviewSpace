# Grafana OSS with PreviewSpace branding. Grafana OSS has no white-label
# setting, so this adds our own directory plus one stylesheet link to the page
# template. Grafana's own files in public/img and public/build stay untouched.
# Grafana does not support this kind of change: after a version bump, check
# the login page and dashboards. The build fails if the template changed.
FROM grafana/grafana:13.4.0

USER root
COPY branding/ /usr/share/grafana/public/previewspace/
RUN set -eu; \
    tpl=/usr/share/grafana/public/views/index.html; \
    dir=/usr/share/grafana/public/previewspace; \
    chmod -R a+rX "$dir"; \
    v="$(cat "$dir"/* | md5sum | cut -c1-8)"; \
    [ "$(grep -c '</head>' "$tpl")" -eq 1 ]; \
    grep -q 'href="\[\[.FavIcon\]\]"' "$tpl"; \
    sed -i \
      -e "s|</head>|<link rel=\"stylesheet\" href=\"public/previewspace/theme.css?v=$v\" /></head>|" \
      -e 's|type="image/png" href="\[\[.FavIcon\]\]"|type="image/svg+xml" href="public/previewspace/salase-icon.svg"|' \
      "$tpl"; \
    grep -q 'public/previewspace/theme.css' "$tpl"
USER grafana
