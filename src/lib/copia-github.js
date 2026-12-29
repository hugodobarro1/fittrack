// La copia diaria vive en un repositorio privado: una tarea de GitHub pide los datos con una llave de solo lectura y guarda los cambios.
export const DUENO = "hugodobarro1", REPO = "hoy-datos";
export const flujo = (origen) => `name: Copia diaria
on:
  schedule: [{ cron: "23 3 * * *" }]
  workflow_dispatch:
  push: { paths: [".github/workflows/copia.yml"] }
permissions: { contents: write }
jobs:
  copia:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v4
      - name: Pedir los datos
        env: { LLAVE: "\${{ secrets.LLAVE }}" }
        run: |
          test -n "$LLAVE" || { echo "Falta el secreto LLAVE"; exit 1; }
          jq -n --arg l "$LLAVE" '{llave: $l}' | curl -fsS --retry 4 --retry-all-errors -H "content-type: application/json" -d @- ${origen}/api/copia -o nuevo.json
          jq -e 'type == "object" and length > 0' nuevo.json > /dev/null
          jq -S . nuevo.json > datos.json && rm nuevo.json
      - name: Guardar si ha cambiado
        run: |
          git config user.name "Copia de Hoy"
          git config user.email "actions@users.noreply.github.com"
          git add datos.json
          git diff --cached --quiet || { git commit -m "Copia del $(TZ=Europe/Madrid date +%F)"; git push; }
`;
export const enlaces = (origen) => ({
  crear: `https://github.com/new?owner=${DUENO}&name=${REPO}&visibility=private&description=${encodeURIComponent("Copia diaria de la app Hoy")}`,
  secreto: `https://github.com/${DUENO}/${REPO}/settings/secrets/actions/new`,
  tarea: `https://github.com/${DUENO}/${REPO}/new/main?filename=${encodeURIComponent(".github/workflows/copia.yml")}&value=${encodeURIComponent(flujo(origen))}`,
});
