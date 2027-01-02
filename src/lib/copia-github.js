// La copia de fuera vive en un repositorio privado de GitHub. Su tarea pide los datos cada noche y guarda los cambios, con todo el historial.
// Sin llaves: GitHub firma una ficha que dice qué repositorio es (servidor-copias.js la comprueba). Sin acciones de terceros, que caducan.
export const DUENO = "hugodobarro1", DUENO_ID = "225819173", REPO = "hoy-copia", PARA = "hoy-copia";
export const REPOS = [REPO, "hoy-datos"].map((r) => `${DUENO}/${r}`);
export const flujo = (origen) => `name: Copia diaria
on:
  schedule: [{ cron: "23 3 * * *" }]
  workflow_dispatch:
  push: { paths: [".github/workflows/copia.yml"] }
permissions: { contents: write, id-token: write }
concurrency: copia
jobs:
  copia:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    env: { T: "\${{ github.token }}", CASA: "${origen}/api/copia" }
    steps:
      - name: Copiar y guardar si ha cambiado
        run: |
          set -euo pipefail
          pide() {
            ficha=$(curl -fsS --retry 4 --retry-all-errors -H "Authorization: Bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" "$ACTIONS_ID_TOKEN_REQUEST_URL&audience=${PARA}" | jq -r .value)
            jq -n --arg f "$ficha" --arg q "$1" '{ficha: $f, que: $q}' | curl -fsS --retry 4 --retry-all-errors -H "content-type: application/json" -d @- "$CASA"
          }
          git clone -q --depth 1 "https://x-access-token:$T@github.com/$GITHUB_REPOSITORY" copia
          cd copia
          pide datos > ../nuevo.json
          jq -e 'type == "object" and length > 0' ../nuevo.json > /dev/null
          jq -S . ../nuevo.json > datos.json
          git config user.name "Copia de Hoy"
          git config user.email "actions@users.noreply.github.com"
          git add datos.json
          git diff --cached --quiet || { git commit -qm "Copia del $(TZ=Europe/Madrid date +%F)"; git push -q; }
          pide guardada
`;
export const enlaces = (origen) => ({
  crear: `https://github.com/new?owner=${DUENO}&name=${REPO}&visibility=private&description=${encodeURIComponent("Copia diaria de la app Hoy")}`,
  tarea: `https://github.com/${DUENO}/${REPO}/new/main?filename=${encodeURIComponent(".github/workflows/copia.yml")}&value=${encodeURIComponent(flujo(origen))}`,
});
