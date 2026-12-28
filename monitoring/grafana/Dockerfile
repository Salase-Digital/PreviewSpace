# Grafana OSS with PreviewSpace branding. Grafana OSS has no white-label
# setting, so this adds our own directory plus a few links to the page
# template. Grafana's own files in public/img and public/build stay untouched.
# Grafana does not support this kind of change: after a version bump, check
# the login page and dashboards. The build fails if the template changed.
FROM grafana/grafana:13.4.0

USER root
COPY branding/ /usr/share/grafana/public/previewspace/
# theme.css goes in <head>. fonts.css goes last in <body>, because it has to
# come after the @font-face rules that Grafana adds to <head> at runtime.
RUN set -eu; \
    tpl=/usr/share/grafana/public/views/index.html; \
    dir=/usr/share/grafana/public/previewspace; \
    chmod -R a+rX "$dir"; \
    v="$(find "$dir" -type f | sort | xargs cat | md5sum | cut -c1-8)"; \
    [ "$(grep -c '</head>' "$tpl")" -eq 1 ]; \
    [ "$(grep -c '</body>' "$tpl")" -eq 1 ]; \
    grep -q 'href="\[\[.FavIcon\]\]"' "$tpl"; \
    sed -i \
      -e "s|</head>|<link rel=\"preload\" href=\"public/previewspace/fonts/dm-sans.woff2\" as=\"font\" type=\"font/woff2\" crossorigin /><link rel=\"stylesheet\" href=\"public/previewspace/theme.css?v=$v\" /></head>|" \
      -e "s|</body>|<link rel=\"stylesheet\" href=\"public/previewspace/fonts.css?v=$v\" /></body>|" \
      -e 's|type="image/png" href="\[\[.FavIcon\]\]"|type="image/svg+xml" href="public/previewspace/salase-icon.svg"|' \
      "$tpl"; \
    grep -q 'public/previewspace/theme.css' "$tpl"; \
    grep -q 'public/previewspace/fonts.css' "$tpl"
USER grafana
